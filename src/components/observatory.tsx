/* eslint-disable @next/next/no-img-element -- private HD evidence uses authenticated original URLs */
"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity as ActivityIcon,
  ArrowDownToLine,
  ArrowRight,
  Building2,
  GraduationCap,
  Wallet,
  CalendarDays,
  Check,
  ChevronRight,
  CircleHelp,
  ClipboardList,
  FileText,
  Filter,
  Images,
  LayoutDashboard,
  ExternalLink,
  LogOut,
  MapPin,
  Menu,
  Plus,
  Presentation as PresentationIcon,
  Newspaper,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Sprout,
  Trash2,
  Users,
  Utensils,
  X,
  Pencil,
  KeyRound,
  BookOpen,
  Eye,
} from "lucide-react";
import {
  MUNICIPALITIES,
  COMPONENTS,
  RECORD_TYPES,
  COUNCIL,
  territoryLabel,
  recordTypeOf,
  activityMunicipalities,
  assetComponent,
  type Component,
  type RecordType,
  INSTITUTIONAL_TOTALS,
  normalize,
  canEditContent,
  canViewRestrictedObservatory,
  canViewComponent,
  ACCOUNT_ROLES,
  type AccountRole,
  type Activity,
  type Asset,
  type Identity,
} from "@/lib/domain";
import { api, number, csvDownload, SESSION_EXPIRED_EVENT } from "./api";
import { PublicationContext } from "./publication-context";
import Modal from "./modal";
import type { PinRow } from "@/lib/pins";
import PinImport from "./pin-import";
import ActivityForm from "./activity-form";
import MediaUpload from "./media-upload";
import CommunicationPosts from "./communication-posts";
import Presentation from "./presentation";
import XNewsForm from "./x-news-form";
import ComponentsHub from "./components-hub";
import Fonset from "./fonset";
import { overviewMetrics, type ImpactReport } from "@/lib/impact-domain";
import ImpactOverview from "./impact-overview";
import PdfPreview from "./pdf-preview";
import MapPanel from "./municipal-map-panel";
const navigation = [
  { id: "resumen", label: "Vista general", icon: LayoutDashboard },
  { id: "observatorio", label: "Observatorio", icon: BookOpen },
  { id: "fonset", label: "FONSET", icon: Building2 },
  { id: "componentes", label: "Componentes", icon: ActivityIcon },
  { id: "jornadas", label: "Jornadas y actividades", icon: ClipboardList },
  {
    id: "comunicacion",
    label: "Comunicación estratégica",
    icon: PresentationIcon,
  },
  { id: "facebook", label: "Facebook", icon: ExternalLink },
];
const communicationTabs = [
  { id: "evidencias", label: "Mural de evidencias", icon: Images },
  {
    id: "presentacion",
    label: "Presentación estratégica",
    icon: PresentationIcon,
  },
  { id: "publicaciones", label: "Publicaciones", icon: Newspaper },
];
type Tab = (typeof navigation)[number]["id"] | "auditoria";
type ModalState =
  | {
      type: "activity";
      activity?: Activity;
      initialProgram?: Component;
      initialRecordType?: RecordType;
    }
  | { type: "detail"; activity: Activity }
  | { type: "upload"; kind: Asset["kind"]; initialProgram?: Component }
  | { type: "pdf"; asset: Asset }
  | { type: "image"; asset: Asset }
  | { type: "pins"; rows?: PinRow[] }
  | { type: "x-news"; component?: Component }
  | { type: "account" }
  | null;
const programIcons = [BookOpen, Utensils, Sprout, Users];
const formatDate = (date: string | null) =>
  date === null
    ? "Sin fecha"
    : new Intl.DateTimeFormat("es-CO", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(date));
