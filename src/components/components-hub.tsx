"use client";
import { useId, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Utensils,
  Sprout,
  Users,
  CalendarDays,
  FileText,
  Plus,
} from "lucide-react";
import {
  COMPONENTS,
  activityMunicipalities,
  newestActivityFirst,
  assetComponent,
  recordTypeOf,
  type Activity,
  type Asset,
  type Component,
  type RecordType,
} from "@/lib/domain";
import Publications from "./publications";
import { number } from "./api";
import type { ImpactReport } from "@/lib/impact-domain";
import ImpactWorkspace from "./impact-workspace";

import InfluenceMap from "./influence-map";
import dynamic from "next/dynamic";
const CrimeDashboard = dynamic(() => import("./crime-dashboard"), {
  loading: () => <p role="status">Cargando visor…</p>,
});

const icons = [BookOpen, Utensils, Sprout, Users];
const actionTabs = [
  { label: "Actividades", type: "Actividad" },
  { label: "Operativos", type: "Operativo" },
  { label: "Ferias", type: "Feria" },
  { label: "Mesas de trabajo", type: "Mesa de trabajo" },
  { label: "Noticias", type: "Noticia" },
] as const satisfies readonly { label: string; type: RecordType }[];
type Section =
  | (typeof actionTabs)[number]["label"]
  | "Resumen"
  | "Documentos"
  | "Entregas e impactos"
  | "Delitos"
  | "Mapa de calor";
