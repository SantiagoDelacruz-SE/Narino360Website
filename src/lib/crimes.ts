import { AppError, MUNICIPALITIES } from "./domain";

export const crimes = [
  "Homicidios",
  "Feminicidios",
  "Lesiones personales",
  "Delitos sexuales",
  "Violencia intrafamiliar",
  "Hurto a personas",
  "Hurto motocicletas",
  "Hurto automotores",
  "Extorsiones",
  "Secuestros",
  "Terrorismo",
  "Amenazas",
];
export const dimensions = {
  crime: crimes,
  town: [...MUNICIPALITIES, "Sin identificar"],
  sex: ["Femenino", "Masculino", "Sin registro"],
  age: [
    "1–11 años",
    "12–17 años",
    "18–28 años",
    "29–59 años",
    "60 años o más",
    "Sin confirmar",
  ],
  zone: ["Urbana", "Rural", "Sin registro"],
};
export type Dimension = keyof typeof dimensions;
export const keys = Object.keys(dimensions) as Dimension[];
export type Filters = Partial<Record<Dimension | "from" | "to", string>>;
// One grouped cell. Indices refer to the fixed dimensions above.
export type CrimeCell = [
  date: string,
  crime: number,
  town: number,
  sex: number,
  age: number,
  zone: number,
  count: number,
];
export function validDate(day: unknown): day is string {
  return (
    typeof day === "string" &&
    /^(19|20)\d\d-\d\d-\d\d$/.test(day) &&
    Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().slice(0, 10) === day
  );
}
export function validateCells(input: unknown): CrimeCell[] {
  if (!Array.isArray(input) || !input.length || input.length > 250000)
    throw new AppError("La matriz no contiene un número válido de grupos.");
  const seen = new Set<string>();
  for (const row of input) {
    if (
      !Array.isArray(row) ||
      row.length !== 7 ||
      !validDate(row[0]) ||
      keys.some(
        (key, i) =>
          !Number.isInteger(row[i + 1]) ||
          row[i + 1] < 0 ||
          row[i + 1] >= dimensions[key].length,
      ) ||
      !Number.isSafeInteger(row[6]) ||
      row[6] < 1 ||
      row[6] > 1000000
    )
      throw new AppError("Hay valores no válidos en la matriz.");
    const id = row.slice(0, 6).join("/");
    if (seen.has(id)) throw new AppError("Hay grupos duplicados en la matriz.");
    seen.add(id);
  }
  return input;
}
export type AnnualCoverage = Record<
  string,
  { min: string; max: string; total: number }
>;
export function yearCoverage(cells: CrimeCell[]) {
  const years: AnnualCoverage = {};
  for (const cell of cells) {
    const date = cell[0];
    const entry = (years[date.slice(0, 4)] ??= {
      min: date,
      max: date,
      total: 0,
    });
    if (date < entry.min) entry.min = date;
    if (date > entry.max) entry.max = date;
    entry.total += cell[6];
  }
  return years;
}
export function importAction(
  current: AnnualCoverage,
  incoming: AnnualCoverage,
  year: string,
) {
  if (!current[year]) return "Añadir";
  if (
    current[year].max > incoming[year].max ||
    current[year].min < incoming[year].min
  )
    return "Conservar";
  return "Reemplazar";
}
// Every selected year is one snapshot. Never append overlapping cases or roll back the coverage.
export function mergeCrimeYears(current: CrimeCell[], incoming: CrimeCell[]) {
  const previous = yearCoverage(current),
    next = yearCoverage(incoming);
  for (const year of Object.keys(next)) {
    if (importAction(previous, next, year) === "Conservar")
      throw new AppError(
        "El archivo cubre un período menor al registrado en " +
          year +
          ". Conserva el año actual.",
        409,
      );
  }
  return current.filter((cell) => !next[cell[0].slice(0, 4)]).concat(incoming);
}
export function summarize(cells: CrimeCell[], filters: Filters = {}) {
  const { from, to } = filters;
  if (
    (from && !validDate(from)) ||
    (to && !validDate(to)) ||
    (from && to && from > to)
  )
    throw new AppError("Revisa el rango de fechas.");
  const selections = keys.map((k) => {
    if (!filters[k]) return -1;
    const index = dimensions[k].indexOf(filters[k]);
    if (index < 0) throw new AppError("Filtro desconocido.");
    return index;
  });
  const groups: Record<Dimension, number[]> = {
    crime: [],
    town: [],
    sex: [],
    age: [],
    zone: [],
  };
  for (const k of keys) groups[k] = dimensions[k].map(() => 0);
  const months: Record<string, number> = {};
  let min = "",
    max = "",
    total = 0;
  for (const cell of cells) {
    const day = cell[0],
      count = cell[6];
    if (!min || day < min) min = day;
    if (day > max) max = day;
    if (
      (from && day < from) ||
      (to && day > to) ||
      selections.some((s, i) => s >= 0 && s !== cell[i + 1])
    )
      continue;
    total += count;
    const month = day.slice(0, 7);
    months[month] = (months[month] ?? 0) + count;
    keys.forEach((k, i) => {
      groups[k][cell[i + 1] as number] += count;
    });
  }
  return { min, max, total, groups, months, years: yearCoverage(cells) };
}
export type CrimeStats = ReturnType<typeof summarize> & { revision: number };