export default function Observatory({
  user,
  initialActivities,
  initialAssets,
  initialSections,
  initialImpactReports,
}: {
  user: Identity;
  initialActivities: Activity[];
  initialAssets: Asset[];
  initialSections: string[];
  initialImpactReports: ImpactReport[];
}) {
  const router = useRouter();
  const [impactReports, setImpactReports] = useState(initialImpactReports);
  const [activities, setActivities] = useState(initialActivities),
    [sections, setSections] = useState(initialSections),
    [assets, setAssets] = useState(initialAssets),
    [tab, setTab] = useState<Tab>("resumen"),
    [menu, setMenu] = useState(false);
  const [program, setProgram] = useState(""),
    [municipality, setMunicipality] = useState(""),
    [search, setSearch] = useState(""),
    [since, setSince] = useState(""),
    [until, setUntil] = useState("");
  const [recordType, setRecordType] = useState("");
  const [component, setComponent] = useState<Component | null>(null);
  const [showImpacts, setShowImpacts] = useState(false);
  const [columns, setColumns] = useState(3),
    [modal, setModal] = useState<ModalState>(null),
    [toast, setToast] = useState(""),
    [error, setError] = useState("");
  const [sessionExpired, setSessionExpired] = useState(false);
  const canEdit = canEditContent(user.role);
  const observatoryAllowed = canViewRestrictedObservatory(user.role);
  const components = useMemo(
    () => COMPONENTS.filter((name) => canViewComponent(user.role, name)),
    [user.role],
  );
  const visibleNavigation = navigation.filter(
    (item) => item.id !== "observatorio" || observatoryAllowed,
  );
  useEffect(() => {
    const update = () => {
      const [route, selected, section] = window.location.hash
        .slice(1)
        .split("/");
      if (
        !observatoryAllowed &&
        (route === "observatorio" ||
          (route === "componentes" && selected === "observatorio"))
      ) {
        window.history.replaceState(null, "", "#resumen");
        setComponent(null);
        setShowImpacts(false);
        setTab("resumen");
        return;
      }
      setShowImpacts(section === "impactos");
      let value = route;
      if (value === "componentes")
        setComponent(
          components.find(
            (name) =>
              normalize(name).replace(/\s+/g, "-") ===
              (selected === "piscc" ? "accion-unificada" : selected),
          ) ?? null,
        );
      if (!value || value === "territorio") value = "resumen";
      if (value === "comunicacion") value = "evidencias";
      if (
        (navigation.some((n) => n.id === value) && value !== "facebook") ||
        communicationTabs.some((t) => t.id === value) ||
        (value === "auditoria" && user.role === "Administrador")
      )
        setTab(value);
    };
    update();
    window.addEventListener("hashchange", update);
    window.addEventListener("popstate", update);
    const expire = () => setSessionExpired(true);
    window.addEventListener(SESSION_EXPIRED_EVENT, expire);
    return () => {
      window.removeEventListener("hashchange", update);
      window.removeEventListener("popstate", update);
      window.removeEventListener(SESSION_EXPIRED_EVENT, expire);
    };
  }, [user.role, components, observatoryAllowed]);
  const filtered = useMemo(
    () =>
      activities.filter(
        (a) =>
          (!program || a.program === program) &&
          (!recordType || recordTypeOf(a) === recordType) &&
          (!municipality || activityMunicipalities(a).includes(municipality)) &&
          (!since || (a.date !== null && a.date >= since)) &&
          (!until || (a.date !== null && a.date <= until)) &&
          (!search ||
            normalize(
              (a.pinNumber ? "PIN " + a.pinNumber + " " : "") +
                a.title +
                " " +
                a.summary +
                " " +
                activityMunicipalities(a).join(" "),
            ).includes(normalize(search))),
      ),
    [activities, program, recordType, municipality, since, until, search],
  );
  const selectedAssets = useMemo(
    () =>
      assets.filter(
        (a) =>
          (!program || assetComponent(a, activities) === program) &&
          (!municipality || a.municipality === municipality) &&
          (!since || a.createdAt.slice(0, 10) >= since) &&
          (!until || a.createdAt.slice(0, 10) <= until) &&
          (!search ||
            normalize(a.title + " " + a.caption).includes(normalize(search))),
      ),
    [assets, activities, program, municipality, since, until, search],
  );
  const territorial = useMemo(
    () => filtered.filter((a) => recordTypeOf(a) !== "Noticia"),
    [filtered],
  );
  const visibleReports = useMemo(
    () => impactReports.filter((r) => !program || r.component === program),
    [impactReports, program],
  );
  const limited = Boolean(since || until || recordType || search);
  const totals = useMemo(
    () => overviewMetrics(territorial, visibleReports, municipality, limited),
    [territorial, visibleReports, municipality, limited],
  );
  const covered = totals.municipalityCount;
  const resultValue = (value: number | null) =>
    value === null && totals.sharedResultCount
      ? "Sin desglose municipal"
      : number(value);
  const sharedNote = totals.sharedResultCount
    ? " · " +
      totals.sharedResultCount +
      " actividades compartidas sin desglose municipal"
    : "";
  const communication = communicationTabs.some((t) => t.id === tab);
  const activeTab = communication ? "comunicacion" : tab;
  const title =
    tab === "auditoria"
      ? "Auditoría de accesos"
      : navigation.find((n) => n.id === activeTab)?.label || "Vista general";
  function navigate(id: Tab) {
    if (id === "componentes") {
      selectComponent(null);
      return;
    }
    if (id === "facebook") {
      const url = process.env.NEXT_PUBLIC_FACEBOOK_URL;
      window.open(
        url && /^https:\/\/(?:www\.)?facebook\.com\//i.test(url)
          ? url
          : "https://www.facebook.com/SubseSeguridadCiudadana",
        "_blank",
        "noopener,noreferrer",
      );
      setMenu(false);
      return;
    }
    setTab(id === "comunicacion" ? "evidencias" : id);
    setMenu(false);
    window.history.pushState(null, "", "#" + id);
  }
  function selectComponent(value: Component | null, impacts = false) {
    setShowImpacts(impacts);
    setComponent(value);
    setTab("componentes");
    setMenu(false);
    window.history.pushState(
      null,
      "",
      "#componentes" +
        (value ? "/" + normalize(value).replace(/\s+/g, "-") : "") +
        (impacts ? "/impactos" : ""),
    );
  }
  async function refresh() {
    const [a, m] = await Promise.all([
      api<{ activities: Activity[] }>("/api/jornadas"),
      api<{ assets: Asset[]; sections: string[] }>("/api/media"),
    ]);
    setActivities(a.activities);
    setAssets(m.assets);
    setSections(m.sections);
  }
  async function saved() {
    await refresh();
    setModal(null);
    setToast("Información guardada correctamente.");
  }
  function reset() {
    setProgram("");
    setRecordType("");
    setMunicipality("");
    setSearch("");
    setSince("");
    setUntil("");
  }
  const filtersActive = Boolean(
    program || recordType || municipality || search || since || until,
  );
  function exportRows() {
    if (!filtered.length) {
      setToast("No hay jornadas para exportar con estos filtros.");
      return;
    }
    csvDownload(
      filtered.map((a) => ({
        ID: a.id,
        PIN: a.pinNumber || "",
        Envio_WhatsApp: a.pinSentAt || "",
        Fecha: a.date ?? "Sin fecha",
        Titulo: a.title,
        Municipio: activityMunicipalities(a).join("; ") || territoryLabel(a),
        Alcance_resultados:
          a.recordType === COUNCIL
            ? ""
            : activityMunicipalities(a).length > 1
              ? "Total de la actividad; sin desglose municipal"
              : "Municipal",
        Componente: a.program,
        Tipo: recordTypeOf(a),
        Fuente_X: a.xUrl ?? "",
        Latitud: a.latitude,
        Longitud: a.longitude,
        Personas: a.people ?? "Sin desagregar",
        Familias: a.families,
        Armas_incautadas: a.weaponsSeized,
        Armas_voluntarias: a.weaponsVoluntary,
        Meta_PISCC: a.pisccGoal,
        Objetivo: a.objective,
        Resumen: a.summary,
        Autor: a.author,
        Creacion: a.createdAt,
        Actualizacion: a.updatedAt,
      })),
      "narino360-jornadas.csv",
    );
  }
  const workspace = (
    <div className="app-shell">
      {menu && (
        <button
          className="sidebar-backdrop"
          onClick={() => setMenu(false)}
          aria-label="Cerrar navegación"
        />
      )}
      <aside className={"sidebar " + (menu ? "open" : "")}>
        <Link className="sidebar-brand" href="/">
          <div className="brand-symbol">
            N<span>360</span>
          </div>
          <div>
            <strong>
              Nariño<span>360</span>
            </strong>
            <small>OBSERVATORIO DEPARTAMENTAL</small>
          </div>
        </Link>
        <div className="sidebar-department">
          <Building2 size={16} />
          <span>
            Subsecretaría de
            <br />
            <strong>Seguridad Ciudadana</strong>
          </span>
        </div>
        <div className="nav-label">ESPACIO DE TRABAJO</div>
        <nav aria-label="Navegación principal">
          {visibleNavigation.map((item) => (
            <button
              key={item.id}
              onClick={() => navigate(item.id)}
              className={activeTab === item.id ? "active" : ""}
              aria-current={activeTab === item.id ? "page" : undefined}
            >
              <item.icon size={18} />
              <span>{item.label}</span>
              {activeTab === item.id && <span className="nav-indicator" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          {user.role === "Administrador" && (
            <button
              className={
                "side-utility " + (tab === "auditoria" ? "active" : "")
              }
              onClick={() => navigate("auditoria")}
            >
              <ShieldCheck size={17} />
              Auditoría de accesos
            </button>
          )}
          <button
            className="side-utility"
            onClick={() => setModal({ type: "account" })}
          >
            <Settings size={17} />
            Mi cuenta y acceso
          </button>
          <div className="sidebar-institution">
            GOBERNACIÓN DE NARIÑO<small>Paz · Seguridad · Convivencia</small>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <button
            className="icon-button mobile-menu"
            aria-label="Abrir navegación"
            onClick={() => setMenu(true)}
          >
            <Menu size={22} />
          </button>
          <div className="breadcrumb">
            Nariño 360 <ChevronRight size={13} />
            <strong>{title}</strong>
          </div>
          <div className="topbar-right">
            <span className="environment-badge">
              <span className="status-dot" />
              {activities.length
                ? "Registros cargados"
                : "Sin datos operativos"}
            </span>
            <button
              className="account-chip"
              onClick={() => setModal({ type: "account" })}
            >
              <span className="avatar">
                {user.name
                  .split(" ")
                  .map((s) => s[0])
                  .slice(0, 2)
                  .join("")}
              </span>
              <span>
                <strong>{user.name}</strong>
                <small>{user.role}</small>
              </span>
            </button>
            <button
              className="icon-button"
              aria-label="Cerrar sesión"
              onClick={async () => {
                try {
                  await api("/api/auth", {
                    method: "POST",
                    body: JSON.stringify({ action: "logout" }),
                  });
                  router.replace("/acceso");
                  router.refresh();
                } catch (e) {
                  setError((e as Error).message);
                }
              }}
            >
              <LogOut size={17} />
            </button>
          </div>
        </header>
        <main className="main-content">
          <div className="page-heading">
            <div>
              <div className="overline">ESTRATEGIA NARIÑO 360</div>
              <h1>
                {tab === "resumen"
                  ? "Observatorio de Paz, Seguridad y Convivencia"
                  : title}
              </h1>
              <p>
                {tab === "resumen"
                  ? "Una mirada integral a la gestión, los resultados y el impacto en nuestro territorio."
                  : communication
                    ? "Memoria visual y contenidos de la Subsecretaría de Seguridad Ciudadana."
                    : "Información territorial para acompañar la gestión institucional."}
              </p>
            </div>
            <div
              className="heading-actions"
              hidden={
                tab === "publicaciones" ||
                tab === "observatorio" ||
                tab === "componentes" ||
                tab === "fonset"
              }
            >
              <button className="button secondary" onClick={exportRows}>
                <ArrowDownToLine size={16} />
                Exportar datos
              </button>
              {canEdit && (
                <button
                  className="button primary"
                  onClick={() =>
                    setModal({
                      type: "activity",
                      initialRecordType:
                        recordType === COUNCIL ? COUNCIL : undefined,
                    })
                  }
                >
                  <Plus size={17} />
                  Nueva jornada
                </button>
              )}
            </div>
          </div>
          {communication && (
            <div
              className="workspace-tools communication-tabs"
              role="group"
              aria-label="Comunicación estratégica"
            >
              {communicationTabs.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  className={"button " + (tab === id ? "primary" : "secondary")}
                  aria-pressed={tab === id}
                  onClick={() => navigate(id)}
                >
                  <Icon size={17} />
                  {label}
                </button>
              ))}
            </div>
          )}
          {sessionExpired && (
            <div className="notice error" role="alert">
              <span>Tu sesión expiró. Vuelve a ingresar para continuar.</span>
              <Link className="button secondary" href="/acceso">
                Volver a ingresar
              </Link>
            </div>
          )}
          {toast && (
            <div className="notice success" role="status">
              <Check size={18} />
              {toast}
              <button
                className="icon-button"
                onClick={() => setToast("")}
                aria-label="Cerrar aviso"
              >
                <X size={16} />
              </button>
            </div>
          )}
          {error && (
            <div className="notice error" role="alert">
              {error}
              <button
                className="icon-button"
                onClick={() => setError("")}
                aria-label="Cerrar error"
              >
                <X size={16} />
              </button>
            </div>
          )}
          {tab !== "publicaciones" &&
            tab !== "presentacion" &&
            tab !== "auditoria" &&
            tab !== "observatorio" &&
            tab !== "componentes" &&
            tab !== "fonset" && (
              <section
                className="filter-bar"
                aria-label="Filtros de información"
              >
                <div className="filter-label">
                  <Filter size={16} />
                  <span>Filtrar por</span>
                </div>
                <label>
                  <span className="sr-only">Componente</span>
                  <select
                    value={program}
                    onChange={(e) => {
                      setProgram(e.target.value);
                      if (e.target.value && recordType === COUNCIL)
                        setRecordType("");
                    }}
                  >
                    <option value="">Todos los componentes</option>
                    {components.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className="sr-only">Municipio</span>
                  <select
                    value={municipality}
                    onChange={(e) => setMunicipality(e.target.value)}
                  >
                    <option value="">Todos los municipios</option>
                    {MUNICIPALITIES.map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className="sr-only">Tipo de registro</span>
                  <select
                    aria-label="Filtrar tipo de registro"
                    value={recordType}
                    onChange={(e) => {
                      setRecordType(e.target.value);
                      if (e.target.value === COUNCIL) setProgram("");
                    }}
                  >
                    <option value="">Todos los registros</option>
                    {RECORD_TYPES.map((type) => (
                      <option key={type}>{type}</option>
                    ))}
                  </select>
                </label>
                <label className="date-filter">
                  <CalendarDays size={15} />
                  <span className="sr-only">Desde</span>
                  <input
                    type="date"
                    title="Desde"
                    value={since}
                    onChange={(e) => setSince(e.target.value)}
                    aria-label="Fecha inicial"
                  />
                </label>
                <span className="date-divider">—</span>
                <label className="date-filter">
                  <span className="sr-only">Hasta</span>
                  <input
                    type="date"
                    title="Hasta"
                    min={since}
                    value={until}
                    onChange={(e) => setUntil(e.target.value)}
                    aria-label="Fecha final"
                  />
                </label>
                <button
                  className="text-button"
                  onClick={reset}
                  disabled={!filtersActive}
                >
                  Restablecer
                </button>
              </section>
            )}
          {tab !== "publicaciones" &&
            tab !== "observatorio" &&
            tab !== "componentes" &&
            tab !== "fonset" &&
            since &&
            until &&
            since > until && (
              <div className="notice error">
                La fecha inicial es posterior a la fecha final. Ajusta el rango
                de consulta.
              </div>
            )}
          {tab === "resumen" && (
            <>
              <section className="strategy-banner">
                <div>
                  <div className="overline light">
                    <span className="status-dot" /> SEGURIDAD QUE SE CONSTRUYE
                    EN COMUNIDAD
                  </div>
                  <h2>
                    Conocer el territorio.
                    <br />
                    <em>Transformar realidades.</em>
                  </h2>
                  <p>
                    Conectamos información, gestión y acción institucional
                    <br className="desktop-break" /> para fortalecer la paz y la
                    convivencia en Nariño.
                  </p>
                  <button
                    className="banner-link"
                    onClick={() => navigate("presentacion")}
                  >
                    Conoce la estrategia <ArrowRight size={17} />
                  </button>
                </div>
                <div className="banner-graphic" aria-hidden="true">
                  <div className="banner-ring ring-a" />
                  <div className="banner-ring ring-b" />
                  <div className="banner-ring ring-c" />
                  <span className="banner-number">
                    360<span>°</span>
                  </span>
                  <span className="banner-territory">NARIÑO · COLOMBIA</span>
                </div>
                <div className="banner-corner">
                  PAZ + SEGURIDAD + CONVIVENCIA
                </div>
              </section>
              {(territorial.length > 0 ||
                covered > 0 ||
                totals.bankPeople > 0) && (
                <>
                  <div className="section-heading compact">
                    <div>
                      <h2>La gestión, en cifras</h2>
                      <p>
                        Resultados de las actividades y los operativos
                        registrados
                      </p>
                    </div>
                  </div>
                  <div className="kpi-grid">
                    <Kpi
                      icon={ActivityIcon}
                      label="Actividades ejecutadas"
                      value={number(
                        territorial.filter(
                          (a) =>
                            recordTypeOf(a) !== "Operativo" &&
                            a.recordType !== COUNCIL,
                        ).length,
                      )}
                      note="Jornadas, ferias y mesas de trabajo"
                      color="green"
                    />
                    <Kpi
                      icon={Shield}
                      label="Operativos ejecutados"
                      value={number(
                        territorial.filter(
                          (a) => recordTypeOf(a) === "Operativo",
                        ).length,
                      )}
                      note="Operativos registrados"
                      color="rose"
                    />
                    <Kpi
                      icon={ShieldCheck}
                      label="Consejos de seguridad"
                      value={number(totals.councilCount)}
                      color="blue"
                    />
                    <Kpi
                      icon={MapPin}
                      label="Municipios con registros"
                      value={number(covered)}
                      suffix="/ 64"
                      color="blue"
                    />
                    <Kpi
                      icon={Users}
                      label="Personas beneficiadas"
                      value={resultValue(totals.people)}
                      note={
                        totals.bankPeople
                          ? "Jornadas y Banco de alimentos"
                          : "Cifras por jornada" + sharedNote
                      }
                      color="amber"
                    />
                    {filtersActive && (
                      <Kpi
                        icon={Building2}
                        label="Familias beneficiadas"
                        value={resultValue(totals.families)}
                        note={"Cifras por jornada" + sharedNote}
                        color="purple"
                      />
                    )}
                    <Kpi
                      icon={ShieldCheck}
                      label="Armas registradas"
                      value={resultValue(totals.weapons)}
                      note={"Incautadas + entregadas" + sharedNote}
                      color="rose"
                    />
                  </div>
                </>
              )}
              {!filtersActive && (
                <section
                  className="reported-kpis"
                  aria-label="Totales institucionales"
                >
                  <Kpi
                    icon={Building2}
                    label="Familias beneficiadas"
                    value={number(INSTITUTIONAL_TOTALS.families)}
                    note="Banco de alimentos"
                    color="purple"
                  />
                  <Kpi
                    icon={GraduationCap}
                    label="Instituciones educativas"
                    value={number(INSTITUTIONAL_TOTALS.schools)}
                    note="Juega, Crece, Aprende Seguro"
                    color="blue"
                  />
                  <Kpi
                    icon={Wallet}
                    label="Inversión en seguridad"
                    value={
                      "$" + number(INSTITUTIONAL_TOTALS.securityInvestment)
                    }
                    note="FONSET"
                    color="green"
                  />
                </section>
              )}
              <ImpactOverview
                reports={visibleReports}
                overlap={totals.overlap}
                limited={Boolean(municipality || limited)}
                onExplore={(name) => selectComponent(name, true)}
              />
              <div className="territory-grid">
                <MapPanel
                  activities={territorial}
                  municipality={municipality}
                  onOpen={(activity) => setModal({ type: "detail", activity })}
                />
                <aside className="panel coverage-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Cobertura territorial</h2>
                      <p>Alcance en el departamento</p>
                    </div>
                  </div>
                  {covered > 0 && (
                    <>
                      <div
                        className="coverage-ring"
                        style={{
                          background:
                            "conic-gradient(var(--green) " +
                            (covered / 64) * 100 +
                            "%, var(--border) 0)",
                        }}
                      >
                        <div>
                          <strong>
                            {((covered / 64) * 100)
                              .toFixed(1)
                              .replace(".", ",")}
                            %
                          </strong>
                          <span>de Nariño</span>
                        </div>
                      </div>
                      <div className="coverage-summary">
                        <span>
                          <i className="legend-dot" />
                          Con registros
                        </span>
                        <strong>{covered}</strong>
                      </div>
                    </>
                  )}
                  {covered < 64 && (
                    <div className="coverage-summary">
                      <span>
                        <i className="legend-dot gray" />
                        Sin registros en la consulta
                      </span>
                      <strong>{64 - covered}</strong>
                    </div>
                  )}
                  {totals.reportOnly.length > 0 && (
                    <p className="coverage-note">
                      {covered - totals.reportOnly.length > 0 && (
                        <>
                          El mapa muestra {covered - totals.reportOnly.length}{" "}
                          municipios con jornadas.{" "}
                        </>
                      )}
                      {totals.reportOnly.length === 1
                        ? "Solo consta en el informe del Banco de Alimentos"
                        : "Solo constan en el informe del Banco de Alimentos"}{" "}
                      · {new Intl.ListFormat("es-CO").format(totals.reportOnly)}
                      .
                    </p>
                  )}
                  <button
                    className="text-link"
                    onClick={() => {
                      document.querySelector(".map-panel")?.scrollIntoView({
                        behavior: "smooth",
                        block: "center",
                      });
                    }}
                  >
                    Explorar municipios en el mapa
                    <ArrowRight size={15} />
                  </button>
                </aside>
              </div>
              <section className="program-grid">
                {components.map((p) => {
                  const i = COMPONENTS.indexOf(p);
                  const Icon = programIcons[i],
                    rows = filtered.filter((a) => a.program === p);
                  const metrics = [
                    {
                      label: "actividades",
                      count: rows.filter(
                        (a) =>
                          !["Operativo", "Noticia"].includes(recordTypeOf(a)),
                      ).length,
                    },
                    {
                      label: "operativos",
                      count: rows.filter((a) => recordTypeOf(a) === "Operativo")
                        .length,
                    },
                    {
                      label: "municipios",
                      count: new Set(
                        rows
                          .filter((a) => recordTypeOf(a) !== "Noticia")
                          .flatMap(activityMunicipalities)
                          .filter((m) => !municipality || m === municipality),
                      ).size,
                    },
                  ].filter((m) => m.count > 0);
                  return (
                    <button
                      className={"program-card pc-" + i}
                      key={p}
                      onClick={() => {
                        selectComponent(p);
                      }}
                    >
                      <span className="program-icon">
                        <Icon size={21} />
                      </span>
                      <h3>{p}</h3>
                      {metrics.length > 0 && (
                        <p>
                          {metrics.map(({ label, count }) => (
                            <span key={label}>
                              {number(count)} {label}
                            </span>
                          ))}
                        </p>
                      )}
                      <ArrowRight size={16} className="program-arrow" />
                    </button>
                  );
                })}
              </section>
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>Últimos registros</h2>
                    <p>Seguimiento a las acciones en el territorio</p>
                  </div>
                  <button
                    className="text-link"
                    onClick={() => navigate("jornadas")}
                  >
                    Ver todas
                    <ArrowRight size={15} />
                  </button>
                </div>
                <ActivityTable
                  rows={filtered.slice(0, 5)}
                  compact
                  canEdit={canEdit}
                  filtersActive={filtersActive}
                  onModal={setModal}
                />
              </section>
              <div className="data-note">
                <CircleHelp size={15} />
                <p>
                  Los totales institucionales se muestran solo en la vista sin
                  filtros. Al filtrar, las cifras de personas y familias se
                  calculan por jornada y pueden incluir participantes
                  recurrentes.
                </p>
              </div>
            </>
          )}
          {tab === "fonset" && <Fonset user={user} />}
          {tab === "jornadas" && (
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>
                    {recordType === COUNCIL
                      ? "Consejos de seguridad"
                      : "Registro de jornadas"}
                  </h2>
                  {filtered.length > 0 && (
                    <p>{number(filtered.length)} registros en la consulta</p>
                  )}
                </div>
                {canEdit && (
                  <button
                    className="button secondary"
                    onClick={() => setModal({ type: "x-news" })}
                  >
                    Noticia desde X
                  </button>
                )}
                {canEdit && (
                  <button
                    className="button secondary"
                    onClick={() => setModal({ type: "pins" })}
                  >
                    Importar PIN de WhatsApp
                  </button>
                )}
                <label className="search-box">
                  <Search size={16} />
                  <input
                    placeholder="Buscar jornada o resultado…"
                    aria-label="Buscar jornada"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </label>
              </div>
              {activities.some((a) => a.recordType === COUNCIL) && (
                <div className="council-switch">
                  <button
                    type="button"
                    className="text-link"
                    aria-pressed={recordType === COUNCIL}
                    onClick={() => {
                      setProgram("");
                      setRecordType(recordType === COUNCIL ? "" : COUNCIL);
                    }}
                  >
                    <ShieldCheck size={16} />
                    {recordType === COUNCIL
                      ? "Ver todos los tipos"
                      : "Consejos de seguridad"}
                  </button>
                </div>
              )}
              <ActivityTable
                rows={filtered}
                canEdit={canEdit}
                filtersActive={filtersActive}
                onModal={setModal}
              />
            </section>
          )}
          {tab === "evidencias" && (
            <>
              <div className="section-heading">
                <div>
                  <h2>El territorio, en imágenes</h2>
                  <p>Memoria visual y soportes de la gestión institucional.</p>
                </div>
                <div className="inline-actions">
                  <label className="columns-picker">
                    Columnas
                    <select
                      value={columns}
                      onChange={(e) => setColumns(Number(e.target.value))}
                    >
                      {[2, 3, 4].map((n) => (
                        <option key={n}>{n}</option>
                      ))}
                    </select>
                  </label>
                  {canEdit && (
                    <button
                      className="button primary"
                      onClick={() =>
                        setModal({ type: "upload", kind: "evidencia" })
                      }
                    >
                      <Plus size={16} />
                      Cargar fotografías
                    </button>
                  )}
                </div>
              </div>
              {selectedAssets.filter((a) => a.kind === "evidencia").length ? (
                <div
                  className="gallery"
                  style={{ "--columns": columns } as React.CSSProperties}
                >
                  {selectedAssets
                    .filter((a) => a.kind === "evidencia")
                    .map((a) => (
                      <article className="evidence-card" key={a.id}>
                        <button
                          className="evidence-image"
                          onClick={() => setModal({ type: "image", asset: a })}
                        >
                          <img
                            src={"/api/media/" + a.id + "?size=thumbnail"}
                            alt={a.title}
                            loading="lazy"
                            decoding="async"
                          />
                          <span>
                            Ver en alta definición
                            <ArrowRight size={15} />
                          </span>
                        </button>
                        <div>
                          <span className="eyebrow">
                            {a.municipality || "REGISTRO TERRITORIAL"}
                          </span>
                          <h3>{a.title}</h3>
                          <p>
                            {a.caption || a.program || "Evidencia de gestión"}
                          </p>
                          <small>{formatDate(a.createdAt)}</small>
                          {canEdit && (
                            <button
                              className="icon-button delete-asset"
                              aria-label={"Eliminar " + a.title}
                              onClick={() => void deleteAsset(a)}
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </article>
                    ))}
                </div>
              ) : (
                <section className="panel">
                  <Empty
                    icon={Images}
                    title="La memoria visual comienza aquí"
                    text={
                      filtersActive
                        ? "No hay fotografías con estos filtros."
                        : "Carga fotografías de las jornadas y conserva sus fuentes y contexto."
                    }
                  />
                </section>
              )}
              <section className="panel documents-panel">
                <div className="panel-heading">
                  <div>
                    <h2>Soportes documentales</h2>
                    <p>Documentos PDF asociados a la gestión</p>
                  </div>
                  {canEdit && (
                    <button
                      className="button secondary"
                      onClick={() =>
                        setModal({ type: "upload", kind: "documento" })
                      }
                    >
                      <Plus size={16} />
                      Cargar PDF
                    </button>
                  )}
                </div>
                {selectedAssets
                  .filter((a) => a.kind === "documento")
                  .map((a) => (
                    <div className="document-row" key={a.id}>
                      <FileText size={22} />
                      <div>
                        <strong>{a.title}</strong>
                        <small>
                          {a.caption}{" "}
                          {a.activityId ? "· Jornada #" + a.activityId : ""}
                        </small>
                      </div>
                      <button
                        className="button primary"
                        onClick={() => setModal({ type: "pdf", asset: a })}
                        aria-label={"Previsualizar PDF " + a.title}
                      >
                        <Eye size={16} />
                        Previsualizar
                      </button>
                      <a
                        href={"/api/media/" + a.id}
                        className="button secondary"
                        download
                      >
                        <ArrowDownToLine size={16} />
                        Descargar
                      </a>
                      {canEdit && (
                        <button
                          className="icon-button"
                          aria-label={"Eliminar " + a.title}
                          onClick={() => void deleteAsset(a)}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                {!selectedAssets.some((a) => a.kind === "documento") && (
                  <p className="empty-inline">
                    No hay soportes documentales en esta consulta.
                  </p>
                )}
              </section>
            </>
          )}
          {tab === "publicaciones" && (
            <CommunicationPosts
              assets={assets}
              canEdit={canEdit}
              onImage={(asset) => setModal({ type: "image", asset })}
              onDelete={deleteAsset}
              onRefresh={refresh}
              onFacebook={() => navigate("facebook")}
            />
          )}
          {tab === "presentacion" && (
            <Presentation
              slides={assets.filter((a) => a.kind === "diapositiva")}
              canEdit={canEdit}
              onUpload={() => setModal({ type: "upload", kind: "diapositiva" })}
              onRefresh={refresh}
              onError={setError}
            />
          )}
          {(tab === "componentes" || tab === "observatorio") && (
            <ComponentsHub
              key={
                tab + (component ?? "home") + (showImpacts ? "-impactos" : "")
              }
              component={tab === "observatorio" ? "Observatorio" : component}
              onSelect={(name) => selectComponent(name)}
              activities={activities}
              assets={assets}
              canEdit={canEdit}
              isAdmin={user.role === "Administrador"}
              restrictedObservatoryAllowed={observatoryAllowed}
              impactComponents={[
                ...new Set(impactReports.map((r) => r.component)),
              ]}
              onImpactReports={setImpactReports}
              onXNews={(component) => setModal({ type: "x-news", component })}
              initialImpacts={tab === "componentes" && showImpacts}
              onCreate={(type, name) =>
                setModal({
                  type: "activity",
                  initialProgram: name,
                  initialRecordType: type,
                })
              }
              onOpen={(activity) => setModal({ type: "detail", activity })}
              onUpload={(name) =>
                setModal({
                  type: "upload",
                  kind: "publicacion",
                  initialProgram: name,
                })
              }
              onPreview={(asset) => setModal({ type: "pdf", asset })}
              onRefresh={refresh}
              onError={setError}
            />
          )}
          {tab === "auditoria" && user.role === "Administrador" && <Audit />}
          <footer className="workspace-footer">
            <span>Observatorio de Paz, Seguridad y Convivencia</span>
            <span>
              Subsecretaría de Seguridad Ciudadana · Gobernación de Nariño
            </span>
          </footer>
        </main>
      </div>
      {modal?.type === "x-news" && (
        <Modal title="Noticia desde X" onClose={() => setModal(null)} wide>
          <XNewsForm component={modal.component} onSaved={saved} />
        </Modal>
      )}
      {modal?.type === "activity" && (
        <Modal
          title={
            modal.activity
              ? "Editar registro"
              : modal.initialRecordType === "Noticia"
                ? "Publicar noticia"
                : "Registrar actividad, operativo o novedad"
          }
          onClose={() => setModal(null)}
          wide
        >
          <ActivityForm
            activities={activities}
            onPins={(rows) => setModal({ type: "pins", rows })}
            activity={modal.activity}
            initialProgram={modal.initialProgram}
            initialRecordType={modal.initialRecordType}
            onSaved={saved}
          />
        </Modal>
      )}
      {modal?.type === "upload" && (
        <Modal
          title={
            modal.kind === "publicacion"
              ? "Cargar publicación en PDF"
              : modal.kind === "diapositiva"
                ? "Cargar diapositivas"
                : modal.kind === "documento"
                  ? "Cargar soportes documentales"
                  : "Cargar evidencias fotográficas"
          }
          onClose={() => setModal(null)}
        >
          <MediaUpload
            kind={modal.kind}
            initialProgram={modal.initialProgram}
            activities={activities}
            onSaved={saved}
            onRefresh={refresh}
          />
        </Modal>
      )}
      {modal?.type === "detail" && (
        <Modal title={modal.activity.title} onClose={() => setModal(null)} wide>
          <ActivityDetail activity={modal.activity} />
          {assets
            .filter((a) => a.activityId === modal.activity.id)
            .map((a) => (
              <button
                key={a.id}
                className="document-row"
                onClick={() =>
                  setModal({
                    type:
                      a.kind === "documento" || a.kind === "publicacion"
                        ? "pdf"
                        : "image",
                    asset: a,
                  })
                }
              >
                <FileText size={18} />
                {a.title}
                <ArrowRight size={16} />
              </button>
            ))}
          {canEdit && (
            <div className="inline-actions">
              <button
                className="button primary"
                onClick={() =>
                  setModal({ type: "activity", activity: modal.activity })
                }
              >
                <Pencil size={16} />
                Editar jornada
              </button>
              {user.role === "Administrador" && (
                <button
                  className="button danger"
                  onClick={async () => {
                    if (
                      !confirm(
                        "¿Eliminar la jornada? Los archivos de soporte se conservarán.",
                      )
                    )
                      return;
                    try {
                      await api("/api/jornadas", {
                        method: "DELETE",
                        body: JSON.stringify({ id: modal.activity.id }),
                      });
                      await saved();
                    } catch (e) {
                      setError((e as Error).message);
                    }
                  }}
                >
                  <Trash2 size={16} />
                  Eliminar
                </button>
              )}
            </div>
          )}
        </Modal>
      )}
      {modal?.type === "pdf" && (
        <Modal title={modal.asset.title} onClose={() => setModal(null)} wide>
          <PdfPreview asset={modal.asset} />
        </Modal>
      )}
      {modal?.type === "image" && (
        <Modal title={modal.asset.title} onClose={() => setModal(null)} wide>
          <img
            className="lightbox-image"
            src={"/api/media/" + modal.asset.id}
            alt={modal.asset.title}
          />
          <p className="muted">{modal.asset.caption}</p>
          <a
            href={"/api/media/" + modal.asset.id}
            download={modal.asset.filename}
            className="button secondary"
          >
            <ArrowDownToLine size={16} />
            Descargar imagen HD
          </a>
        </Modal>
      )}
      {modal?.type === "pins" && (
        <PinImport
          initialRows={modal.rows}
          activities={activities}
          onClose={() => setModal(null)}
          onSaved={saved}
        />
      )}
      {modal?.type === "account" && (
        <Modal title="Mi cuenta y acceso" onClose={() => setModal(null)}>
          <Account user={user} />
        </Modal>
      )}
    </div>
  );
  return (
    <PublicationContext
      value={{ components, sections, admin: user.role === "Administrador" }}
    >
      {workspace}
    </PublicationContext>
  );
  async function deleteAsset(a: Asset) {
    if (
      !confirm(
        a.kind === "comunicacion"
          ? "¿Eliminar la publicación «" + a.title + "» de Nariño 360?"
          : "¿Eliminar este archivo? Esta acción no se puede deshacer.",
      )
    )
      return;
    try {
      await api("/api/media", {
        method: "DELETE",
        body: JSON.stringify({ id: a.id }),
      });
      await refresh();
      setToast(
        a.kind === "comunicacion"
          ? "Publicación eliminada."
          : "Archivo eliminado.",
      );
    } catch (e) {
      setError((e as Error).message);
    }
  }
}
type IconType = typeof Users;
function Kpi({
  icon: Icon,
  label,
  value,
  note,
  color,
  suffix,
}: {
  icon: IconType;
  label: string;
  value: string;
  note?: string;
  color: string;
  suffix?: string;
}) {
  if (value === number(0)) return null;
  return (
    <article className="kpi-card">
      <div className="kpi-top">
        <span className={"kpi-icon " + color}>
          <Icon size={19} />
        </span>
      </div>
      <p>{label}</p>
      <strong
        className={"kpi-value" + (value.startsWith("Sin ") ? " kpi-text" : "")}
      >
        {value}
        <small>{suffix}</small>
      </strong>
      {note && <div className="kpi-note">{note}</div>}
    </article>
  );
}
function Empty({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon: IconType;
  title: string;
  text: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <Icon size={25} />
      </div>
      <h3>{title}</h3>
      <p>{text}</p>
      {action}
    </div>
  );
}
function ActivityDetail({ activity: a }: { activity: Activity }) {
  if (a.recordType === COUNCIL)
    return (
      <div className="activity-detail">
        <div className="detail-meta">
          <span>
            <CalendarDays size={15} />
            {formatDate(a.date)}
          </span>
          <span>
            <MapPin size={15} />
            {territoryLabel(a)}
          </span>
        </div>
      </div>
    );
  return (
    <div className="activity-detail">
      <span className="program-tag">
        {a.program} · {recordTypeOf(a)}
        {a.pinNumber && " · PIN " + a.pinNumber}
      </span>
      <div className="detail-meta">
        {a.pinSentAt && (
          <span>Envío por WhatsApp · {a.pinSentAt.replace("T", " ")}</span>
        )}
        <span>
          <MapPin size={15} />
          {activityMunicipalities(a).join(", ")}
        </span>
        <span>
          <CalendarDays size={15} />
          {formatDate(a.date)}
        </span>
        <span>
          {a.latitude === null || a.longitude === null
            ? "Sin coordenadas registradas"
            : "Referencia municipal guardada: " +
              a.latitude +
              ", " +
              a.longitude}
        </span>
      </div>
      {a.xUrl && (
        <a
          className="text-link"
          target="_blank"
          rel="noopener noreferrer"
          href={a.xUrl}
        >
          Ver publicación original en X
        </a>
      )}
      <h3>Objetivo</h3>
      <p>{a.objective}</p>
      <h3>Resumen y resultados</h3>
      <p>{a.summary}</p>
      {a.pisccGoal && (
        <>
          <h3>Meta PISCC</h3>
          <p>{a.pisccGoal}</p>
        </>
      )}
      {activityMunicipalities(a).length > 1 && (
        <p className="notice activity-result-scope">
          Los resultados siguientes corresponden al total de esta actividad. No
          están distribuidos entre sus {activityMunicipalities(a).length}{" "}
          municipios.
        </p>
      )}
      <div className="detail-stats">
        {[
          ["Personas", a.people],
          ["Familias", a.families],
          ["Armas incautadas", a.weaponsSeized],
          ["Armas entregadas", a.weaponsVoluntary],
        ]
          .filter(([, value]) => value !== 0)
          .map(([label, value]) => (
            <div key={label}>
              <strong>{number(value === null ? null : Number(value))}</strong>
              <span>{label}</span>
            </div>
          ))}
      </div>
      <p className="form-help">
        Registrado por {a.author}. Última actualización: {a.updatedAt} UTC.
      </p>
    </div>
  );
}
function Account({ user }: { user: Identity }) {
  const [error, setError] = useState(""),
    [success, setSuccess] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <div className="form-stack">
      <div className="account-summary">
        <span className="avatar">{user.name[0]}</span>
        <div>
          <strong>{user.name}</strong>
          <p>
            {user.role}
            {user.username ? " · " + user.username : ""}
          </p>
        </div>
      </div>
      {(user.role === "Consulta" ||
        user.role === "Lector de Observatorio" ||
        user.role === "Observatorio") && (
        <div className="notice">
          Tu cuenta es de solo lectura. Puedes consultar el tablero, el mapa,
          las jornadas, las evidencias, la presentación y las publicaciones,
          descargar archivos y cambiar tu contraseña.
        </div>
      )}
      {user.role === "Invitado" ? (
        <div className="notice">
          Tu acceso permite consultar la información general de Nariño 360. Solicita una cuenta
          institucional al administrador para registrar o editar información.
        </div>
      ) : (
        <form
          className="form-stack"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget,
              data = Object.fromEntries(new FormData(form));
            setError("");
            setSuccess("");
            if (data.next !== data.confirm) {
              setError("Las contraseñas nuevas no coinciden.");
              return;
            }
            setBusy(true);
            try {
              await api("/api/auth", {
                method: "POST",
                body: JSON.stringify({ action: "password", ...data }),
              });
              setSuccess(
                "Contraseña actualizada. Las demás sesiones se cerraron.",
              );
              form.reset();
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <h3>Cambiar mi contraseña</h3>
          <label>
            Contraseña actual
            <input
              name="current"
              type="password"
              autoComplete="current-password"
              required
              maxLength={128}
            />
          </label>
          <label>
            Nueva contraseña
            <input
              name="next"
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={128}
            />
          </label>
          <label>
            Confirmar nueva contraseña
            <input
              name="confirm"
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={128}
            />
          </label>
          <p className="form-help">
            Usa al menos 12 caracteres. El cambio cierra tus otras sesiones.
          </p>
          <button className="button primary" disabled={busy}>
            <KeyRound size={16} />
            {busy ? "Actualizando…" : "Actualizar contraseña"}
          </button>
        </form>
      )}
      {error && (
        <div className="notice error" role="alert">
          {error}
        </div>
      )}
      {success && (
        <div className="notice success" role="status">
          {success}
        </div>
      )}
      {user.role === "Administrador" && <UserManagement />}
    </div>
  );
}
type ManagedAccount = {
  id: number;
  username: string;
  name: string;
  role: AccountRole;
  active: number;
};
function UserManagement() {
  const router = useRouter();
  const [users, setUsers] = useState<ManagedAccount[]>([]),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [success, setSuccess] = useState(""),
    [expanded, setExpanded] = useState(false),
    [loading, setLoading] = useState(false),
    [editing, setEditing] = useState<ManagedAccount | null>(null);
  useEffect(() => {
    if (!expanded) return;
    const controller = new AbortController();
    api<{ users: typeof users }>("/api/usuarios", { signal: controller.signal })
      .then((r) => {
        if (!controller.signal.aborted) setUsers(r.users);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [expanded]);
  return (
    <details
      className="import-panel"
      onToggle={(event) => {
        const open = event.currentTarget.open;
        setExpanded(open);
        if (open) {
          setLoading(true);
          setError("");
        }
      }}
    >
      <summary>
        <Users size={16} />
        Gestionar cuentas institucionales
      </summary>
      <div className="form-stack">
        <div className="user-list">
          {loading && <p role="status">Cargando cuentas…</p>}
          {users.map((u) => (
            <div key={u.id}>
              <strong>{u.name}</strong>
              <small>
                {u.username} · {u.role}
              </small>
              <span
                className={
                  "account-state " + (u.active ? "active" : "inactive")
                }
              >
                {u.active ? "Activa" : "Inactiva"}
              </span>
              <button
                type="button"
                className="button secondary"
                disabled={busy || loading}
                aria-label={"Editar acceso de " + u.username}
                onClick={() => {
                  setEditing(u);
                  setError("");
                  setSuccess("");
                }}
              >
                <Pencil size={14} /> Editar acceso
              </button>
            </div>
          ))}
        </div>
        {editing && (
          <form
            className="form-stack account-edit"
            aria-label={"Editar acceso de " + editing.username}
            onSubmit={async (event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              setBusy(true);
              setError("");
              setSuccess("");
              try {
                const result = await api<{
                  accessChanged: boolean;
                  relogin: boolean;
                }>("/api/usuarios", {
                  method: "PUT",
                  body: JSON.stringify({
                    id: editing.id,
                    name: form.get("name"),
                    role: form.get("role"),
                    active: form.get("active") === "on",
                  }),
                });
                if (result.relogin) {
                  router.replace("/acceso");
                  router.refresh();
                  return;
                }
                const refreshed = await api<{ users: ManagedAccount[] }>(
                  "/api/usuarios",
                );
                setUsers(refreshed.users);
                setEditing(null);
                setSuccess(
                  "Cuenta actualizada." +
                    (result.accessChanged
                      ? " Sus sesiones se cerraron; deberá ingresar nuevamente si está activa."
                      : ""),
                );
              } catch (error) {
                setError((error as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <h3>Editar acceso</h3>
            <p className="form-help">Usuario: {editing.username}</p>
            <fieldset
              className="form-stack"
              disabled={busy || loading}
              style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}
              key={editing.id}
            >
              <label>
                Nombre completo
                <input
                  name="name"
                  defaultValue={editing.name}
                  required
                  maxLength={120}
                />
              </label>
              <label>
                Rol
                <select
                  name="role"
                  aria-label="Rol de acceso"
                  defaultValue={editing.role}
                >
                  {ACCOUNT_ROLES.map((role) => (
                    <option key={role} value={role}>
                      {role === "Consulta" ? "Consulta (solo lectura)" : role}
                    </option>
                  ))}
                </select>
              </label>
              <label className="account-active">
                <input
                  type="checkbox"
                  name="active"
                  defaultChecked={Boolean(editing.active)}
                />
                Cuenta activa
              </label>
              <p className="form-help">
                Al cambiar el rol o el estado se cerrarán todas las sesiones de
                esta cuenta. Una cuenta inactiva no puede ingresar. Si cambias
                tu propio acceso, tendrás que iniciar sesión nuevamente.
              </p>
              <div className="inline-actions">
                <button className="button primary" disabled={busy || loading}>
                  {busy ? "Guardando…" : "Guardar cambios"}
                </button>
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => {
                    setEditing(null);
                    setError("");
                  }}
                >
                  Cancelar edición
                </button>
              </div>
            </fieldset>
          </form>
        )}
        <form
          className="form-stack"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            setBusy(true);
            setError("");
            setSuccess("");
            try {
              await api("/api/usuarios", {
                method: "POST",
                body: JSON.stringify(Object.fromEntries(new FormData(form))),
              });
              const r = await api<{ users: typeof users }>("/api/usuarios");
              setUsers(r.users);
              form.reset();
              setSuccess("Cuenta creada.");
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <h3>Crear funcionario</h3>
          <label>
            Nombre completo
            <input name="name" required maxLength={120} />
          </label>
          <label>
            Usuario
            <input
              name="username"
              required
              pattern={"[a-z0-9._\\-]{3,60}"}
              autoComplete="off"
            />
          </label>
          <label>
            Rol
            <select name="role" aria-label="Rol" defaultValue="Editor">
              {ACCOUNT_ROLES.map((role) => (
                <option key={role} value={role}>
                  {role === "Consulta" ? "Consulta (solo lectura)" : role}
                </option>
              ))}
            </select>
          </label>
          <p className="form-help">
            Consulta permite leer la información general. Editor permite
            gestionar jornadas y archivos. Solo Lector de Observatorio y Administrador pueden consultar el componente Observatorio.
            Administración gestiona las cuentas y actualiza la matriz.
          </p>
          <label>
            Contraseña inicial
            <input
              name="password"
              type="password"
              required
              minLength={12}
              maxLength={128}
              autoComplete="new-password"
            />
          </label>
          <button className="button primary" disabled={busy || loading}>
            <Plus size={16} />
            Crear cuenta
          </button>
        </form>
        {error && (
          <div role="alert" className="notice error">
            {error}
          </div>
        )}
        {success && (
          <div role="status" className="notice success">
            {success}
          </div>
        )}
      </div>
    </details>
  );
}
function Audit() {
  const [data, setData] = useState<{
      events: {
        id: number;
        actor: string;
        role: string;
        event: string;
        detail: string;
        created_at: string;
      }[];
      guests: {
        id: number;
        nombre: string;
        apellido: string;
        entidad: string;
        cargo: string;
        created_at: string;
      }[];
    } | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    api<NonNullable<typeof data>>("/api/auditoria")
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);
  return (
    <div className="form-stack">
      {error && <div className="notice error">{error}</div>}
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Trazabilidad de usuarios y operaciones</h2>
            <p>Últimos 500 eventos · fechas en UTC</p>
          </div>
          <button
            className="button secondary"
            disabled={!data?.events.length}
            onClick={() => csvDownload(data!.events, "narino360-auditoria.csv")}
          >
            <ArrowDownToLine size={16} />
            Exportar
          </button>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Fecha UTC</th>
                <th>Actor</th>
                <th>Rol</th>
                <th>Evento</th>
                <th>Detalle</th>
              </tr>
            </thead>
            <tbody>
              {data?.events.map((e) => (
                <tr key={e.id}>
                  <td>{e.created_at}</td>
                  <td>{e.actor}</td>
                  <td>{e.role}</td>
                  <td>{e.event}</td>
                  <td>{e.detail || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!data && (
            <p className="empty-inline">
              {error
                ? "No se pudo cargar la auditoría."
                : "Cargando auditoría…"}
            </p>
          )}
        </div>
      </section>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Registro de procedencia de invitados</h2>
            <p>Información de acceso · últimos 500 registros</p>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Entidad</th>
                <th>Cargo</th>
                <th>Fecha UTC</th>
              </tr>
            </thead>
            <tbody>
              {data?.guests.map((g) => (
                <tr key={g.id}>
                  <td>
                    {g.nombre} {g.apellido}
                  </td>
                  <td>{g.entidad}</td>
                  <td>{g.cargo}</td>
                  <td>{g.created_at}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function ActivityTable({
  rows,
  compact = false,
  canEdit,
  filtersActive,
  onModal,
}: {
  rows: Activity[];
  compact?: boolean;
  canEdit: boolean;
  filtersActive: boolean;
  onModal: (v: ModalState) => void;
}) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Registro</th>
            <th>Municipio</th>
            <th>Componente</th>
            <th>Personas</th>
            {!compact && <th>Fecha</th>}
            <th>
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((a) => (
            <tr key={a.id}>
              <td>
                <button
                  className="table-title"
                  onClick={() => onModal({ type: "detail", activity: a })}
                >
                  {a.title}
                </button>
                <span
                  className={
                    "record-type type-" +
                    recordTypeOf(a).toLowerCase().replaceAll(" ", "-")
                  }
                >
                  {recordTypeOf(a)}
                  {a.pinNumber && " · PIN " + a.pinNumber}
                </span>
                <small>
                  {compact ? (
                    formatDate(a.date)
                  ) : a.xUrl ? (
                    <a href={a.xUrl} target="_blank" rel="noopener noreferrer">
                      Ver fuente en X
                    </a>
                  ) : a.recordType === COUNCIL ? null : (
                    a.pisccGoal || "Sin meta PISCC asociada"
                  )}
                </small>
              </td>
              <td>{territoryLabel(a)}</td>
              <td>
                {a.program ? (
                  <span
                    className={
                      "program-tag program-" + COMPONENTS.indexOf(a.program)
                    }
                  >
                    {a.program}
                  </span>
                ) : (
                  "—"
                )}
              </td>
              <td>
                {a.people === 0 ||
                a.recordType === COUNCIL ||
                recordTypeOf(a) === "Noticia"
                  ? "—"
                  : number(a.people)}
                {a.recordType !== COUNCIL &&
                  activityMunicipalities(a).length > 1 && (
                    <small className="form-help">
                      Total compartido · sin desglose municipal
                    </small>
                  )}
              </td>
              {!compact && <td>{formatDate(a.date)}</td>}
              <td>
                {canEdit ? (
                  <button
                    className="icon-button"
                    aria-label={"Editar " + a.title}
                    onClick={() => onModal({ type: "activity", activity: a })}
                  >
                    <Pencil size={15} />
                  </button>
                ) : (
                  <button
                    className="icon-button"
                    aria-label={"Ver " + a.title}
                    onClick={() => onModal({ type: "detail", activity: a })}
                  >
                    <ChevronRight size={17} />
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <Empty
          icon={ClipboardList}
          title="Aún no hay jornadas en esta vista"
          text={
            filtersActive
              ? "Prueba con otros filtros o restablece la consulta."
              : "Los registros aparecerán aquí al incorporar las primeras jornadas."
          }
          action={
            canEdit ? (
              <button
                className="button secondary"
                onClick={() => onModal({ type: "activity" })}
              >
                <Plus size={16} />
                Registrar primera jornada
              </button>
            ) : undefined
          }
        />
      )}
    </div>
  );
}
