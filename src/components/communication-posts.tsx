/* eslint-disable @next/next/no-img-element -- authenticated media */
"use client";
import { useState } from "react";
import {
  ExternalLink,
  Images,
  Link2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Video,
} from "lucide-react";
import { normalize, type Asset } from "@/lib/domain";
import { IMAGE_MB, VIDEO_MB, publicationFormat } from "@/lib/communications";
import { api } from "./api";
import Modal from "./modal";

const icons = { Imagen: Images, Video, Enlace: Link2 };
const formatter = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "long",
  timeZone: "UTC",
});

function PostForm({
  post,
  onSaved,
  onClose,
}: {
  post?: Asset;
  onSaved: () => Promise<void>;
  onClose: () => void;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploadId] = useState(() => crypto.randomUUID());
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    const file = data.get("file");
    if (!(file instanceof File) || !file.size) data.delete("file");
    if (
      !post?.filename &&
      !data.has("file") &&
      !String(data.get("url")).trim()
    ) {
      setError("Adjunta una imagen o un video, o pega un enlace.");
      return;
    }
    if (
      file instanceof File &&
      file.size >
        (file.type.startsWith("video/") ? VIDEO_MB : IMAGE_MB) * 1024 * 1024
    ) {
      setError(
        "La imagen puede pesar hasta " +
          IMAGE_MB +
          " MB y el video hasta " +
          VIDEO_MB +
          " MB.",
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      data.set("uploadId", uploadId);
      await api(
        "/api/comunicaciones",
        post
          ? {
              method: "PATCH",
              body: JSON.stringify({
                ...Object.fromEntries(data),
                id: post.id,
              }),
            }
          : { method: "POST", body: data, timeoutMs: 300000 },
      );
      await onSaved();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={post ? "Editar publicación" : "Nueva publicación"}
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <form onSubmit={submit} aria-busy={busy}>
        <fieldset className="catalog-form" disabled={busy}>
          <label>
            Título
            <input
              name="title"
              required
              maxLength={200}
              defaultValue={post?.title}
              placeholder="Nombre de la publicación"
            />
          </label>
          <label>
            Fecha de publicación
            <input
              name="publicationDate"
              required
              type="date"
              defaultValue={
                post?.publicationDate ??
                new Intl.DateTimeFormat("sv-SE", {
                  timeZone: "America/Bogota",
                }).format(new Date())
              }
            />
          </label>
          <label>
            Descripción
            <textarea
              name="caption"
              rows={3}
              maxLength={2000}
              defaultValue={post?.caption}
            />
          </label>
          {!post && (
            <>
              <label>
                Imagen o video
                <input
                  type="file"
                  name="file"
                  accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                />
              </label>
              <p className="form-help">
                JPG, PNG o WebP hasta {IMAGE_MB} MB. MP4 o WebM hasta {VIDEO_MB}{" "}
                MB.
              </p>
            </>
          )}
          <label>
            Enlace a la publicación
            <input
              name="url"
              type="url"
              maxLength={2048}
              defaultValue={post?.url}
              required={!!post && !post.filename}
              placeholder="https://www.facebook.com/…"
            />
          </label>
          {!post && (
            <p className="form-help">
              Puedes compartir solo un enlace o incluirlo con la imagen o el
              video.
            </p>
          )}
          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
          )}
          <button className="button primary" disabled={busy}>
            {busy ? "Guardando…" : post ? "Guardar cambios" : "Publicar"}
          </button>
        </fieldset>
      </form>
    </Modal>
  );
}

function PostLink({ url }: { url: string }) {
  const host = new URL(url).hostname;
  const facebook = /(^|\.)(facebook\.com|fb\.watch|fb\.com)$/.test(host);
  return (
    <a
      className="button secondary"
      target="_blank"
      rel="noopener noreferrer"
      href={url}
    >
      <ExternalLink size={15} />
      {facebook ? "Ver en Facebook" : "Abrir enlace"}
    </a>
  );
}

