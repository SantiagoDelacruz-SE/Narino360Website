import type { Map as LeafletMap } from "leaflet";
import { RECURRENCE_SCALE, type MunicipalSummary } from "@/lib/municipal-map";

// Keep the peak at the declared count even when nearby municipalities overlap.
export function mountHeat(map: LeafletMap, summaries: MunicipalSummary[]) {
  const canvas = document.createElement("canvas");
  canvas.className = "leaflet-heatmap-layer";
  canvas.style.pointerEvents = "none";
  canvas.style.position = "absolute";
  map.getPanes().overlayPane.prepend(canvas);
  const ctx = canvas.getContext("2d")!;
  const palette = document.createElement("canvas");
  palette.width = 256;
  palette.height = 1;
  const colors = palette.getContext("2d")!;
  const gradient = colors.createLinearGradient(0, 0, 255, 0);
  for (const band of RECURRENCE_SCALE)
    gradient.addColorStop(band.min / 10, band.color);
  colors.fillStyle = gradient;
  colors.fillRect(0, 0, 256, 1);
  const lookup = colors.getImageData(0, 0, 256, 1).data;
  function draw() {
    const { x: w, y: h } = map.getSize();
    if (!w || !h) return;
    canvas.width = w;
    canvas.height = h;
    const origin = map.containerPointToLayerPoint([0, 0]);
    canvas.style.left = origin.x + "px";
    canvas.style.top = origin.y + "px";
    const radius = Math.round(
      Math.min(115, Math.max(32, 42 * 2 ** (map.getZoom() - 8))),
    );
    const field = new Float32Array(w * h);
    for (const { anchor, records } of summaries) {
      if (!records.length) continue;
      const point = map.latLngToContainerPoint([anchor[1], anchor[0]]);
      for (
        let y = Math.max(0, point.y - radius);
        y < Math.min(h, point.y + radius);
        y++
      ) {
        for (
          let x = Math.max(0, point.x - radius);
          x < Math.min(w, point.x + radius);
          x++
        ) {
          const d2 = ((x - point.x) ** 2 + (y - point.y) ** 2) / radius ** 2;
          if (d2 >= 1) continue;
          const intensity = Math.min(10, records.length) * (1 - d2) ** 3;
          field[y * w + x] = Math.max(field[y * w + x], intensity);
        }
      }
    }
    const image = ctx.createImageData(w, h);
    field.forEach((value, i) => {
      if (!value) return;
      const offset = Math.round(Math.max(1, value) * 25.5) * 4;
      for (let c = 0; c < 3; c++) image.data[4 * i + c] = lookup[offset + c];
      image.data[4 * i + 3] = 215 * Math.min(1, value);
    });
    ctx.putImageData(image, 0, 0);
  }
  map.on("moveend resize", draw);
  draw();
  return () => {
    map.off("moveend resize", draw);
    canvas.remove();
  };
}
