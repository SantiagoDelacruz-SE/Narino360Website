import { decodeHTML } from "entities";
import { AppError, X_ACCOUNT, xPostUrl } from "./domain";

export function extractXText(data: unknown, url: string) {
  if (!data || typeof data !== "object") return "";
  const source = data as Record<string, unknown>;
  if (typeof source.author_url !== "string" || typeof source.url !== "string")
    return "";
  const author = source.author_url.match(
    /^https:\/\/(?:www\.)?(?:x|twitter)\.com\/(\w+)\/?$/i,
  );
  if (
    author?.[1]?.toLowerCase() !== X_ACCOUNT.toLowerCase() ||
    xPostUrl(source.url) !== url
  )
    throw new AppError(
      "La publicación que devolvió X no corresponde a la cuenta o al enlace indicado.",
    );
  if (typeof source.html !== "string") return "";
  // Only return plain text to the editor. Do not load the widget or embed HTML.
  const paragraph = source.html.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i)?.[1];
  if (!paragraph) return "";
  return decodeHTML(
    paragraph.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, ""),
  ).trim();
}
export async function previewXPost(url: string) {
  const endpoint = new URL("https://publish.x.com/oembed");
  endpoint.searchParams.set("url", url);
  endpoint.searchParams.set("omit_script", "true");
  endpoint.searchParams.set("dnt", "true");
  let text = "";
  try {
    const response = await fetch(endpoint, {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(7000),
    });
    if (response.ok) text = extractXText(await response.json(), url);
  } catch (error) {
    if (error instanceof AppError) throw error;
    // A provider outage must not prevent manual review.
  }
  // A modern X Snowflake ID encodes the UTC creation instant in milliseconds.
  const id = url.split("/").pop()!;
  const timestamp = Number(BigInt(id) >> BigInt(22)) + 1288834974657;
  const date =
    id.length >= 16 && timestamp <= Date.now()
      ? new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Bogota" }).format(
          timestamp,
        )
      : "";
  return { url, text, date };
}
