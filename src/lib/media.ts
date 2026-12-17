import {
  mkdirSync,
  existsSync,
  readFileSync,
  writeFileSync,
  renameSync,
} from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { dataDir, listActivities } from "./db";
import {
  assetComponent,
  bulletinTitle,
  PUBLICATION_TYPES,
  currentComponent,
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
// Preserve the subject of older thematic bulletins in the searchable description.
export function applyBulletinTitle(asset: Asset, title: string) {
  if (asset.title === title) return;
  if (
    (asset.publicationType === "Boletín temático" ||
      asset.publicationType === "Boletín de investigación") &&
    !/^Boletín .+ - \d{2}\/\d{2}\/\d{4}$/.test(asset.title)
  ) {
    asset.caption = [asset.title, asset.caption].filter(Boolean).join(" · ");
  }
  asset.title = title;
}

// Project legacy titles on read. Unrelated saves leave their metadata untouched.
export function publicationCatalog() {
  const catalog = readCatalog();
  const linked = catalog.assets.some(
    (a) => a.kind === "publicacion" && !a.program && a.activityId,
  )
    ? listActivities()
    : [];
  for (const asset of catalog.assets) {
    if (asset.kind !== "publicacion" || !asset.publicationDate) continue;
    const title = bulletinTitle(
      assetComponent(asset, linked) ?? "",
      asset.publicationType,
      asset.publicationDate,
    );
    if (title) applyBulletinTitle(asset, title);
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
