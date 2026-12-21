import type { Sheet } from "read-excel-file/browser";
import { AppError, normalize, MUNICIPALITIES } from "./domain";
import { type CrimeCell, crimes, dimensions, validateCells } from "./crimes";

const clean = (v: unknown) =>
  normalize(
    String(v ?? "")
      .trim()
      .replace(/\s+/g, " "),
  );
const towns = new Map(MUNICIPALITIES.map((name, i) => [clean(name), i]));
for (const [alias, name] of Object.entries({
  "pasto (ct)": "Pasto",
  "san andres de tumaco": "Tumaco",
  penol: "El Peñol",
  olaya: "Olaya Herrera",
}))
  towns.set(alias, towns.get(clean(name))!);
function day(value: unknown) {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value > 0 &&
    value < 74000
  )
    return new Date((value - 25569) * 86400000).toISOString().slice(0, 10);
  return String(value ?? "")
    .trim()
    .replace(
      /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/,
      (_, d, m, y) => y + "-" + m.padStart(2, "0") + "-" + d.padStart(2, "0"),
    );
}
function ageBand(value: unknown) {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0 || n > 120) return 5;
  return n < 12 ? 0 : n < 18 ? 1 : n < 29 ? 2 : n < 60 ? 3 : 4;
}
// Las pestañas cortas son tablas de resumen de las doce hojas detalladas.
const summaryTabs = new Set([
  "hom",
  "fem",
  "lp",
  "desex",
  "vif",
  "hp",
  "hm",
  "hauto",
  "ext",
  "sec",
  "terr",
  "ame",
]);
const labels = [
  "fecha hecho",
  "municipio",
  "sexo victima",
  "edad",
  "zona",
  "clase de sitio",
  "total casos",
];
// Parse in the administrator's browser. Never send the workbook, addresses or exact ages.
export function parseCrimeSheets(sheets: Sheet[]) {
  const seen = new Set<number>(),
    grouped = new Map<string, CrimeCell>();
  let rows = 0;
  for (const { sheet, data } of sheets) {
    if (summaryTabs.has(clean(sheet))) continue;
    const crime = crimes.findIndex((c) => clean(c) === clean(sheet));
    if (crime < 0 || seen.has(crime))
      throw new AppError("Hoja desconocida o repetida: " + sheet);
    seen.add(crime);
    const headers = data[0]?.map(clean) ?? [];
    const indexes = labels.map((l) => headers.indexOf(l));
    if (indexes.includes(-1))
      throw new AppError(
        "Falta una columna en " + sheet + ": " + labels[indexes.indexOf(-1)],
      );
    const [date, place, gender, age, zone, site, total] = indexes;
    for (const [index, row] of data.entries()) {
      if (!index || row.every((c) => c == null || c === "")) continue;
      const count = Number(row[total]);
      if (!Number.isSafeInteger(count) || count < 1)
        throw new AppError(
          "Total de casos no válido en " + sheet + ", fila " + (index + 1),
        );
      // Algunas hojas intercambian las columnas de zona y clase de sitio.
      const area = [clean(row[zone]), clean(row[site])].find(
        (v) => v === "rural" || v === "urbana",
      );
      const sex = clean(row[gender]);
      const group: CrimeCell = [
        day(row[date]),
        crime,
        towns.get(clean(row[place])) ?? dimensions.town.length - 1,
        sex === "femenino" ? 0 : sex === "masculino" ? 1 : 2,
        ageBand(row[age]),
        area === "urbana" ? 0 : area === "rural" ? 1 : 2,
        count,
      ];
      const id = group.slice(0, 6).join("/");
      const previous = grouped.get(id);
      if (previous) previous[6] += count;
      else grouped.set(id, group);
      rows++;
    }
  }
  if (seen.size !== crimes.length)
    throw new AppError("La matriz debe incluir las doce hojas de delitos.");
  return { rows, cells: validateCells([...grouped.values()]) };
}
