"use client";
import Modal from "./modal";
import { PublicationContext } from "./publication-context";
import { useContext, useMemo, useState } from "react";
import {
  ArrowDownToLine,
  BookOpen,
  CalendarDays,
  FileText,
  Filter,
  Plus,
  Search,
  Trash2,
  Eye,
} from "lucide-react";
import {
  assetComponent,
  bulletinTitle,
  type Activity,
  normalize,
  type Asset,
  type Component,
} from "@/lib/domain";
import { api, number } from "./api";

const dateLabel = (value: string) =>
  new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
export default function Publications({
  assets,
  activities,
  canEdit,
  onUpload,
  onRefresh,
  onError,
  onPreview,
  component,
}: {
  assets: Asset[];
  activities?: Activity[];
  canEdit: boolean;
  onUpload: () => void;
  onRefresh: () => Promise<void>;
  onError: (message: string) => void;
  onPreview: (asset: Asset) => void;
  component?: Component;
}) {
  const { sections, admin } = useContext(PublicationContext);
  const [editing, setEditing] = useState<Asset | null>(null);
  const automaticTitle =
    editing?.kind === "publicacion"
      ? bulletinTitle(
          component ?? assetComponent(editing, activities) ?? "",
          editing.publicationType,
          editing.publicationDate,
        )
      : null;
  const [managing, setManaging] = useState(false);
  const [message, setMessage] = useState("");
  const [type, setType] = useState(""),
    [query, setQuery] = useState(""),
    [since, setSince] = useState(""),
    [until, setUntil] = useState(""),
    [busy, setBusy] = useState(false);
  const publications = useMemo(
    () =>
      assets.filter((a) => a.kind === "publicacion" || a.kind === "documento"),
    [assets],
  );
  const categories = sections
    .map((category, index) => ({
      category,
      index,
      count: publications.filter(
        (a) => (a.publicationType || "Otros productos") === category,
      ).length,
    }))
    .filter((item) => item.count > 0);
  const results = useMemo(
    () =>
      publications
        .filter(
          (a) =>
            (!type || (a.publicationType || "Otros productos") === type) &&
            (!query ||
              normalize(a.title + " " + a.caption).includes(
                normalize(query),
              )) &&
            (!since ||
              (a.publicationDate || a.createdAt.slice(0, 10)) >= since) &&
            (!until ||
              (a.publicationDate || a.createdAt.slice(0, 10)) <= until),
        )
        .sort(
          (a, b) =>
            (b.publicationDate || b.createdAt).localeCompare(
              a.publicationDate || a.createdAt,
            ) || b.createdAt.localeCompare(a.createdAt),
        ),
    [publications, type, query, since, until],
  );
  const active = Boolean(type || query || since || until);
  async function patch(change: Record<string, string>) {
    setBusy(true);
    setMessage("");
    try {
      await api("/api/media", {
        method: "PATCH",
        body: JSON.stringify(change),
      });
      await onRefresh();
      if (change.action !== "edit" || change.section !== type) setType("");
      setEditing(null);
      setManaging(false);
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function remove(asset: Asset) {
    if (
      !window.confirm(
        '¿Eliminar la publicación "' +
          asset.title +
          '"? El archivo también se eliminará.',
      )
    )
      return;
    setBusy(true);
    try {
      await api("/api/media", {
        method: "DELETE",
        body: JSON.stringify({ id: asset.id }),
      });
      await onRefresh();
      if (categories.some((c) => c.category === type && c.count === 1))
        setType("");
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="publications-section">
      {(editing || managing) && (
        <Modal
          title={editing ? "Editar publicación" : "Administrar secciones"}
          onClose={() => {
            if (!busy) {
              setEditing(null);
              setManaging(false);
              setMessage("");
            }
          }}
        >
          {message && (
            <p role="alert" className="notice error">
              {message}
            </p>
          )}
          {editing ? (
            <form
              className="catalog-form"
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                void patch({
                  action: "edit",
                  id: editing.id,
                  title: String(data.get("title")),
                  section: String(data.get("section")),
                  ...(automaticTitle && {
                    publicationDate: String(data.get("publicationDate")),
                  }),
                });
              }}
            >
              <label>
                Título de publicación
                <input
                  name="title"
                  maxLength={200}
                  value={automaticTitle ?? editing.title}
                  readOnly={!!automaticTitle}
                  onChange={(e) =>
                    setEditing({ ...editing, title: e.target.value })
                  }
                  required
                />
              </label>
              <label>
                Sección
                <select
                  name="section"
                  value={editing.publicationType || "Otros productos"}
                  onChange={(e) =>
                    setEditing({ ...editing, publicationType: e.target.value })
                  }
                >
                  {sections.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              {automaticTitle && (
                <label>
                  Fecha de publicación
                  <input
                    name="publicationDate"
                    type="date"
                    required
                    value={editing.publicationDate ?? ""}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        publicationDate: e.target.value,
                      })
                    }
                  />
                </label>
              )}
              <button disabled={busy} className="button primary">
                Guardar cambios
              </button>
            </form>
          ) : (
            <div className="catalog-form">
              <p>
                Las secciones se comparten entre componentes. Para eliminar una,
                mueve antes sus publicaciones. Otros productos se reserva para
                documentos sin categoría.
              </p>
              {["", ...sections.filter((s) => s !== "Otros productos")].map(
                (section) => (
                  <form
                    key={section}
                    className="workspace-tools"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void patch({
                        action: section ? "rename" : "create",
                        section,
                        name: String(new FormData(e.currentTarget).get("name")),
                      });
                    }}
                  >
                    <input
                      aria-label={
                        section ? "Nombre de " + section : "Nueva sección"
                      }
                      placeholder="Nueva sección"
                      name="name"
                      maxLength={80}
                      required
                      defaultValue={section}
                    />
                    <button className="button secondary" disabled={busy}>
                      {section ? "Renombrar" : "Crear sección"}
                    </button>
                    {section && (
                      <button
                        type="button"
                        aria-label={"Eliminar sección " + section}
                        className="icon-button"
                        disabled={busy}
                        onClick={() => {
                          if (confirm("¿Eliminar la sección " + section + "?"))
                            void patch({ action: "delete", section });
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </form>
                ),
              )}
            </div>
          )}
        </Modal>
      )}
      <div className="publication-intro">
        <div className="publication-intro-icon">
          <BookOpen size={30} />
        </div>
        <div>
          <div className="overline">CONOCIMIENTO PARA EL TERRITORIO</div>
          <h2>
            {!component
              ? "Documentos de los componentes"
              : component === "Observatorio"
                ? "Boletines y productos del observatorio"
                : "Documentos de " + component}
          </h2>
          <p>
            Consulta los análisis y publicaciones de paz, seguridad y
            convivencia de Nariño.
          </p>
        </div>
        {publications.length > 0 && (
          <div className="publication-total">
            <strong>{number(publications.length)}</strong>
            <span>publicaciones cargadas</span>
          </div>
        )}
      </div>
      <div className="section-heading">
        <div>
          <h2>Explora nuestras publicaciones</h2>
          <p>
            Boletines periódicos, investigaciones, análisis temáticos y otros
            productos institucionales.
          </p>
        </div>
        {admin && (
          <button
            className="button secondary"
            onClick={() => setManaging(true)}
          >
            Administrar secciones
          </button>
        )}
        {canEdit && (
          <button className="button primary" onClick={onUpload}>
            <Plus size={17} />
            Cargar publicación
          </button>
        )}
      </div>
      {categories.length > 0 && (
        <div
          className="publication-categories"
          role="group"
          aria-label="Categorías de publicaciones"
        >
          {categories.map(({ category, index: i, count }) => (
            <button
              key={category}
              className={
                "publication-category category-" +
                i +
                (type === category ? " active" : "")
              }
              onClick={() => setType(type === category ? "" : category)}
              aria-pressed={type === category}
            >
              <FileText size={19} />
              <span>{category}</span>
              <strong>{number(count)}</strong>
            </button>
          ))}
        </div>
      )}
      <div
        className="publication-filters"
        aria-label="Filtros de publicaciones"
      >
        <label className="search-box">
          <span className="sr-only">Buscar publicación</span>
          <Search size={16} />
          <input
            aria-label="Buscar publicación"
            placeholder="Buscar por título o descripción…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label>
          <span className="sr-only">Tipo de publicación</span>
          <select
            aria-label="Filtrar tipo de publicación"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="">Todos los tipos</option>
            {categories.map(({ category: t }) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          Desde
          <input
            type="date"
            aria-label="Publicaciones desde"
            value={since}
            onChange={(e) => setSince(e.target.value)}
          />
        </label>
        <label>
          Hasta
          <input
            type="date"
            aria-label="Publicaciones hasta"
            min={since}
            value={until}
            onChange={(e) => setUntil(e.target.value)}
          />
        </label>
        <button
          className="text-button"
          disabled={!active}
          onClick={() => {
            setType("");
            setQuery("");
            setSince("");
            setUntil("");
          }}
        >
          Restablecer
        </button>
      </div>
      {since && until && since > until ? (
        <div className="notice error" role="alert">
          La fecha inicial debe ser anterior o igual a la fecha final.
        </div>
      ) : (
        results.length > 0 && (
          <p className="publication-results">
            <Filter size={14} />
            {number(results.length)}{" "}
            {results.length === 1
              ? "publicación encontrada"
              : "publicaciones encontradas"}
            <span>Ordenadas por fecha de publicación</span>
          </p>
        )
      )}
      {results.length ? (
        <div className="publication-grid">
          {results.map((asset) => (
            <article className="publication-card" key={asset.id}>
              <div className="publication-card-top">
                <span className="publication-file-icon">
                  <FileText size={26} />
                </span>
                <span className="publication-type">
                  {asset.publicationType || "Otros productos"}
                </span>
                <span className="pdf-badge">PDF</span>
              </div>
              <div className="publication-card-body">
                <p className="publication-date">
                  <CalendarDays size={14} />
                  {dateLabel(asset.publicationDate || asset.createdAt)}
                </p>
                <h3>{asset.title}</h3>
                {canEdit && (
                  <button
                    className="text-button"
                    onClick={() => setEditing(asset)}
                  >
                    Editar título y sección
                  </button>
                )}
                <p className="publication-description">
                  {asset.caption ||
                    "Publicación institucional del Observatorio de Paz, Seguridad y Convivencia."}
                </p>
              </div>
              <footer>
                <button
                  className="button primary"
                  onClick={() => onPreview(asset)}
                  aria-label={"Previsualizar PDF " + asset.title}
                >
                  <Eye size={16} />
                  Previsualizar PDF
                </button>
                <a
                  className="button secondary"
                  href={"/api/media/" + asset.id}
                  download
                >
                  <ArrowDownToLine size={16} />
                  Descargar PDF
                </a>
                {canEdit && (
                  <button
                    className="icon-button publication-delete"
                    disabled={busy}
                    onClick={() => void remove(asset)}
                    aria-label={"Eliminar publicación " + asset.title}
                  >
                    <Trash2 size={17} />
                  </button>
                )}
              </footer>
            </article>
          ))}
        </div>
      ) : (
        <div className="panel">
          <div className="empty-state">
            <div className="empty-icon">
              <BookOpen size={26} />
            </div>
            <h3>
              {active
                ? "No hay publicaciones con estos filtros"
                : "El conocimiento comienza aquí"}
            </h3>
            <p>
              {active
                ? "Prueba otra búsqueda, categoría o rango de fechas."
                : "Los boletines y productos institucionales aparecerán aquí cuando los funcionarios los carguen."}
            </p>
            {canEdit && !active && (
              <button className="button secondary" onClick={onUpload}>
                <Plus size={16} />
                Cargar primera publicación
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
