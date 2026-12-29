"use client";
import { useVisibleComponents } from "./publication-context";
import { useState } from "react";
import {
  MUNICIPALITIES,
  X_ACCOUNT,
  X_HASHTAG,
  type Component,
} from "@/lib/domain";
import { api } from "./api";

type Preview = { url: string; text: string; date: string };
export default function XNewsForm({
  component,
  onSaved,
}: {
  component?: Component;
  onSaved: () => Promise<void>;
}) {
  const components = useVisibleComponents();
  const [url, setUrl] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (!preview) {
        setPreview(
          await api<Preview>("/api/noticias-x", {
            method: "POST",
            body: JSON.stringify({ url }),
          }),
        );
        return;
      }
      const data = Object.fromEntries(new FormData(event.currentTarget));
      await api("/api/jornadas", {
        method: "POST",
        body: JSON.stringify({
          ...data,
          recordType: "Noticia",
          xUrl: preview.url,
          objective:
            "Informar sobre la publicación de @" + X_ACCOUNT + " en X.",
          people: null,
          families: 0,
          weaponsSeized: 0,
          weaponsVoluntary: 0,
        }),
      });
      await onSaved();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form key={preview?.url ?? "link"} className="form-stack" onSubmit={submit}>
      {!preview ? (
        <>
          <p>
            Pega el enlace de una publicación de{" "}
            <a
              className="text-link"
              href={"https://x.com/" + X_ACCOUNT}
              target="_blank"
              rel="noopener noreferrer"
            >
              @{X_ACCOUNT}
            </a>{" "}
            que incluya <strong>{X_HASHTAG}</strong> en el texto original.
          </p>
          <p>
            <a
              className="text-link"
              href={
                "https://x.com/search?q=" +
                encodeURIComponent("from:" + X_ACCOUNT + " " + X_HASHTAG) +
                "&src=typed_query&f=live"
              }
              target="_blank"
              rel="noopener noreferrer"
            >
              Buscar {X_HASHTAG} en X ↗
            </a>
          </p>
          <label>
            Enlace de X
            <input
              required
              type="url"
              maxLength={1000}
              disabled={busy}
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setError("");
              }}
              placeholder={"https://x.com/" + X_ACCOUNT + "/status/…"}
            />
          </label>
          <button type="submit" className="button primary" disabled={busy}>
            {busy ? "Consultando X…" : "Revisar publicación"}
          </button>
        </>
      ) : (
        <>
          <div className="x-preview">
            <div className="inline-actions">
              <a
                className="text-link"
                target="_blank"
                rel="noopener noreferrer"
                href={preview.url}
              >
                Abrir original en X · @{X_ACCOUNT}
              </a>
              <button
                type="button"
                disabled={busy}
                className="text-link"
                onClick={() => {
                  setPreview(null);
                  setError("");
                }}
              >
                Cambiar enlace
              </button>
            </div>
            <p>{preview.text}</p>
          </div>
          <label>
            Título de la noticia
            <input required name="title" maxLength={200} />
          </label>
          <label>
            Resumen de la noticia
            <textarea
              name="summary"
              rows={5}
              maxLength={8000}
              required
              defaultValue={preview.text.length <= 8000 ? preview.text : ""}
            />
          </label>
          <div className="field-grid">
            <label>
              Fecha de publicación
              <input
                type="date"
                name="date"
                defaultValue={preview.date}
                required
              />
            </label>
            <label>
              Municipio
              <select name="municipality" required defaultValue="">
                <option value="">Selecciona un municipio</option>
                {MUNICIPALITIES.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <label>
              Componente
              <select name="program" required defaultValue={component || ""}>
                <option value="">Selecciona un componente</option>
                {components.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="x-confirm">
            <input type="checkbox" required /> Revisé el original de @
            {X_ACCOUNT} y confirmo los datos de la noticia.
          </label>
          <button type="submit" disabled={busy} className="button primary">
            {busy ? "Guardando…" : "Publicar en Nariño 360"}
          </button>
        </>
      )}
      {error && (
        <div role="alert" className="form-error">
          {error}
        </div>
      )}
    </form>
  );
}
