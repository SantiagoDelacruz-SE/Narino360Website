"use client";
import { Upload } from "lucide-react";
import { COUNCIL, type ActivityInput } from "@/lib/domain";
import { duplicateChecker } from "@/lib/pins";
import { api } from "./api";

export default function ActivityBatch({
  rows,
  existing,
  busy,
  setBusy,
  onCancel,
  onError,
  onSaved,
}: {
  rows: ActivityInput[];
  existing: ActivityInput[];
  busy: boolean;
  setBusy: (busy: boolean) => void;
  onCancel: () => void;
  onError: (message: string) => void;
  onSaved: () => Promise<void>;
}) {
  const duplicate = duplicateChecker(existing);
  const matches = rows.map(duplicate);
  const ready = rows.filter((_, i) => !matches[i]);
  const skipped = rows.length - ready.length;
  async function save() {
    if (busy || !ready.length) return;
    setBusy(true);
    onError("");
    try {
      const body = JSON.stringify(ready[0].pinHash ? { pins: ready } : ready);
      if (new Blob([body]).size > 2_000_000)
        throw new Error(
          "El lote supera 2 MB. Divide el archivo antes de importar.",
        );
      await api("/api/jornadas", { method: "POST", body });
      await onSaved();
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="notice activity-batch">
      <strong role="status">
        {rows.length}{" "}
        {rows.length === 1 ? "jornada validada" : "jornadas validadas"}
      </strong>
      <p>
        Por importar · {ready.length} · Repetidas que se omitirán · {skipped}
      </p>
      <details>
        <summary>Revisar jornadas del archivo</summary>
        <ol>
          {rows.map((item, i) => (
            <li key={i}>
              {matches[i] && <b>Repetida · </b>}
              {item.date ?? "Sin fecha"} · {item.title}
              {item.recordType !== COUNCIL && (
                <>
                  {" "}
                  · {(item.municipalities || [item.municipality]).join(
                    ", ",
                  )} · {item.program}
                </>
              )}
            </li>
          ))}
        </ol>
      </details>
      <button
        type="button"
        className="button primary"
        disabled={busy || !ready.length}
        onClick={() => void save()}
      >
        <Upload size={16} />
        Confirmar importación
      </button>
      <button
        type="button"
        className="button ghost"
        disabled={busy}
        onClick={onCancel}
      >
        Cancelar importación
      </button>
    </div>
  );
}
