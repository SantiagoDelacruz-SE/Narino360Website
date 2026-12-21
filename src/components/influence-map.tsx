"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink, Minus, Plus, Scan } from "lucide-react";
import type { Map as LeafletMap } from "leaflet";
import type { Asset } from "@/lib/domain";

const legend = [
  ["GDCO AUN", "#050505"],
  ["GAO ELN", "#f6a06b"],
  ["GAO FCS", "#bb3026"],
  ["Estructura CNEB", "#a965dd"],
  ["Estructura EMC", "#eb6fd7"],
];

export default function InfluenceMap({ asset }: { asset: Asset }) {
  const src = "/api/media/" + asset.id;
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [zoom, setZoom] = useState(0);
  useEffect(() => {
    const element = container.current!;
    const image = new Image();
    image.src = src;
    let disposed = false;
    let observer: ResizeObserver | undefined;
    async function mount() {
      const [{ default: L }] = await Promise.all([
        import("leaflet"),
        image.decode(),
      ]);
      if (disposed) return;
      // Pixel space only. The source has no georeferencing or municipal counts.
      const bounds = L.latLngBounds(
        [0, 0],
        [image.naturalHeight, image.naturalWidth],
      );
      const viewer = L.map(element, {
        crs: L.CRS.Simple,
        zoomControl: false,
        attributionControl: false,
        scrollWheelZoom: false,
        zoomSnap: 0,
        zoomAnimation: false,
        maxBounds: bounds,
        maxBoundsViscosity: 1,
        minZoom: -5,
        maxZoom: 5,
      });
      map.current = viewer;
      L.imageOverlay(src, bounds, { alt: asset.title })
        .on("error", () => setStatus("error"))
        .addTo(viewer);
      const fit = () => {
        viewer.invalidateSize({ pan: false });
        const size = viewer.getSize();
        const min = Math.log2(
          Math.min(size.x / image.naturalWidth, size.y / image.naturalHeight),
        );
        if (!Number.isFinite(min)) return;
        viewer.setMinZoom(min).setMaxZoom(min + 3);
        viewer.setView(bounds.getCenter(), min, { animate: false });
        setZoom(0);
      };
      viewer.on("zoomend", () =>
        setZoom(viewer.getZoom() - viewer.getMinZoom()),
      );
      fit();
      observer = new ResizeObserver(fit);
      observer.observe(element);
      setStatus("ready");
    }
    mount().catch(() => {
      if (!disposed) setStatus("error");
    });
    return () => {
      disposed = true;
      observer?.disconnect();
      map.current?.remove();
      map.current = null;
    };
  }, [asset.title, src]);
  const ready = status === "ready";
  return (
    <section
      className="panel influence-panel"
      aria-label="Mapa del Observatorio"
    >
      <div className="panel-heading">
        <div>
          <h2>{asset.title}</h2>
          <p>{asset.caption}</p>
        </div>
        <div
          className="influence-tools"
          role="group"
          aria-label="Controles del mapa"
        >
          <button
            className="icon-button"
            aria-label="Alejar mapa"
            disabled={!ready || zoom <= 0}
            onClick={() => map.current?.zoomOut(0.5)}
          >
            <Minus size={18} />
          </button>
          <button
            className="icon-button"
            aria-label="Acercar mapa"
            disabled={!ready || zoom >= 3}
            onClick={() => map.current?.zoomIn(0.5)}
          >
            <Plus size={18} />
          </button>
          <button
            className="button secondary"
            disabled={!ready}
            onClick={() => {
              const viewer = map.current;
              if (viewer) viewer.setZoom(viewer.getMinZoom());
            }}
          >
            <Scan size={16} />
            Ajustar
          </button>
        </div>
      </div>
      <div className="influence-layout">
        <div className="influence-frame">
          <div
            ref={container}
            className="influence-map"
            role="region"
            aria-label={asset.title}
          />
          {!ready && (
            <p role="status">
              {status === "error"
                ? "No se pudo abrir el mapa. Vuelve a cargar la página."
                : "Cargando mapa…"}
            </p>
          )}
        </div>
        <aside>
          <h3>Convenciones</h3>
          <p>Áreas de influencia</p>
          <ul>
            {legend.map(([label, color]) => (
              <li key={label}>
                <span aria-hidden="true" style={{ backgroundColor: color }} />
                {label}
              </li>
            ))}
          </ul>
          <p>
            Amplía el mapa y arrástralo para consultar las siglas y los límites.
          </p>
          <a
            className="button secondary"
            href={src}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink size={15} />
            Abrir imagen completa
          </a>
        </aside>
      </div>
    </section>
  );
}
