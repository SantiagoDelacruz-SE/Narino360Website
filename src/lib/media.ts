import {
  mkdirSync,
  existsSync,
  readFileSync,
  writeFileSync,
  renameSync,
} from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { dataDir, db, listActivities } from "./db";
import {
  assetComponent,
  bulletinTitle,
  PUBLICATION_TYPES,
  currentComponent,
  canViewRestrictedObservatory,
  type Activity,
  type Role,
  type Asset,
} from "./domain";
export const mediaDir = path.join(dataDir, "media");
const index = path.join(dataDir, "media.json");
export function readCatalog(): { assets: Asset[]; sections: string[] } {
  const stored = existsSync(index)
    ? JSON.parse(readFileSync(index, "utf8"))
    : [];
  // Older catalogs are arrays. Keep section renames and PDF assignments atomic.
  const catalog = Array.isArray(stored)
    ? { assets: stored, sections: [...PUBLICATION_TYPES] }
    : stored;
  // Normalize legacy files in memory. The next atomic catalog save persists it.
  for (const asset of catalog.assets) {
    if (asset.program) asset.program = currentComponent(asset.program);
  }
  return catalog;
}
// The December deck also contains the map. Identify that slide by its
// original catalog title, never by its position in the reorderable carousel.
export function isObservatoryMap(asset: { kind: string; title: string }) {
  return (
    asset.kind === "mapa-influencia" ||
    (asset.kind === "diapositiva" &&
      asset.title === "Nariño 360 · Diciembre de 2026 · 22")
  );
}
type AssetScope = Pick<Asset, "kind" | "program" | "activityId" | "title">;
function linkedActivity(id: number) {
  return db()
    .prepare(
      "SELECT id, json_extract(payload, '$.program') AS program FROM jornadas WHERE id=?",
    )
    .all(id) as Pick<Activity, "id" | "program">[];
}
export function canViewAsset(
  role: Role,
  asset: AssetScope,
  activities?: readonly Pick<Activity, "id" | "program">[],
) {
  if (canViewRestrictedObservatory(role)) return true;
  if (isObservatoryMap(asset)) return false;
  const linked =
    activities ?? (asset.activityId ? linkedActivity(asset.activityId) : []);
  return (
    assetComponent(asset, linked) !== "Observatorio" &&
    (!asset.activityId ||
      !linked.some(
        (a) => a.id === asset.activityId && a.program === "Observatorio",
      ))
  );
}

// Project legacy titles on read. Unrelated saves leave their metadata untouched.
export function publicationCatalog(role: Role) {
  const catalog = readCatalog();
  const linked = catalog.assets.some((a) => a.activityId)
    ? listActivities()
    : [];
  catalog.assets = catalog.assets.filter((asset) =>
    canViewAsset(role, asset, linked),
  );
  for (const asset of catalog.assets) {
    if (asset.kind !== "publicacion" || !asset.publicationDate) continue;
    const title = bulletinTitle(
      assetComponent(asset, linked) ?? "",
      asset.publicationType,
      asset.publicationDate,
    );
    if (title) asset.title = title;
  }
  return catalog;
}

export function readAssets(): Asset[] {
  return readCatalog().assets;
}
export function writeAssets(items: Asset[], sections = readCatalog().sections) {
  mkdirSync(dataDir, { recursive: true, mode: 0o700 });
  const tmp = index + "." + randomUUID() + ".tmp";
  writeFileSync(tmp, JSON.stringify({ assets: items, sections }, null, 2), {
    mode: 0o600,
  });
  renameSync(tmp, index);
}
export function assetPath(filename: string) {
  return path.join(mediaDir, filename);
}