export default function ComponentsHub({
  component,
  onSelect,
  activities,
  assets,
  canEdit,
  isAdmin,
  restrictedObservatoryAllowed,
  initialImpacts,
  impactComponents,
  onImpactReports,
  onXNews,
  onCreate,
  onOpen,
  onUpload,
  onPreview,
  onRefresh,
  onError,
}: {
  component: Component | null;
  onSelect: (component: Component | null) => void;
  activities: Activity[];
  assets: Asset[];
  canEdit: boolean;
  isAdmin: boolean;
  restrictedObservatoryAllowed: boolean;
  initialImpacts: boolean;
  impactComponents: Component[];
  onImpactReports: (reports: ImpactReport[]) => void;
  onXNews: (component: Component) => void;
  onCreate: (type: RecordType, component: Component) => void;
  onOpen: (activity: Activity) => void;
  onUpload: (component?: Component) => void;
  onPreview: (asset: Asset) => void;
  onRefresh: () => Promise<void>;
  onError: (message: string) => void;
}) {
  const [selected, setSection] = useState<Section | "Crear informe">(
    initialImpacts
      ? "Entregas e impactos"
      : component === "Observatorio"
        ? "Documentos"
        : "Resumen",
  );
  const [library, setLibrary] = useState(false);
  const tabId = useId();
  if (!component || (component === "Observatorio" && !restrictedObservatoryAllowed))
    return (
      <section className="components-hub">
        <div className="section-heading">
          <div>
            <h2>Componentes de la estrategia</h2>
            <p>
              Entra a cada componente para explorar sus intervenciones,
              novedades y documentos.
            </p>
          </div>
          <button
            className="button secondary"
            onClick={() => setLibrary(!library)}
          >
            <FileText size={17} />
            {library ? "Ocultar biblioteca" : "Todos los PDF"}
          </button>
        </div>
        <div className="component-grid">
          {COMPONENTS.map((name, index) => {
            if (name === "Observatorio" && !restrictedObservatoryAllowed) return null;
            const Icon = icons[index];
            const rows = activities.filter((a) => a.program === name);
            const pdfs = assets.filter(
              (a) =>
                assetComponent(a, activities) === name &&
                (a.kind === "publicacion" || a.kind === "documento"),
            );
            const counts = [
              {
                label: "operativos",
                count: rows.filter((a) => recordTypeOf(a) === "Operativo")
                  .length,
              },
              {
                label: "actividades",
                count: rows.filter(
                  (a) => !["Operativo", "Noticia"].includes(recordTypeOf(a)),
                ).length,
              },
              {
                label: "noticias",
                count: rows.filter((a) => recordTypeOf(a) === "Noticia").length,
              },
              { label: "PDF", count: pdfs.length },
            ].filter((item) => item.count > 0);
            return (
              <button
                key={name}
                className={"component-card component-" + index}
                onClick={() => onSelect(name)}
                aria-label={"Abrir componente " + name}
              >
                <span className="component-card-icon">
                  <Icon size={27} />
                </span>
                <h3>{name}</h3>
                <p>
                  {name === "Observatorio"
                    ? "Boletines, investigación y mapa de influencia de grupos armados."
                    : name === "Banco de Alimentos"
                      ? "Atención comunitaria y seguridad alimentaria."
                      : name === "Cultivos para la Paz"
                        ? "Desarrollo territorial y construcción de paz."
                        : "Articulación institucional, seguridad y convivencia en el territorio."}
                </p>
                {counts.length > 0 && (
                  <div className="component-card-counts">
                    {counts.map(({ label, count }) => (
                      <span key={label}>
                        <strong>{number(count)}</strong> {label}
                      </span>
                    ))}
                  </div>
                )}
                <span className="component-enter">
                  Explorar componente <ArrowRight size={17} />
                </span>
              </button>
            );
          })}
        </div>
        {library && (
          <Publications
            activities={activities}
            assets={assets}
            canEdit={canEdit}
            onUpload={() => onUpload()}
            onPreview={onPreview}
            onRefresh={onRefresh}
            onError={onError}
          />
        )}
      </section>
    );

  const records = activities
    .filter((a) => a.program === component)
    .sort(newestActivityFirst);
  const documents = assets.filter(
    (asset) => assetComponent(asset, activities) === component,
  );
  const usedTypes = new Set(records.map(recordTypeOf));
  const sections: Section[] = [
    "Resumen",
    ...actionTabs
      .filter(({ type }) => usedTypes.has(type))
      .map(({ label }) => label),
  ];
  const pdfCount = documents.filter(
    (a) => a.kind === "documento" || a.kind === "publicacion",
  ).length;
  const hasReports = impactComponents.includes(component);
  if (pdfCount) sections.push("Documentos");
  if (hasReports) sections.push("Entregas e impactos");
  const influenceMap =
    component === "Observatorio" &&
    restrictedObservatoryAllowed &&
    documents.findLast((asset) => asset.kind === "mapa-influencia");
  if (influenceMap) sections.push("Mapa de calor");
  if (component === "Observatorio" && restrictedObservatoryAllowed)
    sections.push("Delitos");
  const summary = [
    {
      name: "Actividades y ferias",
      count: records.filter((a) =>
        ["Actividad", "Feria"].includes(recordTypeOf(a)),
      ).length,
    },
    {
      name: "Mesas de trabajo",
      count: records.filter((a) => recordTypeOf(a) === "Mesa de trabajo")
        .length,
    },
    {
      name: "Operativos",
      count: records.filter((a) => recordTypeOf(a) === "Operativo").length,
    },
    {
      name: "Noticias",
      count: records.filter((a) => recordTypeOf(a) === "Noticia").length,
    },
    { name: "Documentos PDF", count: pdfCount },
  ].filter((item) => item.count > 0);

  // Editing or deleting the last record can remove the active tab.
  const startingReport = selected === "Crear informe" && !hasReports && canEdit;
  const target =
    selected === "Crear informe" ? "Entregas e impactos" : selected;
  const section = sections.includes(target) ? target : "Resumen";
  const selectedType = actionTabs.find(({ label }) => label === section)?.type;
  const rows = selectedType
    ? records.filter((record) => recordTypeOf(record) === selectedType)
    : records;
  const newType = selectedType ?? "Actividad";
  return (
    <section className="components-hub">
      <button className="text-link" onClick={() => onSelect(null)}>
        <ArrowLeft size={16} />
        Todos los componentes
      </button>
      <div className="component-detail-heading">
        <div>
          <span className="overline">ESTRATEGIA NARIÑO 360</span>
          <h2>{component}</h2>
          <p>
            Resultados, presencia institucional y conocimiento de este
            componente.
          </p>
        </div>
      </div>
      <div
        className="component-tabs"
        role="tablist"
        aria-label={"Secciones de " + component}
      >
        {sections.map((name, index) => (
          <button
            role="tab"
            key={name}
            id={tabId + "-" + index}
            aria-controls={tabId + "-panel"}
            tabIndex={section === name ? 0 : -1}
            aria-selected={section === name}
            onClick={() => setSection(name)}
            onKeyDown={(event) => {
              let next = index;
              if (event.key === "ArrowRight")
                next = (index + 1) % sections.length;
              else if (event.key === "ArrowLeft")
                next = (index + sections.length - 1) % sections.length;
              else if (event.key === "Home") next = 0;
              else if (event.key === "End") next = sections.length - 1;
              else return;
              event.preventDefault();
              setSection(sections[next]);
              event.currentTarget.parentElement
                ?.querySelectorAll<HTMLButtonElement>("button")
                [next].focus();
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={tabId + "-panel"}
        aria-labelledby={tabId + "-" + sections.indexOf(section)}
      >
        {startingReport && (
          <button className="text-link" onClick={() => setSection("Resumen")}>
            <ArrowLeft size={16} />
            Volver al resumen
          </button>
        )}
        {section === "Delitos" &&
        restrictedObservatoryAllowed &&
        component === "Observatorio" ? (
          <CrimeDashboard admin={isAdmin} />
        ) : section === "Mapa de calor" && influenceMap ? (
          <InfluenceMap key={influenceMap.id} asset={influenceMap} />
        ) : section === "Entregas e impactos" || startingReport ? (
          <ImpactWorkspace
            onImpactReports={onImpactReports}
            component={component}
            activities={activities}
            assets={assets}
            canEdit={canEdit}
            isAdmin={isAdmin}
            onPreview={onPreview}
            onOpen={onOpen}
            onRefresh={onRefresh}
          />
        ) : section === "Documentos" ? (
          <Publications
            component={component}
            assets={documents}
            canEdit={canEdit}
            onUpload={() => onUpload(component)}
            onPreview={onPreview}
            onRefresh={onRefresh}
            onError={onError}
          />
        ) : (
          <div>
            {section === "Resumen" && summary.length > 0 && (
              <div className="component-summary">
                {summary.map(({ name, count }) => (
                  <article key={name}>
                    <span>{name}</span>
                    <strong>{number(count)}</strong>
                  </article>
                ))}
              </div>
            )}
            <div className="section-heading">
              <div>
                <h3>{section === "Resumen" ? "Lo más reciente" : section}</h3>
                {rows.length > 0 && (
                  <p>
                    {rows.length}{" "}
                    {rows.length === 1
                      ? "registro disponible"
                      : "registros disponibles"}
                    {section === "Resumen" && rows.length > 6
                      ? " · mostrando los 6 más recientes"
                      : ""}
                  </p>
                )}
              </div>
              {canEdit && (
                <div className="inline-actions">
                  {section === "Resumen" && (!hasReports || !pdfCount) && (
                    <details className="component-more">
                      <summary className="button secondary">
                        Más opciones
                      </summary>
                      <div className="panel">
                        {!pdfCount && (
                          <button
                            className="text-link"
                            onClick={() => {
                              setSection("Documentos");
                              onUpload(component);
                            }}
                          >
                            Cargar publicación
                          </button>
                        )}
                        {!hasReports && (
                          <button
                            className="text-link"
                            onClick={() => setSection("Crear informe")}
                          >
                            Crear o importar informe
                          </button>
                        )}
                      </div>
                    </details>
                  )}
                  {(section === "Resumen" || section === "Noticias") && (
                    <button
                      className="button secondary"
                      onClick={() => onXNews(component)}
                    >
                      Noticia desde X
                    </button>
                  )}
                  <button
                    className="button primary"
                    onClick={() => onCreate(newType, component)}
                  >
                    <Plus size={16} />
                    {section === "Resumen"
                      ? "Nuevo registro"
                      : newType === "Noticia"
                        ? "Publicar noticia"
                        : "Registrar " + newType.toLowerCase()}
                  </button>
                </div>
              )}
            </div>
            {rows.length ? (
              <div className="component-records">
                {(section === "Resumen" ? rows.slice(0, 6) : rows).map((a) => (
                  <article key={a.id} className="component-record">
                    <div className="component-record-meta">
                      <span
                        className={
                          "record-type type-" +
                          recordTypeOf(a).toLowerCase().replaceAll(" ", "-")
                        }
                      >
                        {recordTypeOf(a)}
                      </span>
                      <span>
                        <CalendarDays size={14} />
                        {a.date ?? "Sin fecha"}
                      </span>
                    </div>
                    <h3>{a.title}</h3>
                    <p className="muted">
                      {activityMunicipalities(a).join(", ")}
                    </p>
                    <p className="component-record-excerpt">{a.summary}</p>
                    {a.xUrl && (
                      <a
                        className="text-link"
                        href={a.xUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Ver publicación en X
                      </a>
                    )}
                    <button className="text-link" onClick={() => onOpen(a)}>
                      Ver detalle <ArrowRight size={15} />
                    </button>
                  </article>
                ))}
              </div>
            ) : (
              <div className="panel">
                <div className="empty-state">
                  <h3>
                    Aún no hay{" "}
                    {section === "Resumen"
                      ? "registros"
                      : section.toLowerCase()}{" "}
                    en este componente
                  </h3>
                  <p>
                    Los contenidos aparecerán aquí cuando se registren. Puedes
                    explorar las otras secciones.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
