import { decodeHTML } from "entities";
import sharp from "sharp";
import { isFacebookLink } from "./communications";
import { AppError } from "./domain";
import { imageTask, previewBuffer } from "./images";

// Never forward credentials or follow a redirect outside the expected service.
async function download(url: URL, image: boolean, signal: AbortSignal) {
  for (let hop = 0; hop <= 4; hop++) {
    const allowed = image
      ? url.protocol === "https:" &&
        !url.port &&
        !url.username &&
        !url.password &&
        url.hostname.endsWith(".fbcdn.net")
      : isFacebookLink(url.href);
    if (!allowed) break;
    const response = await fetch(url, {
      redirect: "manual",
      cache: "no-store",
      signal,
      headers: {
        Accept: image ? "image/jpeg,image/png,image/webp" : "text/html",
        "Accept-Language": "es-CO,es;q=0.9",
      },
    });
    const location = response.headers.get("location");
    if (response.status >= 300 && response.status < 400 && location) {
      await response.body?.cancel();
      url = new URL(location, url);
      continue;
    }
    const type = response.headers.get("content-type") ?? "";
    const limit = image ? 4_000_000 : 262144;
    if (
      !response.ok ||
      !response.body ||
      (image && Number(response.headers.get("content-length")) > limit) ||
      !(image ? /^image\/(jpeg|webp|png)\b/i : /^text\/html\b/i).test(type)
    ) {
      await response.body?.cancel();
      break;
    }
    const chunks: Buffer[] = [];
    let size = 0;
    const reader = response.body.getReader();
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) return Buffer.concat(chunks);
        size += value.byteLength;
        // Facebook may append megabytes of app data after its Open Graph tags.
        if (!image && size >= limit) {
          chunks.push(
            Buffer.from(value.subarray(0, limit - (size - value.length))),
          );
          return Buffer.concat(chunks);
        }
        if (size > limit) break;
        chunks.push(Buffer.from(value));
      }
    } finally {
      await reader.cancel().catch(() => {});
    }
    break;
  }
  throw new Error("Respuesta no disponible");
}

export function facebookMetadata(html: string) {
  const tags = new Map<string, string>();
  for (const [tag] of html.matchAll(/<meta\s[^>]{1,16384}>/gi)) {
    const attrs = new Map<string, string>();
    for (const [, key, , value] of tag.matchAll(
      /\s(property|content)\s*=\s*(["'])([\s\S]*?)\2/gi,
    )) {
      attrs.set(key.toLowerCase(), decodeHTML(value).trim());
    }
    const property = attrs.get("property");
    if (property && !tags.has(property))
      tags.set(property, attrs.get("content") ?? "");
  }
  const caption = (tags.get("og:description") ?? "")
    .replace(/\s+/g, " ")
    .slice(0, 2000);
  const title = (tags.get("og:title") ?? "").slice(0, 200);
  return { title, caption, image: tags.get("og:image") };
}

export async function facebookPreview(value: unknown) {
  if (
    typeof value !== "string" ||
    value.length > 2048 ||
    !isFacebookLink(value)
  )
    throw new AppError("Usa un enlace HTTPS de Facebook.");
  const signal = AbortSignal.timeout(10000);
  try {
    const page = await download(new URL(value), false, signal);
    const { title, caption, image } = facebookMetadata(page.toString("utf8"));
    if (!image || !caption || /^facebook$/i.test(title)) throw new Error();
    const bytes = await download(new URL(image), true, signal);
    const thumbnail = await imageTask(async () => {
      const meta = await sharp(bytes, {
        limitInputPixels: 16000000,
      }).metadata();
      if (
        !["jpeg", "webp", "png"].includes(meta.format) ||
        meta.width < 120 ||
        meta.height < 120
      )
        throw new Error();
      return previewBuffer(bytes);
    });
    return {
      title,
      caption,
      image: "data:image/webp;base64," + thumbnail.toString("base64"),
    };
  } catch {
    throw new AppError(
      "Facebook no ofreció una vista previa. Puedes adjuntar una imagen o guardar solo el enlace.",
      422,
    );
  }
}
