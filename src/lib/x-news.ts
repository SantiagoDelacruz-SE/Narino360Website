import { decodeHTML } from "entities";
import { AppError, X_ACCOUNT, X_HASHTAG, xPostUrl } from "./domain";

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

export function hasNewsHashtag(text: string) {
  const content = text.normalize("NFC").replace(/https?:\/\/\S+/giu, " ");
  const tags = content.matchAll(
    /(?:^|[^\p{L}\p{M}\p{N}_#])(#[\p{L}\p{M}\p{N}_]+)/gu,
  );
  for (const [, tag] of tags) {
    if (tag.toLowerCase() === X_HASHTAG.toLowerCase()) return true;
  }
  return false;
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
  }
  if (!text)
    throw new AppError(
      "No se pudo verificar la publicación en X. Comprueba que sea pública e inténtalo de nuevo.",
      503,
    );
  if (!hasNewsHashtag(text))
    throw new AppError(
      "La publicación original de @" +
        X_ACCOUNT +
        " debe incluir " +
        X_HASHTAG +
        ".",
      422,
    );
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
