import { randomUUID } from "node:crypto";
import { mkdir, rename, rm } from "node:fs/promises";
import sharp from "sharp";
import { AppError, type Asset } from "@/lib/domain";
import { communicationFields } from "@/lib/communications";
import { receivePost, mediaExtension } from "@/lib/communication-upload";
import { imageTask, thumbnailPath } from "@/lib/images";
import { audit } from "@/lib/db";
import { editor, actor, body, errorResponse, sameOrigin } from "@/lib/http";
import { assetPath, mediaDir, readAssets, writeAssets } from "@/lib/media";
export const runtime = "nodejs";

export function POST(request: Request) {
  return save(request, false);
}
export function PATCH(request: Request) {
  return save(request, true);
}

async function save(request: Request, editing: boolean) {
  const id = randomUUID();
  const temp = assetPath(id + ".upload");
  let destination: string | undefined;
  try {
    sameOrigin(request);
    const user = await editor();
    await mkdir(mediaDir, { recursive: true, mode: 0o700 });
    const { fields, hasFile } =
      editing &&
      request.headers.get("content-type")?.startsWith("application/json")
        ? { fields: await body(request), hasFile: false }
        : await receivePost(request, temp);
    const preview = hasFile && (editing || fields.preview === "true");
    const uploadId = fields.uploadId;
    if (
      uploadId &&
      !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(uploadId)
    )
      throw new AppError("Identificador de carga no válido.");
    let filename = "";
    if (hasFile) {
      const ext = await mediaExtension(temp);
      if (preview && ext !== "webp")
        throw new AppError("La portada debe ser una imagen.");
      filename = id + "." + ext;
      destination = assetPath(filename);
      if (ext === "webp") {
        const output = destination;
        await imageTask(async () => {
          try {
            const image = sharp(temp, { limitInputPixels: 40000000 });
            const { format } = await image.metadata();
            if (!["jpeg", "png", "webp"].includes(format)) throw new Error();
            await image
              .rotate()
              .resize(4096, 4096, { fit: "inside", withoutEnlargement: true })
              .webp({ quality: 90 })
              .toFile(output);
          } catch {
            throw new AppError(
              "Selecciona una imagen JPG, PNG o WebP o un video MP4 o WebM válido.",
            );
          }
        });
      } else await rename(temp, destination);
    }
    const assets = readAssets();
    if (editing) {
      const asset = assets.find(
        (a) => a.id === fields.id && a.kind === "comunicacion",
      );
      if (!asset) throw new AppError("Publicación no encontrada.", 404);
      const attached = !!asset.filename && !asset.linkPreview;
      if (attached && hasFile)
        throw new AppError("La publicación ya tiene un archivo.");
      const details = communicationFields(fields, attached);
      const previous =
        asset.linkPreview && (hasFile || asset.url !== details.url)
          ? asset.filename
          : "";
      if (previous || hasFile) {
        asset.filename = filename;
        asset.linkPreview = hasFile || undefined;
      }
      Object.assign(asset, details);
      writeAssets(assets);
      destination = undefined;
      if (previous) {
        for (const path of [assetPath(previous), thumbnailPath(previous)])
          await rm(path, { force: true }).catch(() =>
            console.warn("No se pudo retirar la portada anterior."),
          );
      }
      audit(actor(user), user.role, "comunicacion.editada", asset.id);
      return Response.json({ asset });
    }
    const details = communicationFields(fields, hasFile && !preview);
    const existing =
      uploadId &&
      assets.find((a) => a.kind === "comunicacion" && a.uploadId === uploadId);
    if (existing) return Response.json({ asset: existing });
    const asset: Asset = {
      ...details,
      id,
      kind: "comunicacion",
      createdAt: new Date().toISOString(),
      filename,
      linkPreview: preview || undefined,
      program: "",
      municipality: "",
      activityId: null,
      uploadId,
    };
    writeAssets([...assets, asset]);
    destination = undefined;
    audit(actor(user), user.role, "comunicacion.creada", id);
    return Response.json({ asset }, { status: 201 });
  } catch (e) {
    return errorResponse(e);
  } finally {
    await rm(temp, { force: true });
    if (destination) await rm(destination, { force: true });
  }
}
