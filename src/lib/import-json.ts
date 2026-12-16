import { AppError } from "./domain";

// A conventional JSON array, one record, or one complete JSON object per line.
// Never discard trailing text or silently skip a broken record.
export function importJson(text: string): unknown[] {
  const input = text.trim();
  let value: unknown;
  try {
    value = JSON.parse(input);
  } catch {
    if (/^[}\],]/.test(input))
      throw new AppError(
        "Falta el inicio del JSON. Parece un fragmento copiado. Descarga el archivo completo y selecciona el .json sin copiar la vista previa.",
      );
    const lines = input.split(/\r?\n/);
    const incomplete = lines.findIndex(
      (line) =>
        /^\s*"(?:summary|title|objective|pisccGoal)"\s*:\s*"/.test(line) &&
        !/"\s*,?\s*$/.test(line),
    );
    if (incomplete !== -1)
      throw new AppError(
        "Texto cortado o sin comillas de cierre en la línea " +
          (incomplete + 1) +
          ". Selecciona el JSON original completo.",
      );
    if (
      lines.length > 1 &&
      lines.every((line) => !line.trim() || line.trim().startsWith("{"))
    ) {
      return lines.flatMap((line, i) => {
        if (!line.trim()) return [];
        try {
          return [JSON.parse(line)];
        } catch {
          throw new AppError(
            "JSON no válido en la línea " +
              (i + 1) +
              ". Revisa el archivo antes de importarlo.",
          );
        }
      });
    }
    throw new AppError(
      "El archivo no contiene JSON válido. Descarga el archivo .json original. Si hay varios registros, inclúyelos en una lista entre [ ] separados por comas.",
    );
  }
  return Array.isArray(value) ? value : [value];
}
