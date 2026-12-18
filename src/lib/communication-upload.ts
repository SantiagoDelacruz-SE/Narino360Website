import Busboy from "@fastify/busboy";
import { createWriteStream } from "node:fs";
import { open, stat, statfs } from "node:fs/promises";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { AppError } from "./domain";
import { IMAGE_MB, VIDEO_MB } from "./communications";
import { mediaDir } from "./media";

const MB = 1024 * 1024;

// Stream one file to a private, server-generated path, even for large videos.
export async function receivePost(request: Request, path: string) {
  const type = request.headers.get("content-type") ?? "";
  if (!request.body || !type.startsWith("multipart/form-data"))
    throw new AppError("Formulario de publicación no válido.");
  const length = Number(request.headers.get("content-length"));
  const maximum = VIDEO_MB * MB;
  const tooLarge = new AppError(
    "El video supera los " + VIDEO_MB + " MB.",
    413,
  );
  if (length > maximum + 65536) throw tooLarge;
  const { bavail, bsize } = await statfs(mediaDir);
  if (bavail * bsize < (length || maximum) + 16 * MB)
    throw new AppError(
      "No hay espacio suficiente. Puedes publicar el enlace del video.",
      507,
    );
  const fields: Record<string, string> = Object.create(null);
  let upload: Promise<void> | undefined;
  let invalid = false;
  let exceeded = false;
  const controller = new AbortController();
  try {
    const parser = new Busboy({
      headers: { "content-type": type },
      limits: { files: 1, fields: 6, fieldSize: 10000, fileSize: maximum + 1 },
    });
    parser.on("filesLimit", () => {
      invalid = true;
    });
    parser.on("fieldsLimit", () => {
      invalid = true;
    });
    parser.on("field", (key, value, shortName, shortValue) => {
      if (shortName || shortValue || key in fields) invalid = true;
      fields[key] = value;
    });
    parser.on("file", (name, file, filename) => {
      if (name !== "file" || !filename) {
        invalid = true;
        file.resume();
        return;
      }
      file.on("limit", () => {
        exceeded = true;
      });
      upload = pipeline(
        file,
        createWriteStream(path, { flags: "wx", mode: 0o600 }),
        { signal: controller.signal },
      );
      upload.catch((error) => parser.destroy(error));
    });
    await pipeline(
      Readable.fromWeb(
        request.body as import("node:stream/web").ReadableStream<Uint8Array>,
      ),
      parser,
    );
    await upload;
  } catch {
    controller.abort();
    await upload?.catch(() => {});
    throw new AppError(
      "No se pudo recibir la publicación. Revisa el archivo y vuelve a intentarlo.",
    );
  }
  if (exceeded) throw tooLarge;
  if (invalid) throw new AppError("Adjunta un solo archivo por publicación.");
  return { fields, hasFile: !!upload };
}

// Do not trust the extension, client filename or multipart content type.
export async function mediaExtension(path: string) {
  const { size } = await stat(path);
  const file = await open(path, "r");
  try {
    const header = Buffer.alloc(Math.min(size, 4096));
    await file.read(header, 0, header.length, 0);
    if (
      size >= 32 &&
      header.toString("ascii", 4, 8) === "ftyp" &&
      /^(isom|iso[2-9]|mp4[12]|avc1|M4V |dash)$/.test(
        header.toString("ascii", 8, 12),
      )
    ) {
      let movie = false,
        data = false;
      for (let offset = 0, n = 0; offset + 8 <= size && n < 4096; n++) {
        const box = Buffer.alloc(16);
        await file.read(box, 0, 16, offset);
        const kind = box.toString("ascii", 4, 8);
        const len = box.readUInt32BE(0);
        const bytes =
          len === 1 ? Number(box.readBigUInt64BE(8)) : len || size - offset;
        if (bytes < (len === 1 ? 16 : 8) || offset + bytes > size) break;
        if (kind === "moov" && bytes > 16) movie = true;
        if (kind === "mdat" && bytes > 8) data = true;
        if (movie && data) return "mp4";
        offset += bytes;
      }
      throw new AppError("El MP4 está incompleto.");
    }
    if (
      header.length >= 32 &&
      header.readUInt32BE(0) === 0x1a45dfa3 &&
      header.includes("webm") &&
      header.includes(Buffer.from("18538067", "hex"))
    )
      return "webm";
    if (size > IMAGE_MB * MB)
      throw new AppError(
        "Usa imágenes de hasta 15 MB o videos MP4 y WebM.",
        413,
      );
    return "webp";
  } finally {
    await file.close();
  }
}
