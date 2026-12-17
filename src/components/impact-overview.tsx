"use client";
import { reportTotal, type ImpactReport } from "@/lib/impact-domain";
import type { Component } from "@/lib/domain";
import { number } from "./api";
export default function ImpactOverview({
  reports: visible,
  overlap,
  limited,
  onExplore,
}: {
  reports: ImpactReport[];
  overlap: number;
  limited: boolean;
  onExplore: (component: Component) => void;
}) {
  if (!visible.length) return null;
  return (
    <section
      className="panel impact-overview"
      aria-label="Impactos consolidados de informes"
    >
      <div className="section-heading">
        <div>
          <h2>Impacto reportado en informes</h2>
          <p>
            {overlap > 0
              ? "El total de personas beneficiadas descuenta " +
                number(overlap) +
                " personas ya incluidas en el Banco de Alimentos."
              : "Cifras por documento. Los informes sin conciliar se presentan por separado."}
          </p>
        </div>
        <button
          className="button secondary"
          onClick={() => onExplore(visible[0].component)}
        >
          Consultar informes
        </button>
      </div>
      <div className="impact-overview-grid">
        {visible.map((r) => (
          <article key={r.id}>
            <span className="program-tag">{r.component}</span>
            <h3>{r.title}</h3>
            {reportTotal(r) > 0 && (
              <strong className="impact-value">
                {limited
                  ? "Sin desglose para estos filtros"
                  : number(reportTotal(r)) + " personas reportadas"}
              </strong>
            )}
            <p>
              {r.audience} ·{" "}
              {r.periodStatus === "Pendiente"
                ? "Período pendiente de aclarar"
                : r.periodStart + " — " + r.periodEnd}
            </p>
            <p>
              {limited
                ? "El documento no distribuye su total entre los municipios, fechas o tipos de jornada seleccionados."
                : "El consolidado no acredita personas únicas ni se reparte entre las entregas."}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
