import { normalize } from "./domain";

const months =
  "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(
    " ",
  );
const pad = (n: number) => String(n).padStart(2, "0");

// Calendar dates, independent of the browser's locale and time zone.
function calendar(year: number, month: number, day: number) {
  const date = year + "-" + pad(month) + "-" + pad(day);
  return year >= 1900 &&
    year <= 9999 &&
    Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().slice(0, 10) === date
    ? date
    : "";
}

export function activityDates(text: string): string[] {
  if (text.length > 100) return [];
  const value = normalize(text).trim().replace(/\.$/, "");
  const iso = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[Tt ]\d\d:.*)?$/);
  if (iso) return [calendar(+iso[1], +iso[2], +iso[3])].filter(Boolean);
  const local = value.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (local) return [calendar(+local[3], +local[2], +local[1])].filter(Boolean);
  const spanish = value.match(
    /^([\d,\s]+(?:y\s*\d{1,2})?),?\s+(?:de\s+)?([a-z]+)\s+(?:del?\s+)?(\d{4})$/,
  );
  if (!spanish) return [];
  const month = months.indexOf(spanish[2]) + 1;
  const days = spanish[1]
    .split(/[,y]/)
    .map((s) => s.trim())
    .filter(Boolean);
  const dates = days.map((d) => calendar(+spanish[3], month, Number(d)));
  return dates.every(Boolean) ? dates : [];
}

// WhatsApp export uses M/D/YY, unlike the activity field (D/M/YYYY).
export function chatTimestamp(text: string) {
  const iso = text.match(/^(\d{4}-\d\d-\d\d)T(\d\d:\d\d:\d\d)$/);
  if (
    iso &&
    activityDates(iso[1]).length &&
    /^([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(iso[2])
  )
    return text;
  const parts = text
    .trim()
    .match(
      /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4}),?\s+(\d{1,2}):([0-5]\d)(?::([0-5]\d))?\s*(AM|PM)?$/i,
    );
  if (!parts) return "";
  const [, m, d, y, h, min, sec = "00", suffix] = parts;
  const date = calendar(
    y.length === 2 ? 2000 + Number(y) : Number(y),
    Number(m),
    Number(d),
  );
  if (!date || (suffix ? +h < 1 || +h > 12 : +h > 23)) return "";
  const hour = suffix
    ? (+h % 12) + (suffix.toUpperCase() === "PM" ? 12 : 0)
    : +h;
  return date + "T" + pad(hour) + ":" + min + ":" + sec;
}
