import {
  AppError,
  COMPONENTS,
  currentComponent,
  RECORD_TYPES,
  MUNICIPALITIES,
  activityMunicipalities,
  COUNCIL,
  normalize,
  parseBulletin,
  validateActivity,
  type ActivityInput,
  type Component,
  type RecordType,
} from "./domain";

import { importJson } from "./import-json";
import { activityDates, chatTimestamp } from "./pin-dates";
const clean = (text: string) =>
  normalize(text)
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
function locations(place: string, activity: string) {
  const candidates = (text: string) => {
    const value = clean(text);
    return MUNICIPALITIES.filter((name) => {
      if (name === "Nariño") return /\bmunicipio de narino\b/.test(value);
      return (" " + value + " ").includes(" " + clean(name) + " ");
    });
  };
  const named = place.match(/municipios?\s+(?:de\s+)?([\s\S]+)/i);
  const places = candidates(named?.[0] || place);
  const extra = parseBulletin(activity).municipalities?.filter(
    (name) =>
      name !== "Nariño" || clean(activity).includes("municipio de narino"),
  );
  return [
    ...new Set([
      ...(places.length ? places : candidates(activity)),
      ...(extra || []),
    ]),
  ];
}

const header = /\bPIN\s+INFORMATIVO\b[ \t*:#º°.-]*(?:N[°ºo.]*[ \t]*)?(\d+)?/i;
function messages(input: string): unknown[] {
  const text = input.trim();
  if (text.startsWith("{") || /^\[\s*[{\]]/.test(text)) {
    return importJson(text);
  }
  // Remove WhatsApp timestamps and senders before identifying report boundaries.
  const chunks = text.split(
    /^\s*\[?\d{1,4}[/.\-]\d{1,2}[/.\-]\d{2,4},?\s+\d{1,2}:\d{2}[^\n]*?(?:\]| - )\s*[^:\n]+:\s*/gm,
  );
  return chunks
    .flatMap((chunk) =>
      chunk.split(/(?=^[^\p{L}\d\n]*PIN\s+INFORMATIVO\b)/gimu),
    )
    .filter((chunk) => header.test(chunk))
    .map((texto_completo) => ({ texto_completo }));
}

export async function parsePins(input: string) {
  const rows = messages(input);
  if (!rows.length || rows.length > 200)
    throw new AppError("Selecciona de 1 a 200 reportes PIN INFORMATIVO.");
  return Promise.all(
    rows.map(async (row, i) => {
      const item = row as {
        texto_completo?: string;
        pin_numero?: unknown;
        fecha_chat?: string;
        campos?: Record<string, unknown>;
      };
      const source = typeof row === "string" ? row : item?.texto_completo;
      // Some structured exports lose the first letter of the heading.
      const raw =
        typeof source === "string" && item.pin_numero
          ? source.replace(/^IN INFORMATIVO\b/i, "PIN INFORMATIVO")
          : source;
      if (typeof raw !== "string" || !header.test(raw))
        throw new AppError(
          "Registro " + (i + 1) + " sin texto PIN INFORMATIVO.",
        );
      const number = String(
        item.pin_numero ?? raw.match(header)?.[1] ?? "",
      ).trim();
      const fields: Record<string, string> = Object.create(null);
      const labels =
        /^[^\p{L}\d\n]*(FECHA|HORA|LUGAR|MUNICIPIOS?|POBLACI[ÓO]N IMPACTADA|ACTIVIDAD|RESULTADOS?|OBJETIVOS?|PARTICIPANTES|NOVEDADES|META[^:\n]*)[*\s]*:[* \t]*/gimu;
      const matches = [...raw.matchAll(labels)];
      matches.forEach((m, j) => {
        fields[clean(m[1])] = raw
          .slice(m.index + m[0].length, matches[j + 1]?.index)
          .trim();
      });
      for (const [k, v] of Object.entries(item.campos || {})) {
        if (typeof v === "string" && v.trim()) fields[clean(k)] = v.trim();
      }
      const activity = fields.actividad || "";
      const place = fields.lugar || "";
      const assigned = fields.municipios || fields.municipio;
      const municipalities = assigned
        ? assigned
            .split(/[,;]/)
            .map((s) => s.trim())
            .filter(Boolean)
            .map(
              (name) =>
                MUNICIPALITIES.find((m) => clean(m) === clean(name)) || name,
            )
        : locations(place, activity);
      const hints = parseBulletin(raw);
      const program: Component | "" = fields.componente
        ? COMPONENTS.find(
            (c) => clean(c) === clean(currentComponent(fields.componente)),
          ) || ""
        : hints.program || "";
      const goal = Object.entries(fields).find(
        ([name]) => name.startsWith("meta") && name.includes("piscc"),
      )?.[1];
      const title = activity.replace(/\s+/g, " ");
      const results = fields.resultados || fields.resultado;
      const dates = activityDates(fields.fecha || "");
      const period =
        fields["periodo original"] || (dates.length > 1 ? fields.fecha : "");
      const sourceNumber = raw.match(header)?.[1];
      const chatDate =
        typeof item.fecha_chat === "string"
          ? chatTimestamp(item.fecha_chat)
          : "";
      const summary =
        results && title.length > 200
          ? activity + "\n\nResultados: " + results
          : results || activity;
      const population = fields["poblacion impactada"] || "";
      const count = population.match(
        /^([\d.]+)\s+(?:nna|personas|ciudadanos|beneficiarios|estudiantes)\b/i,
      );
      const hash = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(clean(raw.slice(raw.search(header)))),
      );
      const pinHash = Array.from(new Uint8Array(hash), (b) =>
        b.toString(16).padStart(2, "0"),
      ).join("");
      return {
        raw,
        number,
        place,
        dateLabel: period || fields.fecha || "",
        period,
        chatDate,
        sourceNumber,
        population,
        selected: true,
        draft: {
          pinHash,
          pinNumber: number,
          pinSentAt: chatDate || undefined,
          title:
            title.length > 200
              ? title.slice(0, 199).replace(/\s+\S*$/, "") + "…"
              : title,
          date: dates[0] || "",
          program,
          recordType:
            RECORD_TYPES.find(
              (type) =>
                type !== COUNCIL &&
                clean(type) ===
                  clean(fields["tipo de registro"] || fields.tipo || ""),
            ) ??
            ((/^mesas? de trabajo\b/i.test(clean(activity))
              ? "Mesa de trabajo"
              : /^operativo\b/i.test(activity)
                ? "Operativo"
                : /^feria\b/i.test(activity)
                  ? "Feria"
                  : "Actividad") as RecordType),
          municipalities,
          objective: fields.objetivo || fields.objetivos || "",
          summary:
            period && summary
              ? "Período: " + period + "\n\n" + summary
              : summary,
          people: count ? Number(count[1].replace(/\./g, "")) : null,
          families: hints.families ?? 0,
          weaponsSeized: hints.weaponsSeized ?? 0,
          weaponsVoluntary: hints.weaponsVoluntary ?? 0,
          pisccGoal: goal || "",
          latitude: hints.latitude ?? null,
          longitude: hints.longitude ?? null,
        },
      };
    }),
  );
}
export type PinRow = Awaited<ReturnType<typeof parsePins>>[number];

export function validatePin(input: unknown) {
  const activity = validateActivity(input);
  if (activity.recordType === COUNCIL)
    throw new AppError(
      "Registra el consejo por fecha y territorio, sin adjuntar un PIN.",
    );
  if (activity.date === null) throw new AppError("El PIN requiere una fecha.");
  const { pinHash, pinNumber } = input as ActivityInput;
  if (
    typeof pinHash !== "string" ||
    !/^[a-f0-9]{64}$/.test(pinHash) ||
    typeof pinNumber !== "string" ||
    !/^\d{0,12}$/.test(pinNumber)
  )
    throw new AppError("Identificador de PIN no válido.");
  const { pinSentAt } = input as ActivityInput;
  if (
    pinSentAt !== undefined &&
    (typeof pinSentAt !== "string" ||
      !pinSentAt ||
      chatTimestamp(pinSentAt) !== pinSentAt)
  )
    throw new AppError("Fecha de envío de PIN no válida.");
  return { ...activity, pinHash, pinNumber, pinSentAt };
}

// Use both the original message and the reviewed activity, including legacy entries.
export function duplicateChecker(existing: ActivityInput[]) {
  const keys = new Set<string>();
  function add(row: ActivityInput) {
    const key = JSON.stringify([
      row.date,
      row.recordType === COUNCIL
        ? [COUNCIL, row.councilScope]
        : clean(row.title),
      activityMunicipalities(row).sort(),
    ]);
    const duplicate = keys.has(key) || !!(row.pinHash && keys.has(row.pinHash));
    keys.add(key);
    if (row.pinHash) keys.add(row.pinHash);
    return duplicate;
  }
  existing.forEach(add);
  return add;
}
