import { NextResponse } from "next/server";
import { mkdirSync, writeFileSync, unlinkSync, existsSync } from "node:fs";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { imageTask, previewBuffer, thumbnailPath } from "@/lib/images";
import {
  publicationCatalog,
  canViewAsset,
  readCatalog,
  readAssets,
  writeAssets,
  mediaDir,
  assetPath,
} from "@/lib/media";
import { audit, db, listActivities } from "@/lib/db";
import {
  body,
  identity,
  editor,
  sameOrigin,
  actor,
  errorResponse,
} from "@/lib/http";
import {
  AppError,
  assetComponent,
  bulletinTitle,
  COUNCIL,
  normalize,
  textField,
  publicationMetadata,
  COMPONENTS,
  currentComponent,
  MUNICIPALITIES,
  type Asset,
} from "@/lib/domain";
export const runtime = "nodejs";
export async function GET() {
  try {
    const user = await identity();
    return NextResponse.json(publicationCatalog(user.role));
  } catch (e) {
    return errorResponse(e);
  }
}
export async function POST(request: Request) {
  let createdPath: string | undefined;
  let createdPreview: string | undefined;
  const requestId = randomUUID(),
    started = Date.now();
  let phase = "authorization";
  const trace = (
    event: string,
    details: Record<string, string | number> = {},
  ) =>
    console.info(
      "[media-upload] " +
        JSON.stringify({
          requestId,
          event,
          phase,
          elapsedMs: Date.now() - started,
          rssMB: Math.round(process.memoryUsage().rss / 1024 / 1024),
          ...details,
        }),
    );
  try {
    sameOrigin(request);
    const user = await editor();
    phase = "receiving";
    trace("started");
    const limit = 16 * 1024 * 1024;
    if (Number(request.headers.get("content-length")) > limit)
      throw new AppError("El archivo supera el máximo de 15 MB.", 413);
    const reader = request.body?.getReader();
    if (!reader) throw new AppError("Archivo requerido.");
    let size = 0;
    const chunks: Uint8Array[] = [];
    while (true) {
      const r = await reader.read();
      if (r.done) break;
      size += r.value.length;
      if (size > limit) {
        await reader.cancel();
        throw new AppError("El archivo supera el máximo de 15 MB.", 413);
      }
      chunks.push(r.value);
    }
    const data = await new Response(Buffer.concat(chunks), {
      headers: { "content-type": request.headers.get("content-type") || "" },
    }).formData();
    const file = data.get("file");
    if (
      !(file instanceof File) ||
      file.size > 15 * 1024 * 1024 ||
      file.size === 0
    )
      throw new AppError("Selecciona un archivo de hasta 15 MB.");
    const kind = textField(data.get("kind"), "Tipo");
    if (
      ![
        "evidencia",
        "diapositiva",
        "documento",
        "publicacion",
        "mapa-influencia",
      ].includes(kind)
    )
      throw new AppError("Tipo de archivo no válido.");
    if (kind === "mapa-influencia" && user.role !== "Administrador")
      throw new AppError(
        "Solo administración puede cargar el mapa del Observatorio.",
        403,
      );
    const uploadId = data.get("uploadId")
      ? textField(data.get("uploadId"), "Identificador de carga", 36)
      : undefined;
    if (
      uploadId &&
      !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(
        uploadId,
      )
    )
      throw new AppError("Identificador de carga no válido.");
    const previousUpload = () => {
      const asset = uploadId
        ? readAssets().find((item) => item.uploadId === uploadId)
        : undefined;
      if (asset && !canViewAsset(user.role, asset))
        throw new AppError("Acceso restringido.", 403);
      if (asset && asset.kind !== kind)
        throw new AppError("El identificador corresponde a otra carga.", 409);
      return asset;
    };
    const reusedResponse = (asset: Asset) => {
      trace("confirmed");
      return NextResponse.json(
        { asset },
        { headers: { "X-Request-ID": requestId } },
      );
    };
    const previous = previousUpload();
    if (previous) return reusedResponse(previous);
    const caption = textField(
      data.get("caption") || "",
      "Descripción",
      2000,
      0,
    );
    const municipality = textField(
        data.get("municipality") || "",
        "Municipio",
        100,
        0,
      ),
      program = currentComponent(
        textField(data.get("program") || "", "Programa", 100, 0),
      );
    if (municipality && !MUNICIPALITIES.some((m) => m === municipality))
      throw new AppError("Municipio no válido.");
    if (program && !COMPONENTS.some((p) => p === program))
      throw new AppError("Programa no válido.");
    const activityId = data.get("activityId")
      ? Number(data.get("activityId"))
      : null;
    if (
      activityId !== null &&
      (!Number.isSafeInteger(activityId) ||
        !db()
          .prepare(
            "SELECT id FROM jornadas WHERE id=? AND COALESCE(json_extract(payload,'$.recordType'),'')<>?",
          )
          .get(activityId, COUNCIL))
    )
      throw new AppError("Jornada asociada no válida.");
    if (
      kind === "mapa-influencia" &&
      (program !== "Observatorio" || municipality || activityId !== null)
    )
      throw new AppError(
        "El mapa de influencia corresponde al Observatorio departamental.",
      );
    const metadata: Pick<Asset, "publicationType" | "publicationDate"> =
      kind === "publicacion"
        ? publicationMetadata(
            {
              publicationType: data.get("publicationType"),
              publicationDate: data.get("publicationDate"),
            },
            readCatalog().sections,
          )
        : {};
    const component =
      program ||
      (kind === "publicacion" && activityId
        ? listActivities().find((a) => a.id === activityId)?.program
        : "Observatorio");
    const title =
      bulletinTitle(
        component ?? "",
        metadata.publicationType,
        metadata.publicationDate,
      ) ?? textField(data.get("title"), "Título", 200);
    const scope = { kind: kind as Asset["kind"], program, activityId, title };
    if (!canViewAsset(user.role, scope))
      throw new AppError("Acceso restringido.", 403);
    trace("received", { kind, bytes: file.size });
    const id = randomUUID(),
      buffer = Buffer.from(await file.arrayBuffer());
    let encoded: Buffer, ext: string;
    let preview: Buffer | undefined;
    if (kind === "documento" || kind === "publicacion") {
      if (!buffer.subarray(0, 5).equals(Buffer.from("%PDF-")))
        throw new AppError("Los soportes documentales deben ser PDF.");
      encoded = buffer;
      ext = "pdf";
    } else {
      phase = "processing";
      try {
        const result = await imageTask(async () => {
          const imageMetadata = await sharp(buffer, {
            limitInputPixels: 40000000,
          }).metadata();
          const format = imageMetadata.format;
          trace("processing", {
            width: imageMetadata.width || 0,
            height: imageMetadata.height || 0,
          });
          if (!format || !["jpeg", "png", "webp"].includes(format))
            throw new Error("Formato no permitido");
          const full = await sharp(buffer, {
            limitInputPixels: 40000000,
            animated: false,
          })
            .rotate()
            .resize({
              width: 4096,
              height: 4096,
              fit: "inside",
              withoutEnlargement: true,
            })
            .webp(
              kind === "mapa-influencia" ? { lossless: true } : { quality: 90 },
            )
            .toBuffer();
          return { encoded: full, preview: await previewBuffer(full) };
        });
        encoded = result.encoded;
        preview = result.preview;
      } catch {
        throw new AppError(
          "No se pudo leer la imagen. Usa JPG, PNG o WebP de hasta 40 megapíxeles.",
        );
      }
      ext = "webp";
    }
    // Another request with this ID may have finished during image processing.
    // The check and synchronous catalog write below cannot interleave within
    // the single service process that owns this disk.
    const concurrent = previousUpload();
    if (concurrent) return reusedResponse(concurrent);
    if (
      metadata.publicationType &&
      !readCatalog().sections.includes(metadata.publicationType)
    )
      throw new AppError("Las secciones cambiaron. Actualiza la página.", 409);
    phase = "persisting";
    trace("persisting", { bytes: encoded.length });
    mkdirSync(mediaDir, { recursive: true, mode: 0o700 });
    const filename = id + "." + ext;
    createdPath = assetPath(filename);
    writeFileSync(createdPath, encoded, { mode: 0o600 });
    if (preview) {
      createdPreview = thumbnailPath(filename);
      writeFileSync(createdPreview, preview, { mode: 0o600 });
    }
    const asset: Asset = {
      id,
      kind: kind as Asset["kind"],
      title,
      caption,
      municipality,
      program,
      activityId,
      filename,
      createdAt: new Date().toISOString(),
      ...metadata,
      ...(uploadId ? { uploadId } : {}),
    };
    // Image processing can yield while an administrator reassigns the activity.
    if (activityId && !canViewAsset(user.role, asset))
      throw new AppError("Acceso restringido.", 403);
    writeAssets([...readAssets(), asset]);
    createdPath = undefined;
    createdPreview = undefined;
    audit(actor(user), user.role, "archivo.cargado", id);
    trace("completed");
    return NextResponse.json(
      { asset },
      { status: 201, headers: { "X-Request-ID": requestId } },
    );
  } catch (e) {
    if (phase !== "authorization")
      trace("failed", {
        status: e instanceof AppError ? e.status : 500,
        errorType: e instanceof Error ? e.name : "Unknown",
        code:
          e &&
          typeof e === "object" &&
          "code" in e &&
          typeof e.code === "string"
            ? e.code
            : "none",
      });
    if (createdPreview && existsSync(/*turbopackIgnore: true*/ createdPreview))
      unlinkSync(/*turbopackIgnore: true*/ createdPreview);
    if (createdPath && existsSync(/*turbopackIgnore: true*/ createdPath))
      unlinkSync(/*turbopackIgnore: true*/ createdPath);
    const response = errorResponse(e);
    response.headers.set("X-Request-ID", requestId);
    return response;
  }
}
export async function PUT(request: Request) {
  try {
    sameOrigin(request);
    const user = await editor();
    const value = await body(request);
    const items = readAssets();
    if (!Array.isArray(value.order)) throw new AppError("Orden no válido.");
    const visibleSlide = (a: Asset) =>
      a.kind === "diapositiva" && canViewAsset(user.role, a);
    const slides = items.filter(visibleSlide);
    if (
      value.order.length !== slides.length ||
      new Set(value.order).size !== slides.length ||
      value.order.some((id: unknown) => !slides.find((s) => s.id === id))
    )
      throw new AppError(
        "La lista de diapositivas cambió. Actualiza e intenta de nuevo.",
      );
    // An editor only sends the visible IDs. Keep restricted slides in their slots.
    const byId = new Map(slides.map((slide) => [slide.id, slide]));
    let index = 0;
    writeAssets(
      items.map((item) =>
        visibleSlide(item) ? byId.get(value.order[index++])! : item,
      ),
    );
    audit(actor(user), user.role, "diapositivas.ordenadas");
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
export async function DELETE(request: Request) {
  try {
    sameOrigin(request);
    const user = await editor();
    const value = await body(request);
    const items = readAssets(),
      asset = items.find((a) => a.id === value.id);
    if (!asset) throw new AppError("Archivo no encontrado.", 404);
    if (!canViewAsset(user.role, asset))
      throw new AppError("Acceso restringido.", 403);
    if (
      db()
        .prepare(
          "SELECT id FROM impactos_informes WHERE json_extract(payload,'$.sourceAssetId')=?",
        )
        .get(asset.id)
    )
      throw new AppError(
        "Este PDF es soporte de un informe de impacto. Cambia o desvincula el soporte del informe antes de eliminarlo.",
        409,
      );
    writeAssets(items.filter((a) => a.id !== asset.id));
    if (asset.filename)
      await imageTask(async () => {
        if (existsSync(assetPath(asset.filename)))
          unlinkSync(assetPath(asset.filename));
        const preview = thumbnailPath(asset.filename);
        if (existsSync(preview)) unlinkSync(preview);
      });
    audit(actor(user), user.role, "archivo.eliminado", asset.id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function PATCH(request: Request) {
  try {
    sameOrigin(request);
    const user = await editor();
    const value = await body(request);
    const { assets, sections } = readCatalog();
    const publications = assets.filter(
      (a) => a.kind === "publicacion" || a.kind === "documento",
    );
    if (value.action === "edit") {
      const asset = publications.find((a) => a.id === value.id);
      if (!asset) throw new AppError("Publicación no encontrada.", 404);
      if (!canViewAsset(user.role, asset))
        throw new AppError("Acceso restringido.", 403);
      if (value.section !== undefined) {
        if (!sections.includes(value.section))
          throw new AppError("Sección no válida.");
        asset.publicationType = value.section;
      }
      const program = assetComponent(
        asset,
        !asset.program && asset.activityId ? listActivities() : [],
      );
      const automatic =
        asset.kind === "publicacion" &&
        bulletinTitle(program ?? "", asset.publicationType);
      if (automatic) {
        const { publicationDate } = publicationMetadata(
          {
            publicationType: asset.publicationType,
            publicationDate: value.publicationDate ?? asset.publicationDate,
          },
          sections,
        );
        asset.publicationDate = publicationDate;
        asset.title = bulletinTitle(
          "Observatorio",
          asset.publicationType,
          publicationDate,
        )!;
      } else {
        asset.title = textField(value.title, "Título", 200);
      }
    } else {
      if (user.role !== "Administrador")
        throw new AppError(
          "Solo administración puede gestionar secciones.",
          403,
        );
      const index =
        value.action === "create" ? -1 : sections.indexOf(value.section);
      if (
        value.action !== "create" &&
        (index < 0 || value.section === "Otros productos")
      )
        throw new AppError("Sección no válida o reservada.");
      const members = publications.filter(
        (a) => a.publicationType === value.section,
      );
      if (value.action === "delete") {
        if (members.length)
          throw new AppError(
            "Mueve primero las publicaciones de esta sección.",
            409,
          );
        sections.splice(index, 1);
      } else if (value.action === "create" || value.action === "rename") {
        const name = textField(value.name, "Nombre", 80).replace(/\s+/g, " ");
        if (
          sections.some(
            (s, i) => i !== index && normalize(s) === normalize(name),
          )
        )
          throw new AppError("Ya existe una sección con ese nombre.");
        if (value.action === "create") {
          if (sections.length >= 50) throw new AppError("Máximo 50 secciones.");
          sections.push(name);
        } else {
          sections[index] = name;
          for (const asset of members) asset.publicationType = name;
        }
      } else throw new AppError("Operación no válida.");
    }
    writeAssets(assets, sections);
    audit(
      actor(user),
      user.role,
      "publicaciones." + value.action,
      value.action === "edit"
        ? value.id
        : value.action === "create"
          ? value.name
          : value.section,
    );
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
