"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  LockKeyhole,
  Upload,
  SlidersHorizontal,
  RotateCcw,
} from "lucide-react";
import { api, number } from "./api";
import Modal from "./modal";
import { MUNICIPALITIES } from "@/lib/domain";
import { cartography } from "@/lib/municipal-map";
import {
  dimensions,
  keys,
  summarize,
  yearCoverage,
  importAction,
  type CrimeCell,
  type CrimeStats,
  type Dimension,
  type Filters,
} from "@/lib/crimes";
import "./crime-dashboard.css";

const labels: Record<Dimension, string> = {
  crime: "Tipo de delito",
  town: "Municipio",
  age: "Grupo de edad",
  sex: "Sexo de la víctima",
  zone: "Zona",
};
const dateLabel = (d: string) => d.split("-").reverse().join("/");
const pct = (n: number, all: number) =>
  n * 1000 < all
    ? "< 0,1 %"
    : ((100 * n) / all).toLocaleString("es-CO", { maximumFractionDigits: 1 }) +
      " %";
type PickFilter = (key: Dimension, value: string) => void;
type Dataset = { stats: CrimeStats; query: string };

type Parsed = { rows: number; cells: CrimeCell[] };
function MatrixImport({
  current,
  close,
  saved,
}: {
  current: CrimeStats;
  close: () => void;
  saved: (stats: CrimeStats) => void;
}) {
  const [pending, setPending] = useState<Parsed>();
  const [locked, setLocked] = useState<File>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const worker = useRef<Worker | null>(null);
  useEffect(() => () => worker.current?.terminate(), []);
  const preview = useMemo(() => {
    if (!pending) return;
    const years = yearCoverage(pending.cells);
    const actions = Object.keys(years).map((year) => ({
      year,
      action: importAction(current.years, years, year),
      ...years[year],
    }));
    const kept = new Set(
      actions.filter((x) => x.action === "Conservar").map((x) => x.year),
    );
    const cells = pending.cells.filter((row) => !kept.has(row[0].slice(0, 4)));
    const stats = summarize(cells);
    const existing = Object.entries(current.years).reduce(
      (sum, [year, info]) => sum + (stats.years[year] ? 0 : info.total),
      0,
    );
    return {
      actions,
      cells,
      stats,
      final: existing + stats.total,
      replaces: actions.some((x) => x.action === "Reemplazar"),
    };
  }, [pending, current]);
  function read(file?: File, password?: string) {
    setPending(undefined);
    setLocked(undefined);
    setError("");
    if (!file) return;
    if (!/\.xlsx$/i.test(file.name) || file.size > 32 * 1024 * 1024) {
      setError("Selecciona un archivo XLSX de hasta 32 MB.");
      return;
    }
    setBusy(true);
    const finish = () => {
      worker.current?.terminate();
      worker.current = null;
      setBusy(false);
    };
    try {
      const task = new Worker(
        new URL("./crime-import.worker.ts", import.meta.url),
      );
      worker.current = task;
      task.onerror = () => {
        finish();
        setError(
          "No se pudo procesar el archivo. Inténtalo de nuevo desde un computador.",
        );
      };
      task.onmessage = ({
        data,
      }: {
        data: { locked?: boolean; result?: Parsed; error?: string };
      }) => {
        finish();
        if (data.locked || (data.error && password)) setLocked(file);
        if (data.error) setError(data.error);
        setPending(data.result);
      };
      task.postMessage({ file, password });
    } catch {
      finish();
      setError("No se pudo iniciar la lectura del archivo en este navegador.");
    }
  }
  async function submit() {
    if (!preview?.cells.length || busy) return;
    setBusy(true);
    setError("");
    try {
      saved(
        await api<CrimeStats>("/api/delitos", {
          method: "PUT",
          body: JSON.stringify({
            revision: current.revision,
            cells: preview.cells,
          }),
        }),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title="Actualizar matriz de delitos"
      onClose={() => {
        if (!busy || worker.current) close();
      }}
    >
      <div className="form-stack">
        <label>
          Matriz del Observatorio (.xlsx)
          <input
            type="file"
            disabled={busy}
            accept=".xlsx"
            onChange={(e) => read(e.target.files?.[0])}
          />
        </label>
        <p>
          Hasta 32 MB. El archivo y la contraseña se procesan en este
          dispositivo. Solo se envían las cifras agrupadas al confirmar.
        </p>
        {locked && (
          <form
            className="form-stack"
            autoComplete="off"
            onSubmit={(e) => {
              e.preventDefault();
              const field = e.currentTarget.elements.namedItem(
                "clave",
              ) as HTMLInputElement;
              read(locked, field.value);
              field.value = "";
            }}
          >
            <label>
              Contraseña del Excel
              <input required name="clave" type="password" autoComplete="off" />
            </label>
            <button className="button secondary" type="submit">
              Abrir y revisar
            </button>
          </form>
        )}
        {busy && (
          <p role="status">
            {preview ? "Guardando cifras…" : "Procesando matriz…"}
          </p>
        )}
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        {pending && preview && (
          <>
            <strong>
              {number(pending.rows)} filas ·{" "}
              {number(preview.actions.reduce((a, b) => a + b.total, 0))} casos
              en el archivo
            </strong>
            <p>
              Cada año se actualiza hasta su fecha de corte. Los años ausentes o
              con menor cobertura conservan las cifras publicadas.
            </p>
            <ul className="crime-years">
              {preview.actions.map(({ year, action, max, total }) => (
                <li key={year}>
                  <b>{year}</b>
                  <span>
                    {number(total)} casos · {dateLabel(max)}
                    {current.years[year] && (
                      <small>
                        Publicado · {number(current.years[year].total)} casos al{" "}
                        {dateLabel(current.years[year].max)}
                      </small>
                    )}
                  </span>
                  <b>{action}</b>
                </li>
              ))}
            </ul>
            {preview.cells.length ? (
              <>
                <details>
                  <summary>
                    Revisar los {number(preview.stats.total)} casos que se
                    importarán
                  </summary>
                  <dl className="crime-review">
                    {dimensions.crime.map((name, i) => (
                      <div key={name}>
                        <dt>{name}</dt>
                        <dd>{number(preview.stats.groups.crime[i])}</dd>
                      </div>
                    ))}
                  </dl>
                  <p>
                    Sin municipio identificado en Nariño ·{" "}
                    {number(preview.stats.groups.town.at(-1)!)}
                    <br />
                    Edad sin confirmar ·{" "}
                    {number(preview.stats.groups.age.at(-1)!)}
                  </p>
                </details>
                <strong>
                  Total después de importar · {number(preview.final)} casos
                </strong>
                <button
                  disabled={busy}
                  className="button primary"
                  onClick={submit}
                >
                  {preview.replaces
                    ? "Confirmar reemplazo"
                    : "Confirmar importación"}
                </button>
              </>
            ) : (
              <p>
                La plataforma ya tiene un corte más completo. No hay años para
                importar.
              </p>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}

// Compact SVG of the same DANE polygons as the general map, with no remote tiles.
const shapes = cartography.features.map(({ properties, geometry }) => {
  const polygons = (
    geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates
  ) as number[][][][];
  const path = polygons
    .flatMap((poly) =>
      poly.map(
        (ring) =>
          "M" +
          ring
            .map(
              ([x, y]) =>
                ((x + 79.02) * 100).toFixed(2) +
                "," +
                ((2.69 - y) * 100).toFixed(2),
            )
            .join("L") +
          "Z",
      ),
    )
    .join("");
  return {
    name: properties.name,
    index: dimensions.town.indexOf(properties.name),
    path,
  };
});
const palette = [
  "#e4ebf1",
  "#bbdef4",
  "#70b4e1",
  "#3086bd",
  "#0e5c92",
  "#09345e",
];
const bands = [0, 1, 10, 50, 100, 500];
function TownMap({
  values,
  choose,
  selected,
}: {
  values: number[];
  choose: PickFilter;
  selected?: string;
}) {
  const [focus, setFocus] = useState("");
  const active = focus || selected;
  return (
    <section className="crime-panel crime-map">
      <h3>Casos en Nariño</h3>
      <svg
        viewBox="0 0 221 235"
        aria-label="Casos por municipio de Nariño"
        role="group"
        onMouseLeave={() => setFocus("")}
      >
        {shapes.map(({ name, index, path }) => {
          const count = values[index],
            label = name + " · " + number(count);
          return (
            <path
              key={name}
              d={path}
              fillRule="evenodd"
              fill={palette[bands.findLastIndex((b) => count >= b)]}
              stroke={active === name ? "#e07810" : "white"}
              strokeWidth={active === name ? 1.5 : 0.45}
              role="button"
              aria-label={label}
              aria-pressed={selected === name}
              tabIndex={0}
              onMouseEnter={() => setFocus(name)}
              onFocus={() => setFocus(name)}
              onBlur={() => setFocus("")}
              onClick={() => choose("town", name)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  choose("town", name);
                }
              }}
            >
              <title>{label}</title>
            </path>
          );
        })}
      </svg>
      <div className="crime-map-label">
        {active
          ? active + " · " + number(values[dimensions.town.indexOf(active)])
          : "Selecciona un municipio"}
      </div>
      <div className="crime-legend">
        {["0", "1–9", "10–49", "50–99", "100–499", "500+"].map((label, i) => (
          <span key={label}>
            <i style={{ background: palette[i] }} />
            {label}
          </span>
        ))}
      </div>
      {!!values.at(-1) && (
        <small>
          {number(values.at(-1)!)} sin municipio identificado en Nariño
        </small>
      )}
    </section>
  );
}
function Bars({
  title,
  group,
  values,
  choose,
}: {
  title: string;
  group: Dimension;
  values: number[];
  choose: PickFilter;
}) {
  const items = values
    .map((value, i) => ({ value, name: dimensions[group][i] }))
    .filter((t) => t.value);
  if (group !== "age") items.sort((a, b) => b.value - a.value);
  const high = Math.max(1, ...values);
  return (
    <section className={"crime-panel crime-bars crime-" + group}>
      <h3>{title}</h3>
      <div>
        {items.map(({ name, value }) => (
          <button
            key={name}
            title={name + " · " + number(value)}
            onClick={() => choose(group, name)}
          >
            <span>{name}</span>
            <i>
              <b style={{ width: (value / high) * 100 + "%" }} />
            </i>
            <strong>{number(value)}</strong>
          </button>
        ))}
      </div>
    </section>
  );
}
function Shares({
  group,
  values,
  total,
  choose,
}: {
  group: "sex" | "zone";
  values: number[];
  total: number;
  choose: PickFilter;
}) {
  const colors =
    group === "sex"
      ? ["#795295", "#096498", "#a0afbc"]
      : ["#116f86", "#59a78f", "#a0afbc"];
  return (
    <div className="crime-share">
      <h3>{labels[group]}</h3>
      <div className="crime-strip" aria-hidden="true">
        {values.map((n, i) => (
          <span
            key={i}
            style={{ width: (n / total) * 100 + "%", background: colors[i] }}
          />
        ))}
      </div>
      {values.map(
        (value, i) =>
          value > 0 && (
            <button key={i} onClick={() => choose(group, dimensions[group][i])}>
              <i style={{ backgroundColor: colors[i] }} />
              {dimensions[group][i]}
              <strong>{number(value)}</strong>
              <span>{pct(value, total)}</span>
            </button>
          ),
      )}
    </div>
  );
}
function Trend({ stats, filters }: { stats: CrimeStats; filters: Filters }) {
  const since =
    filters.from && filters.from > stats.min ? filters.from : stats.min;
  const until = filters.to && filters.to < stats.max ? filters.to : stats.max;
  const start = since.slice(0, 7),
    end = until.slice(0, 7);
  const partial =
    since.slice(-2) !== "01" ||
    new Date(Date.parse(until) + 86400000).getUTCDate() !== 1;
  const annual = start.slice(0, 4) !== end.slice(0, 4);
  const entries: { period: string; value: number }[] = [];
  if (annual) {
    for (const period of Object.keys(stats.years)) {
      if (period < start.slice(0, 4) || period > end.slice(0, 4)) continue;
      const value = Object.entries(stats.months).reduce(
        (sum, [month, n]) => sum + (month.startsWith(period) ? n : 0),
        0,
      );
      entries.push({ period, value });
    }
  } else {
    const d = new Date(start + "-01T00:00:00Z");
    for (let month = start; month <= end; month = d.toISOString().slice(0, 7)) {
      entries.push({ period: month, value: stats.months[month] || 0 });
      d.setUTCMonth(d.getUTCMonth() + 1);
    }
  }
  const max = Math.max(1, ...entries.map((t) => t.value));
  const width = Math.max(480, entries.length * 48);
  const points = entries.map(({ period, value }, i) => ({
    value,
    period,
    x: (width * (i + 0.5)) / entries.length,
    y: 150 - (120 * value) / max,
  }));
  const year = annual ? "" : start.slice(0, 4);
  return (
    <section className="crime-panel crime-trend">
      <h3>{annual ? "Evolución anual" : "Evolución mensual " + year}</h3>
      <div>
        <svg
          viewBox={"0 0 " + width + " 186"}
          style={{ minWidth: Math.max(360, entries.length * 41) }}
          role="img"
          aria-label={entries
            .map(({ period, value }) => period + " · " + number(value))
            .join(", ")}
        >
          {[30, 70, 110, 150].map((y) => (
            <line
              key={y}
              x1={0}
              y1={y}
              x2={width}
              y2={y}
              stroke="#dfe8ef"
              strokeDasharray="3 4"
            />
          ))}
          <polyline
            points={points.map((p) => p.x + "," + p.y).join(" ")}
            stroke="#0a639a"
            strokeWidth="2.6"
            fill="none"
          />
          {points.map(({ x, y, period, value }) => (
            <g key={period} textAnchor="middle">
              <circle
                cx={x}
                cy={y}
                r="5"
                stroke="white"
                strokeWidth={2}
                fill="#07446b"
              />
              <text
                x={x}
                y={y - 12}
                fontSize="12"
                fontWeight="bold"
                fill="#093a61"
              >
                {number(value)}
              </text>
              <text x={x} y={176} fontSize="12" fill="#4e6374">
                {year
                  ? [
                      "Ene",
                      "Feb",
                      "Mar",
                      "Abr",
                      "May",
                      "Jun",
                      "Jul",
                      "Ago",
                      "Sep",
                      "Oct",
                      "Nov",
                      "Dic",
                    ][Number(period.slice(5)) - 1]
                  : period}
              </text>
            </g>
          ))}
        </svg>
      </div>
      {(partial || annual) && (
        <small>
          {annual
            ? since.endsWith("01-01") && until.endsWith("12-31")
              ? "Período consultado"
              : "Período con años parciales"
            : "Período con meses parciales"}{" "}
          · {dateLabel(since)} al {dateLabel(until)}
        </small>
      )}
    </section>
  );
}
export default function CrimeDashboard({ admin }: { admin: boolean }) {
  const [filters, setFilters] = useState<Filters>({});
  const [data, setData] = useState<Dataset>();
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [retry, setRetry] = useState(0);
  const query = new URLSearchParams(filters).toString();
  const stats = data?.stats;
  const loading = data?.query !== query && !error;
  const invalid = !!(filters.from && filters.to && filters.from > filters.to);
  useEffect(() => {
    if (invalid) return;
    const controller = new AbortController();
    api<CrimeStats>("/api/delitos?" + query, { signal: controller.signal })
      .then((stats) => {
        if (!controller.signal.aborted) {
          setData({ stats, query });
          setError("");
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted) {
          setData(undefined);
          setError(e.message);
        }
      });
    return () => controller.abort();
  }, [query, retry, invalid]);
  function update(key: keyof Filters, value: string) {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }
  const choose: PickFilter = (key, value) =>
    update(key, filters[key] === value ? "" : value);
  const total = stats?.total ?? 0;
  return (
    <section className="crime-dashboard" aria-label="Visor de delitos">
      <header>
        <div>
          <small>
            <LockKeyhole size={13} /> Acceso restringido
          </small>
          <h2>Delitos en Nariño</h2>
          {stats?.revision ? (
            <p>
              Matriz del Observatorio · {dateLabel(stats.min)} al{" "}
              {dateLabel(stats.max)}
            </p>
          ) : null}
        </div>
        {admin && stats && (
          <button className="button secondary" onClick={() => setEditing(true)}>
            <Upload size={16} />
            Actualizar matriz
          </button>
        )}
      </header>
      {error && (
        <p role="alert">
          {error}{" "}
          <button
            className="text-link"
            onClick={() => {
              setError("");
              setRetry((x) => x + 1);
            }}
          >
            Reintentar
          </button>
        </p>
      )}
      {!stats && loading && <p role="status">Consultando cifras…</p>}
      {stats &&
        (stats.revision === 0 ? (
          <p className="empty-state">
            Aún no se ha cargado la matriz de delitos.
          </p>
        ) : (
          <div className="crime-layout">
            <aside className="crime-panel crime-filters">
              <h3>
                <SlidersHorizontal size={15} />
                Filtros
              </h3>
              <label>
                Año
                <select
                  aria-label="Año"
                  value={
                    Object.keys(stats.years).find(
                      (year) =>
                        filters.from === stats.years[year].min &&
                        filters.to === stats.years[year].max,
                    ) ?? (filters.from || filters.to ? "rango" : "")
                  }
                  onChange={(e) => {
                    const range = stats.years[e.target.value];
                    setFilters((prev) => ({
                      ...prev,
                      from: range?.min ?? "",
                      to: range?.max ?? "",
                    }));
                  }}
                >
                  <option value="">Todos los años</option>
                  {(filters.from || filters.to) && (
                    <option value="rango" disabled>
                      Rango personalizado
                    </option>
                  )}
                  {Object.keys(stats.years)
                    .reverse()
                    .map((year) => (
                      <option key={year}>{year}</option>
                    ))}
                </select>
              </label>
              {(["from", "to"] as const).map((k) => (
                <label key={k}>
                  {k === "from" ? "Desde" : "Hasta"}
                  <input
                    type="date"
                    min={stats.min}
                    max={stats.max}
                    value={filters[k] || (k === "from" ? stats.min : stats.max)}
                    onChange={(e) => update(k, e.target.value)}
                  />
                </label>
              ))}
              {keys.map((k) => (
                <label key={k}>
                  {labels[k]}
                  <select
                    value={filters[k] || ""}
                    onChange={(e) => update(k, e.target.value)}
                  >
                    <option value="">Todos</option>
                    {[...dimensions[k]]
                      .sort(
                        k === "town"
                          ? (a, b) => a.localeCompare(b, "es")
                          : () => 0,
                      )
                      .map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                  </select>
                </label>
              ))}
              <button className="button" onClick={() => setFilters({})}>
                <RotateCcw size={14} />
                Borrar filtros
              </button>
              <small>
                Los totales suman los casos informados en las doce hojas. Una
                fila puede registrar varios casos.
              </small>
            </aside>
            {invalid ? (
              <p role="alert">
                La fecha inicial debe ser anterior o igual a la final.
              </p>
            ) : loading ? (
              <p role="status">Actualizando cifras…</p>
            ) : total === 0 ? (
              <p className="empty-state">
                No hay casos para los filtros seleccionados.
              </p>
            ) : (
              <div className="crime-content">
                <div className="crime-kpis">
                  {(
                    [
                      ["Total de casos", total],
                      [
                        "Municipios con casos",
                        stats.groups.town
                          .slice(0, MUNICIPALITIES.length)
                          .filter(Boolean).length,
                      ],
                      [
                        "Tipos de delito",
                        stats.groups.crime.filter(Boolean).length,
                      ],
                      ["Casos en zona urbana", stats.groups.zone[0]],
                    ] as const
                  ).map(
                    ([label, value]) =>
                      value > 0 && (
                        <div key={label}>
                          <span>{label}</span>
                          <strong>{number(value)}</strong>
                        </div>
                      ),
                  )}
                </div>
                <div className="crime-grid">
                  <TownMap
                    values={stats.groups.town}
                    selected={filters.town}
                    choose={choose}
                  />
                  <Bars
                    title="Casos por delito"
                    group="crime"
                    values={stats.groups.crime}
                    choose={choose}
                  />
                  <Bars
                    title="Casos por municipio"
                    group="town"
                    values={stats.groups.town}
                    choose={choose}
                  />
                  <Trend stats={stats} filters={filters} />
                  <Bars
                    title="Casos por edad"
                    group="age"
                    values={stats.groups.age}
                    choose={choose}
                  />
                  <section className="crime-panel crime-shares">
                    <Shares
                      group="sex"
                      values={stats.groups.sex}
                      total={total}
                      choose={choose}
                    />
                    <Shares
                      group="zone"
                      values={stats.groups.zone}
                      total={total}
                      choose={choose}
                    />
                  </section>
                </div>
              </div>
            )}
          </div>
        ))}
      {editing && stats && (
        <MatrixImport
          current={stats}
          close={() => setEditing(false)}
          saved={(s) => {
            setEditing(false);
            setFilters({});
            setData({ stats: s, query: "" });
            setRetry((x) => x + 1);
          }}
        />
      )}
    </section>
  );
}
