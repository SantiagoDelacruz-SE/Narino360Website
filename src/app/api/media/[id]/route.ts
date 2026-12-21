import { NextResponse } from "next/server";
import { open } from "node:fs/promises";
import { Readable } from "node:stream";
import {
  readAssets,
  assetPath,
  canViewAsset,
  isObservatoryMap,
} from "@/lib/media";
import { ensureThumbnail } from "@/lib/images";
import { identity, errorResponse } from "@/lib/http";
import { publicationFormat } from "@/lib/communications";
import { AppError } from "@/lib/domain";
export const runtime = "nodejs";
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await identity();
    const { id } = await context.params;
    const asset = readAssets().find((a) => a.id === id);
    if (!asset?.filename) throw new AppError("Archivo no encontrado.", 404);
    if (!canViewAsset(user.role, asset))
      throw new AppError("Acceso restringido.", 403);
    const variant = new URL(request.url).searchParams.get("size");
    if (variant && variant !== "thumbnail")
      throw new AppError("Tamaño de imagen no válido.");
    const isPdf = asset.kind === "documento" || asset.kind === "publicacion";
    const video =
      asset.kind === "comunicacion" && publicationFormat(asset) === "Video";
    if (variant && (isPdf || video))
      throw new AppError("Este archivo no tiene miniatura.");
    const filename = variant
      ? await ensureThumbnail(asset.filename)
      : assetPath(asset.filename);
    const file = await open(filename, "r");
    try {
      const info = await file.stat();
      const etag =
        '"' +
        asset.id +
        "-" +
        (variant || "original") +
        "-" +
        info.size.toString(16) +
        "-" +
        Math.trunc(info.mtimeMs).toString(16) +
        '"';
      const headers: Record<string, string> = {
        "Content-Type": isPdf ? "application/pdf" : "image/webp",
        "Content-Length": String(info.size),
        "Cache-Control": isObservatoryMap(asset)
          ? "private, no-store"
          : "private, no-cache",
        Vary: "Cookie",
        ETag: etag,
        "X-Content-Type-Options": "nosniff",
        ...(isPdf
          ? {
              "Content-Disposition":
                'attachment; filename="' + asset.filename + '"',
              "Content-Security-Policy": "sandbox",
            }
          : {}),
      };
      if (request.headers.get("if-none-match") === etag) {
        await file.close();
        return new NextResponse(null, { status: 304, headers });
      }
      let range;
      if (video) {
        headers["Content-Type"] = asset.filename.endsWith(".mp4")
          ? "video/mp4"
          : "video/webm";
        headers["Accept-Ranges"] = "bytes";
        const requested = request.headers.get("range");
        if (
          requested &&
          (!request.headers.has("if-range") ||
            request.headers.get("if-range") === etag)
        ) {
          const parts = /^bytes=(\d*)-(\d*)$/.exec(requested);
          const start = parts?.[1]
            ? Number(parts[1])
            : Math.max(0, info.size - Number(parts?.[2]));
          const end =
            parts?.[1] && parts[2]
              ? Math.min(Number(parts[2]), info.size - 1)
              : info.size - 1;
          if (!parts || start > end || start >= info.size) {
            await file.close();
            return new Response(null, {
              status: 416,
              headers: { "Content-Range": "bytes */" + info.size },
            });
          }
          range = { start, end };
          headers["Content-Range"] =
            "bytes " + start + "-" + end + "/" + info.size;
          headers["Content-Length"] = String(end - start + 1);
        }
      }
      const stream = Readable.toWeb(
        file.createReadStream({ autoClose: true, ...range }),
      ) as ReadableStream<Uint8Array>;
      return new NextResponse(stream, { headers, status: range ? 206 : 200 });
    } catch (e) {
      await file.close().catch(() => {});
      throw e;
    }
  } catch (e) {
    if (e && typeof e === "object" && "code" in e && e.code === "ENOENT")
      return errorResponse(new AppError("Archivo no encontrado.", 404));
    return errorResponse(e);
  }
}