export default function CommunicationPosts({
  assets,
  canEdit,
  onImage,
  onDelete,
  onRefresh,
  onFacebook,
}: {
  assets: Asset[];
  canEdit: boolean;
  onImage: (a: Asset) => void;
  onDelete: (a: Asset) => Promise<void>;
  onRefresh: () => Promise<void>;
  onFacebook: () => void;
}) {
  const [editing, setEditing] = useState<Asset | "new" | null>(null);
  const [query, setQuery] = useState("");
  const [format, setFormat] = useState("");
  const posts = assets
    .filter((a) => a.kind === "comunicacion")
    .sort(
      (a, b) =>
        (b.publicationDate ?? "").localeCompare(a.publicationDate ?? "") ||
        b.createdAt.localeCompare(a.createdAt),
    );
  const visible = posts.filter(
    (a) =>
      (!format || publicationFormat(a) === format) &&
      normalize([a.title, a.caption, a.url].join(" ")).includes(
        normalize(query.trim()),
      ),
  );
  const reset = () => {
    setFormat("");
    setQuery("");
  };
  return (
    <section className="publications-section comm-posts">
      <div className="section-heading">
        <div>
          <h2>Publicaciones institucionales</h2>
          <p>Imágenes, videos y enlaces a redes sociales.</p>
        </div>
        <div className="inline-actions">
          <button className="button secondary" onClick={onFacebook}>
            <ExternalLink size={16} />
            Facebook institucional
          </button>
          {canEdit && (
            <button
              className="button primary"
              onClick={() => setEditing("new")}
            >
              <Plus size={17} />
              Nueva publicación
            </button>
          )}
        </div>
      </div>
      {posts.length > 0 && (
        <div className="publication-filters">
          <label className="search-box">
            <Search size={16} />
            <input
              aria-label="Buscar publicación"
              placeholder="Buscar por título, descripción o enlace"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <label>
            <span className="sr-only">Formato</span>
            <select value={format} onChange={(e) => setFormat(e.target.value)}>
              <option value="">Todos los formatos</option>
              {Object.keys(icons)
                .filter((f) => posts.some((a) => publicationFormat(a) === f))
                .map((f) => (
                  <option key={f}>{f}</option>
                ))}
            </select>
          </label>
          <button
            className="text-button"
            disabled={!format && !query}
            onClick={reset}
          >
            Restablecer
          </button>
        </div>
      )}
      {!visible.length ? (
        <div className="empty-state">
          <Images size={32} />
          <h3>
            {posts.length ? "Sin coincidencias" : "Aún no hay publicaciones"}
          </h3>
          <p>
            {posts.length
              ? "Prueba con otra búsqueda o formato."
              : canEdit
                ? "Usa «Nueva publicación» para compartir una imagen, un video o un enlace."
                : "Puedes consultar las novedades en la página institucional de Facebook."}
          </p>
        </div>
      ) : (
        <div className="publication-grid">
          {visible.map((a) => {
            const type = publicationFormat(a),
              Icon = icons[type],
              src = "/api/media/" + a.id;
            return (
              <article className="publication-card" key={a.id}>
                {type === "Imagen" && (
                  <button
                    className="comm-image"
                    onClick={() => onImage(a)}
                    aria-label={"Ampliar " + a.title}
                  >
                    <img
                      alt={a.title}
                      src={src + "?size=thumbnail"}
                      loading="lazy"
                    />
                  </button>
                )}
                {type === "Video" && (
                  <video
                    controls
                    playsInline
                    preload="metadata"
                    src={src}
                    aria-label={a.title}
                  />
                )}
                <div className="publication-card-body">
                  <div className="publication-date">
                    <Icon size={16} />
                    {type} ·{" "}
                    <time dateTime={a.publicationDate}>
                      {formatter.format(new Date(a.publicationDate!))}
                    </time>
                  </div>
                  <h3>{a.title}</h3>
                  {a.caption && (
                    <p className="publication-description">{a.caption}</p>
                  )}
                  {a.url && (
                    <small className="comm-host">
                      {new URL(a.url).hostname}
                    </small>
                  )}
                </div>
                {(a.url || canEdit) && (
                  <footer>
                    {a.url && <PostLink url={a.url} />}
                    {canEdit && (
                      <div className="inline-actions">
                        <button
                          className="icon-button"
                          aria-label={"Editar " + a.title}
                          onClick={() => setEditing(a)}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          className="icon-button publication-delete"
                          aria-label={"Eliminar " + a.title}
                          onClick={() => void onDelete(a)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    )}
                  </footer>
                )}
              </article>
            );
          })}
        </div>
      )}
      {editing && canEdit && (
        <PostForm
          post={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            await onRefresh();
            reset();
            setEditing(null);
          }}
        />
      )}
    </section>
  );
}
