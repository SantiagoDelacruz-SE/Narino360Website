"use client";
import { useVisibleComponents } from "./publication-context";
import { useState } from "react";
import {
  MUNICIPALITIES,
  RECORD_TYPES,
  COUNCIL,
  type Activity,
  type ActivityInput,
  type Component,
  type RecordType,
} from "@/lib/domain";
import { validatePin, duplicateChecker, type PinRow } from "@/lib/pins";
import ActivityBatch from "./activity-batch";
import { readActivityFile, readActivityText } from "@/lib/activity-import";
import Modal from "./modal";
import { api } from "./api";

export default function PinImport({
  initialRows = [],
  activities,
  onClose,
  onSaved,
}: {
  initialRows?: PinRow[];
  activities: Activity[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const components = useVisibleComponents();
  const [batch, setBatch] = useState<ActivityInput[] | null>(null);
  const [source, setSource] = useState("");
  const [rows, setRows] = useState<PinRow[]>(initialRows);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [current, setCurrent] = useState(0);
  const row = rows[current];
  const draft = row?.draft;
  const duplicate = duplicateChecker(activities);
  const hashes = new Set(activities.map((a) => a.pinHash));
  const reviewed = rows.map((r) => {
    if (hashes.has(r.draft.pinHash)) return { issue: "Duplicado", data: null };
    if (r.selected) hashes.add(r.draft.pinHash);
    try {
      const data = validatePin(r.draft);
      if (r.selected && duplicate(data))
        return { issue: "Duplicado", data: null };
      return { issue: "", data };
    } catch (e) {
      return { issue: (e as Error).message, data: null };
    }
  });
  const ready = reviewed.flatMap(({ data }, i) =>
    rows[i].selected && data ? [data] : [],
  );
  const repeated =
    rows.filter((r) => r.number && r.number === row?.number).length > 1;
  function update(change: Partial<PinRow["draft"]>) {
    setRows(
      rows.map((r, i) =>
        i === current ? { ...r, draft: { ...r.draft, ...change } } : r,
      ),
    );
  }
  async function review(file?: File) {
    setError("");
    setBusy(true);
    try {
      if ((file?.size ?? new Blob([source]).size) > 2000000)
        throw new Error("Máximo 2 MB por lote.");
      const result = file
        ? await readActivityFile(file)
        : await readActivityText(source);
      if (result.pins) setRows(result.pins);
      else setBatch(result.activities);
      setCurrent(0);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    if (
      !ready.length ||
      busy ||
      !confirm(
        "¿Importar " +
          ready.length +
          " jornadas? Se omitirán " +
          (rows.length - ready.length) +
          " registros.",
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      const body = JSON.stringify({ pins: ready });
      if (new Blob([body]).size > 2000000)
        throw new Error("El lote supera 2 MB. Selecciona menos reportes.");
      await api("/api/jornadas", { method: "POST", body });
      await onSaved();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      wide
      title="Importar PIN INFORMATIVO"
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}
      {batch ? (
        <ActivityBatch
          rows={batch}
          existing={activities}
          busy={busy}
          setBusy={setBusy}
          onCancel={() => {
            setBatch(null);
            setError("");
          }}
          onError={setError}
          onSaved={onSaved}
        />
      ) : !row ? (
        <div className="catalog-form">
          <p>
            Elige un Excel (.xlsx), un JSON de jornadas o pines extraídos o un
            chat de WhatsApp en TXT. El tablero usa la fecha de la actividad, no
            la del envío. También puedes pegar los mensajes. Hasta 200 reportes
            y 2 MB.
          </p>
          <label>
            Archivo de WhatsApp o jornadas
            <input
              type="file"
              accept=".xlsx,.json,.jsonl,.txt"
              disabled={busy}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void review(file);
                e.target.value = "";
              }}
            />
          </label>
          <label>
            Mensajes de WhatsApp
            <textarea
              rows={7}
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="📌 PIN INFORMATIVO …"
            />
          </label>
          <button
            className="button primary"
            disabled={busy || !source.trim()}
            onClick={() => void review()}
          >
            Revisar reportes
          </button>
        </div>
      ) : (
        <>
          <div className="workspace-tools">
            <strong role="status">
              {ready.length} de {rows.length} listos ·{" "}
              {reviewed.filter((r) => r.issue === "Duplicado").length}{" "}
              duplicados
            </strong>
            <button
              className="button secondary"
              disabled={busy}
              onClick={() => {
                setRows([]);
                setError("");
              }}
            >
              Cambiar origen
            </button>
            <button
              className="button primary"
              disabled={busy || !ready.length}
              onClick={() => void save()}
            >
              Importar {ready.length} seleccionados
            </button>
          </div>
          <p>
            Solo se guardarán las jornadas seleccionadas y válidas. Verifica
            cifras, fechas, datos personales y municipios antes de confirmar. El
            chat y el remitente no se adjuntan.
          </p>
          <div className="pin-review">
            <div className="pin-list">
              {rows.map((r, i) => (
                <button
                  key={i}
                  aria-current={current === i}
                  onClick={() => setCurrent(i)}
                >
                  <strong>
                    PIN {r.number || "s/n"} ·{" "}
                    {!r.selected
                      ? "Omitido"
                      : reviewed[i].issue === "Duplicado"
                        ? "Duplicado"
                        : reviewed[i].issue
                          ? "Completar"
                          : "Listo"}
                  </strong>
                  <span>{r.draft.date || r.dateLabel}</span>
                  <span>{r.draft.title}</span>
                </button>
              ))}
            </div>
            <fieldset disabled={busy} className="catalog-form" key={current}>
              <label>
                <input
                  type="checkbox"
                  checked={row.selected}
                  onChange={() =>
                    setRows(
                      rows.map((r, i) =>
                        i === current ? { ...r, selected: !r.selected } : r,
                      ),
                    )
                  }
                />{" "}
                Incluir PIN {row.number}
              </label>
              {row.sourceNumber && row.sourceNumber !== row.number && (
                <strong>
                  El mensaje original indica PIN {row.sourceNumber}. Revisa la
                  numeración del archivo.
                </strong>
              )}
              {row.chatDate && (
                <span>
                  Envío por WhatsApp · {row.chatDate.replace("T", " ")}
                </span>
              )}
              {row.period && (
                <span>
                  Se propone el primer día. El período completo figura en el
                  resumen.
                </span>
              )}
              {repeated && (
                <strong>
                  Número repetido. Compara las fechas y el contenido.
                </strong>
              )}
              {reviewed[current].issue && (
                <span className="notice error">{reviewed[current].issue}</span>
              )}
              <details>
                <summary>Ver mensaje original</summary>
                <p style={{ whiteSpace: "pre-wrap" }}>{row.raw}</p>
              </details>
              <label>
                Título del registro
                <input
                  maxLength={200}
                  value={draft.title}
                  onChange={(e) => update({ title: e.target.value })}
                />
              </label>
              <div className="field-grid">
                <label>
                  Fecha de actividad · {row.dateLabel}
                  <input
                    type="date"
                    value={draft.date}
                    onChange={(e) => update({ date: e.target.value })}
                  />
                </label>
                <label>
                  Tipo de registro
                  <select
                    value={draft.recordType}
                    onChange={(e) =>
                      update({ recordType: e.target.value as RecordType })
                    }
                  >
                    {RECORD_TYPES.filter((t) => t !== COUNCIL).map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Componente
                  <select
                    value={draft.program}
                    onChange={(e) =>
                      update({ program: e.target.value as Component })
                    }
                  >
                    <option value="">Selecciona</option>
                    {components.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </label>
                <button
                  className="text-button"
                  disabled={!draft.program}
                  onClick={() =>
                    setRows(
                      rows.map((r) =>
                        r.draft.program
                          ? r
                          : {
                              ...r,
                              draft: { ...r.draft, program: draft.program },
                            },
                      ),
                    )
                  }
                >
                  Aplicar a los que no tienen componente
                </button>
              </div>
              <p>Lugar indicado · {row.place || "Sin especificar"}</p>
              <label>
                Añadir municipio
                <select
                  value=""
                  onChange={(e) =>
                    update({
                      municipalities: [...draft.municipalities, e.target.value],
                    })
                  }
                >
                  <option value="" disabled>
                    Selecciona uno o varios
                  </option>
                  {MUNICIPALITIES.filter(
                    (m) => !draft.municipalities.includes(m),
                  ).map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </label>
              <div className="workspace-tools">
                {draft.municipalities.map((m) => (
                  <button
                    key={m}
                    className="button secondary"
                    aria-label={"Quitar " + m}
                    onClick={() =>
                      update({
                        municipalities: draft.municipalities.filter(
                          (n) => n !== m,
                        ),
                      })
                    }
                  >
                    {m} ×
                  </button>
                ))}
              </div>
              <div className="field-grid">
                {(["latitude", "longitude"] as const).map((key) => (
                  <label key={key}>
                    {key === "latitude" ? "Latitud" : "Longitud"} de referencia
                    (opcional)
                    <input
                      type="number"
                      step="any"
                      value={draft[key] ?? ""}
                      onChange={(e) =>
                        update({
                          [key]: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                    />
                  </label>
                ))}
              </div>
              <strong>Resultados de la intervención</strong>
              <p>Población indicada · {row.population || "Sin especificar"}</p>
              <div className="field-grid">
                {(
                  [
                    ["people", "Personas beneficiadas"],
                    ["families", "Familias beneficiadas"],
                    ["weaponsSeized", "Armas incautadas"],
                    ["weaponsVoluntary", "Armas entregadas voluntariamente"],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key}>
                    {label}
                    <input
                      type="number"
                      min={0}
                      value={draft[key] ?? ""}
                      onChange={(e) =>
                        update({
                          [key]:
                            key === "people" && !e.target.value
                              ? null
                              : Number(e.target.value),
                        })
                      }
                    />
                  </label>
                ))}
              </div>
              <label>
                Meta PISCC (opcional)
                <textarea
                  rows={2}
                  value={draft.pisccGoal}
                  onChange={(e) => update({ pisccGoal: e.target.value })}
                />
              </label>
              <label>
                Objetivo
                <textarea
                  rows={3}
                  value={draft.objective}
                  onChange={(e) => update({ objective: e.target.value })}
                />
              </label>
              <label>
                Resumen operativo y resultados
                <textarea
                  rows={4}
                  value={draft.summary}
                  onChange={(e) => update({ summary: e.target.value })}
                />
              </label>
            </fieldset>
          </div>
        </>
      )}
    </Modal>
  );
}
