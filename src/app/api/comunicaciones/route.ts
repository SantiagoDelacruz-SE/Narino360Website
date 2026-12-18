import { randomUUID } from "node:crypto";
import { mkdir, rename, rm } from "node:fs/promises";
import sharp from "sharp";
import { AppError, type Asset } from "@/lib/domain";
import { communicationFields } from "@/lib/communications";
import { receivePost, mediaExtension } from "@/lib/communication-upload";
import { imageTask } from "@/lib/images";
import { audit } from "@/lib/db";
import { editor, actor, body, errorResponse, sameOrigin } from "@/lib/http";
import { assetPath, mediaDir, readAssets, writeAssets } from "@/lib/media";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const id = randomUUID();
  const temp = assetPath(id + ".upload");
  let destination: string | undefined;
  try {
    sameOrigin(request);
    const user = await editor();
    await mkdir(mediaDir, { recursive: true, mode: 0o700 });
    const { fields, hasFile } = await receivePost(request, temp);
    const details = communicationFields(fields, hasFile);
    const uploadId = fields.uploadId;
    if (
      uploadId &&
      !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(uploadId)
    )
      throw new AppError("Identificador de carga no válido.");
    let filename = "";
    if (hasFile) {
      const ext = await mediaExtension(temp);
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

export async function PATCH(request: Request) {
  try {
    sameOrigin(request);
    const user = await editor();
    const data = await body(request);
    const assets = readAssets();
    const asset = assets.find(
      (a) => a.id === data.id && a.kind === "comunicacion",
    );
    if (!asset) throw new AppError("Publicación no encontrada.", 404);
    Object.assign(asset, communicationFields(data, !!asset.filename));
    writeAssets(assets);
    audit(actor(user), user.role, "comunicacion.editada", asset.id);
    return Response.json({ asset });
  } catch (e) {
    return errorResponse(e);
  }
}
