import type { SheetData } from "read-excel-file/browser";
import { AppError, normalize } from "./domain";
import { chatTimestamp } from "./pin-dates";

export function sheetPins([header, ...rows]: SheetData) {
  const names = (header ?? []).map((cell) =>
    normalize(String(cell ?? "")).replace(/[^a-z0-9]/g, ""),
  );
  const pin = names.findIndex((name) =>
    ["pinn", "pinno", "pinnumero", "pin"].includes(name),
  );
  const text = names.indexOf("textocompleto");
  const date = names.indexOf("fecha");
  const sent = names.indexOf("fechaenviochat");
  if (pin < 0 || text < 0 || date < 0)
    throw new AppError(
      "La primera hoja debe incluir Pin N°, Texto Completo y FECHA.",
    );
  return rows
    .filter((row) => row.some((cell) => cell != null && cell !== ""))
    .map((row) => {
      const fields: Record<string, string> = Object.create(null);
      for (const [i, column] of header.entries()) {
        const value = row[i];
        if ([pin, text, sent].includes(i) || !column || value == null) continue;
        fields[String(column).trim()] =
          value instanceof Date
            ? value.toISOString().slice(0, 10)
            : String(value);
      }
      const chat = row[sent];
      return {
        pin_numero: row[pin],
        texto_completo: row[text],
        fecha_chat:
          chat instanceof Date
            ? chat.toISOString().slice(0, 19)
            : chatTimestamp(String(chat ?? "")),
        campos: fields,
      };
    });
}
