import { AppError, validateActivity, type ActivityInput } from "./domain";
import { importJson } from "./import-json";
import { activityDates } from "./pin-dates";
import { sheetPins } from "./pin-sheet";
import { parsePins, validatePin, type PinRow } from "./pins";

type ImportResult =
  | { pins: PinRow[]; activities?: never }
  | { activities: ActivityInput[]; pins?: never };
export async function readActivityFile(file: File): Promise<ImportResult> {
  if (file.size > 2_000_000) throw new AppError("Máximo 2 MB por lote.");
  if (/\.xlsx$/i.test(file.name)) {
    const { readSheet } = await import("read-excel-file/browser");
    const sheet = await readSheet(file).catch(() => {
      throw new AppError(
        "No se pudo leer el libro de Excel. Verifica que sea un .xlsx sin contraseña.",
      );
    });
    return { pins: await parsePins(JSON.stringify(sheetPins(sheet))) };
  }
  return readActivityText(await file.text(), /\.txt$/i.test(file.name));
}

export async function readActivityText(
  text: string,
  allowChat = true,
): Promise<ImportResult> {
  // A WhatsApp timestamp can also start with a bracket, e.g. [19/11/26, ...].
  if (allowChat && !/^\s*(?:[{},]|\[\s*[{}\]])/.test(text))
    return { pins: await parsePins(text) };

  const rows = importJson(text);
  if (!rows.length || rows.length > 200)
    throw new AppError("El archivo debe incluir de 1 a 200 registros.");
  if (
    rows.some(
      (row) => row && typeof row === "object" && "texto_completo" in row,
    )
  )
    return { pins: await parsePins(JSON.stringify(rows)) };
  const activities = rows.map((row, index) => {
    try {
      if (
        !row ||
        typeof row !== "object" ||
        !("date" in row) ||
        (row.date !== null && typeof row.date !== "string")
      )
        throw new AppError("Falta el campo date de la jornada.");
      const dates = row.date === null ? [null] : activityDates(row.date);
      if (dates.length !== 1)
        throw new AppError(
          "Indica una fecha válida en formato AAAA-MM-DD o DD/MM/AAAA.",
        );
      const input = { ...row, date: dates[0] };
      return "pinHash" in row ? validatePin(input) : validateActivity(input);
    } catch (e) {
      throw new AppError(
        "Registro " + (index + 1) + " · " + (e as Error).message,
      );
    }
  });
  if (activities.some((a) => a.pinHash) && !activities.every((a) => a.pinHash))
    throw new AppError(
      "Carga las jornadas manuales y los PIN en archivos separados.",
    );
  return { activities };
}
