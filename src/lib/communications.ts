import {
  AppError,
  type Asset,
  textField,
  validatePublicationDate,
} from "./domain";

export const VIDEO_MB = 80;
export const IMAGE_MB = 15;
export function publicationFormat(asset: Asset) {
  if (!asset.filename || asset.linkPreview) return "Enlace";
  return /\.(mp4|webm)$/.test(asset.filename) ? "Video" : "Imagen";
}

export function communicationFields(
  value: Record<string, unknown>,
  hasFile: boolean,
) {
  const title = textField(value.title, "Título", 200);
  const caption = textField(value.caption ?? "", "Descripción", 2000, 0);
  const publicationDate = validatePublicationDate(value.publicationDate);
  const raw = textField(value.url ?? "", "Enlace", 2048, 0);
  if (!hasFile && !raw)
    throw new AppError("Adjunta una imagen o un video, o pega un enlace.");
  let url: string | undefined;
  if (raw) {
    const parsed = URL.parse(raw);
    if (
      !parsed ||
      parsed.protocol !== "https:" ||
      parsed.username ||
      parsed.password
    )
      throw new AppError("Escribe un enlace HTTPS válido y sin credenciales.");
    url = parsed.href;
  }
  return { title, caption, publicationDate, url };
}

export function isFacebookLink(value: string) {
  const url = URL.parse(value);
  return (
    !!url &&
    url.protocol === "https:" &&
    !url.port &&
    !url.username &&
    !url.password &&
    /^(?:(?:www|m|web|mbasic)\.)?(?:facebook\.com|fb\.watch|fb\.com)$/.test(
      url.hostname,
    )
  );
}
