export const PROGRAMS = [
  "Cultivos para la Paz",
  "Banco de Alimentos",
  "Acción Unificada",
] as const;
export const COMPONENTS = [
  "Observatorio",
  "Banco de Alimentos",
  "Cultivos para la Paz",
  "Acción Unificada",
] as const;
export type Component = (typeof COMPONENTS)[number];
export type Program = Component;

// Keep old templates and uploads usable after the component merger.
export function currentComponent(name: string) {
  return name.trim().toUpperCase() === "PISCC" ? "Acción Unificada" : name;
}
export const COUNCIL = "Consejo de seguridad";
export const COUNCIL_SCOPES = [
  "Municipal",
  "Departamental",
  "Cordillera",
] as const;
export type CouncilScope = (typeof COUNCIL_SCOPES)[number];
export const CORDILLERA = [
  "Taminango",
  "El Rosario",
  "Leiva",
  "Policarpa",
  "Cumbitara",
];
export const RECORD_TYPES = [
  "Actividad",
  "Operativo",
  "Feria",
  "Mesa de trabajo",
  COUNCIL,
  "Noticia",
] as const;
export type RecordType = (typeof RECORD_TYPES)[number];
export const MUNICIPALITIES = [
  "Albán",
  "Aldana",
  "Ancuya",
  "Arboleda",
  "Barbacoas",
  "Belén",
  "Buesaco",
  "Chachagüí",
  "Colón",
  "Consacá",
  "Contadero",
  "Córdoba",
  "Cuaspud",
  "Cumbal",
  "Cumbitara",
  "El Charco",
  "El Peñol",
  "El Rosario",
  "El Tablón de Gómez",
  "El Tambo",
  "Francisco Pizarro",
  "Funes",
  "Guachucal",
  "Guaitarilla",
  "Gualmatán",
  "Iles",
  "Imués",
  "Ipiales",
  "La Cruz",
  "La Florida",
  "La Llanada",
  "La Tola",
  "La Unión",
  "Leiva",
  "Linares",
  "Los Andes",
  "Magüí",
  "Mallama",
  "Mosquera",
  "Nariño",
  "Olaya Herrera",
  "Ospina",
  "Policarpa",
  "Potosí",
  "Providencia",
  "Puerres",
  "Pupiales",
  "Ricaurte",
  "Roberto Payán",
  "Samaniego",
  "San Bernardo",
  "San Lorenzo",
  "San Pablo",
  "San Pedro de Cartago",
  "Sandoná",
  "Santa Bárbara",
  "Santacruz",
  "Sapuyes",
  "Taminango",
  "Tangua",
  "Tumaco",
  "Túquerres",
  "Yacuanquer",
  "Pasto",
] as const;
export const ACCOUNT_ROLES = [
  "Administrador",
  "Editor",
  "Consulta",
  "Observatorio",
  "Lector de Observatorio",
] as const;
export type AccountRole = (typeof ACCOUNT_ROLES)[number];
export type Role = AccountRole | "Invitado";
export function isAccountRole(value: unknown): value is AccountRole {
  return ACCOUNT_ROLES.some((role) => role === value);
}
export function canViewRestrictedObservatory(role: Role) {
  return role === "Administrador" || role === "Lector de Observatorio";
}
export function canViewComponent(role: Role, component: string | null) {
  return component !== "Observatorio" || canViewRestrictedObservatory(role);
}
export function requireComponentAccess(role: Role, component: string | null) {
  if (!canViewComponent(role, component))
    throw new AppError("Acceso restringido.", 403);
}
export function canEditContent(role: Role) {
  return role === "Administrador" || role === "Editor";
}
export type Identity = {
  id: number;
  name: string;
  role: Role;
  username?: string;
};
export type ActivityInput = {
  xUrl?: string;
  pinHash?: string;
  pinNumber?: string;
  pinSentAt?: string;
  recordType?: RecordType;
  title: string;
  date: string | null;
  municipality: string;
  municipalities?: string[];
  program: Program | "";
  councilScope?: CouncilScope;
  latitude: number | null;
  longitude: number | null;
  people: number | null;
  families: number;
  weaponsSeized: number;
  weaponsVoluntary: number;
  objective: string;
  summary: string;
  pisccGoal: string;
  budgetApproved: number;
  budgetExecuted: number;
};
export type Activity = ActivityInput & {
  id: number;
  createdAt: string;
  updatedAt: string;
  author: string;
};
const PERIODIC_BULLETINS = [
  "Boletín diario",
  "Boletín semanal",
  "Boletín mensual",
] as const;
export const PUBLICATION_TYPES = [
  ...PERIODIC_BULLETINS,
  "Boletín de investigación",
  "Boletín temático",
  "Otros productos",
] as const;

export type Asset = {
  id: string;
  kind:
    | "evidencia"
    | "diapositiva"
    | "mapa-influencia"
    | "documento"
    | "publicacion"
    | "comunicacion";
  title: string;
  caption: string;
  municipality: string;
  program: string;
  activityId: number | null;
  filename: string;
  createdAt: string;
  uploadId?: string;
  linkPreview?: boolean;
  publicationType?: string;
  publicationDate?: string;
  url?: string;
};
export const recordTypeOf = (
  activity: Pick<ActivityInput, "recordType">,
): RecordType => activity.recordType ?? "Actividad";
export function activityMunicipalities(
  activity: Pick<ActivityInput, "municipality" | "municipalities">,
): string[] {
  return activity.municipalities?.length
    ? [...new Set(activity.municipalities)]
    : activity.municipality
      ? [activity.municipality]
      : [];
}
export function newestActivityFirst(a: Activity, b: Activity) {
  return (b.date ?? "").localeCompare(a.date ?? "") || b.id - a.id;
}
export function territoryLabel(a: ActivityInput) {
  return activityMunicipalities(a).join(", ") || a.councilScope || "";
}
export function councilTitle(
  scope: CouncilScope,
  municipalities: readonly string[],
) {
  if (scope === "Departamental") return COUNCIL + " departamental";
  if (!municipalities.length) return COUNCIL;
  if (scope === "Cordillera")
    return COUNCIL + " Cordillera - " + municipalities[0];
  return COUNCIL + " " + new Intl.ListFormat("es-CO").format(municipalities);
}
export function activityMetrics(
  activities: readonly Activity[],
  municipality = "",
) {
  const records = activities.filter(
    (a) =>
      recordTypeOf(a) !== "Noticia" &&
      (!municipality || activityMunicipalities(a).includes(municipality)),
  );
  // One regional session has a separate record for each municipality of the Cordillera.
  const councils = records.filter((a) => a.recordType === COUNCIL);
  const regional = councils.filter(
    (a) => a.councilScope === "Cordillera" && a.date !== null,
  );
  const councilCount =
    councils.length -
    regional.length +
    new Set(regional.map((a) => a.date)).size;
  const withResults = records.filter((a) => recordTypeOf(a) !== COUNCIL);
  const local = municipality
    ? withResults.filter((a) => activityMunicipalities(a).length === 1)
    : withResults;
  const knownPeople = local.filter((a) => a.people !== null);
  return {
    councilCount,
    activityCount: withResults.length + councilCount,
    municipalityCount: new Set(
      records
        .flatMap(activityMunicipalities)
        .filter((m) => !municipality || m === municipality),
    ).size,
    people: knownPeople.length
      ? knownPeople.reduce((n, a) => n + (a.people ?? 0), 0)
      : withResults.length
        ? null
        : 0,
    families: local.length
      ? local.reduce((n, a) => n + a.families, 0)
      : withResults.length
        ? null
        : 0,
    weapons: local.length
      ? local.reduce((n, a) => n + a.weaponsSeized + a.weaponsVoluntary, 0)
      : withResults.length
        ? null
        : 0,
    unknownPeopleCount: local.filter((a) => a.people === null).length,
    sharedResultCount: municipality ? withResults.length - local.length : 0,
  };
}
export function hasLocation(
  activity: Activity,
): activity is Activity & { latitude: number; longitude: number } {
  return (
    typeof activity.latitude === "number" &&
    Number.isFinite(activity.latitude) &&
    typeof activity.longitude === "number" &&
    Number.isFinite(activity.longitude)
  );
}
export function assetComponent(
  asset: Pick<Asset, "kind" | "program" | "activityId">,
  activities: readonly Pick<Activity, "id" | "program">[] = [],
): Component | null {
  const assigned = COMPONENTS.find(
    (name) => name === currentComponent(asset.program || ""),
  );
  if (assigned) return assigned;
  const linked = activities.find(
    (activity) => activity.id === asset.activityId,
  );
  if (linked) return linked.program || null;
  // The existing bulletin library belonged to Observatorio before components.
  return asset.kind === "publicacion" ? "Observatorio" : null;
}
// Department-wide reported totals, without a per-activity breakdown.
export const INSTITUTIONAL_TOTALS = {
  families: 7831,
  schools: 15,
  securityInvestment: 7_072_321_869,
} as const;
export const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export function parseBulletin(text: string): Partial<ActivityInput> {
  const t = normalize(text);
  const result: Partial<ActivityInput> = { summary: text.slice(0, 8000) };
  const municipalities = [...MUNICIPALITIES].sort(
    (a, b) => b.length - a.length,
  );
  const explicit = municipalities.find((m) =>
    new RegExp(
      "(?:municipio(?: de)?|lugar|localidad)[:\\s]+" + normalize(m) + "\\b",
    ).test(t),
  );
  const matches = municipalities.filter((m) =>
    new RegExp("\\b" + normalize(m) + "\\b").test(t),
  );
  const found = explicit || (matches.length === 1 ? matches[0] : undefined);
  if (found) result.municipality = found;
  const multiple = t.match(/\bmunicipios\s+(?:de\s*)?:?\s*([^.;\n]+)/);
  if (multiple) {
    const named = municipalities
      .filter((m) => new RegExp("\\b" + normalize(m) + "\\b").test(multiple[1]))
      .sort(
        (a, b) =>
          multiple[1].indexOf(normalize(a)) - multiple[1].indexOf(normalize(b)),
      );
    if (named.length > 1) {
      result.municipalities = named;
      result.municipality = named[0];
    }
  }
  const program = PROGRAMS.find((p) => t.includes(normalize(p)));
  if (program) result.program = program;
  else if (/\bpiscc\b/.test(t)) result.program = "Acción Unificada";
  if (/\bmesas? de trabajo\b/.test(t)) result.recordType = "Mesa de trabajo";
  const iso = text.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  const local = text.match(/\b(\d{2})\/(\d{2})\/(20\d{2})\b/);
  if (iso) result.date = iso[0];
  else if (local) result.date = local[3] + "-" + local[2] + "-" + local[1];
  const coords = text.match(
    /(?:coordenadas?|ubicacion|ubicación)\s*:?\s*(-?\d{1,2}\.\d+)\s*[,;]\s*(-?\d{1,3}\.\d+)/i,
  );
  if (coords) {
    result.latitude = Number(coords[1]);
    result.longitude = Number(coords[2]);
  }
  for (const [field, pattern] of [
    ["people", /(\d[\d.]*)\s*(?:personas|ciudadanos|beneficiarios)/],
    ["families", /(\d[\d.]*)\s*familias/],
    ["weaponsSeized", /(\d+)\s*armas?\s*incautadas?/],
    ["weaponsVoluntary", /(\d+)\s*armas?\s*(?:entregadas?|voluntarias?)/],
  ] as const) {
    const match = t.match(pattern);
    if (match) result[field] = Number(match[1].replace(/\./g, ""));
  }
  return result;
}
export class AppError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export function textField(
  v: unknown,
  label: string,
  max = 300,
  min = 1,
): string {
  if (typeof v !== "string" || v.trim().length < min || v.trim().length > max)
    throw new AppError(label + ": longitud no válida.");
  return v.trim();
}
export const X_ACCOUNT = "AndresPB1981";
export const X_HASHTAG = "#LaPrimeraAlDía";
export function xPostUrl(value: unknown) {
  const link = textField(value, "Enlace de X", 1000);
  const match = link.match(
    /^https:\/\/(?:(?:www|mobile)\.)?(?:x|twitter)\.com\/([a-z0-9_]+)\/status\/([1-9]\d{0,19})(?:\/(?:photo|video)\/\d+)?\/?(?:[?#].*)?$/i,
  );
  if (!match || match[1].toLowerCase() !== X_ACCOUNT.toLowerCase())
    throw new AppError(
      "Pega el enlace de una publicación de @" + X_ACCOUNT + " en X.",
    );
  return "https://x.com/" + X_ACCOUNT + "/status/" + match[2];
}
function validateMunicipalities(input: unknown): string[] {
  if (
    !Array.isArray(input) ||
    !input.length ||
    input.length > MUNICIPALITIES.length
  )
    throw new AppError("Selecciona de 1 a 64 municipios de Nariño.");
  const members = [
    ...new Set(input.map((m) => textField(m, "Municipio", 100))),
  ];
  if (members.some((m) => !MUNICIPALITIES.some((known) => known === m)))
    throw new AppError("Selecciona municipios válidos de Nariño.");
  return members;
}
export function validateActivity(value: unknown): ActivityInput {
  if (!value || typeof value !== "object")
    throw new AppError("La jornada no es válida.");
  const a = value as Record<string, unknown>;
  const recordType = a.recordType === undefined ? "Actividad" : a.recordType;
  if (!RECORD_TYPES.some((type) => type === recordType))
    throw new AppError("Tipo de registro no válido.");
  if (a.xUrl !== undefined && recordType !== "Noticia")
    throw new AppError("Solo una noticia puede incluir una fuente de X.");
  const num = (k: string, max: number, integer = true) => {
    const n = a[k];
    if (
      typeof n !== "number" ||
      !Number.isFinite(n) ||
      n < 0 ||
      n > max ||
      (integer && !Number.isSafeInteger(n))
    )
      throw new AppError(k + ": valor no válido.");
    return n;
  };
  const date =
    a.date === null && (recordType === COUNCIL || recordType === "Actividad")
      ? null
      : textField(a.date, "Fecha", 10);
  if (
    date !== null &&
    (!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date)
  )
    throw new AppError("Fecha no válida.");
  // Build council data only from controlled fields. Never persist free text from a report.
  if (recordType === COUNCIL) {
    const scope = a.councilScope ?? "Municipal";
    if (
      scope !== "Municipal" &&
      scope !== "Departamental" &&
      scope !== "Cordillera"
    )
      throw new AppError("Selecciona el alcance del consejo.");
    let members: string[] = [];
    if (scope !== "Departamental") {
      const selected =
        a.municipalities ?? (a.municipality ? [a.municipality] : []);
      members = validateMunicipalities(selected);
      if (
        scope === "Cordillera" &&
        (members.length !== 1 || !CORDILLERA.includes(members[0]))
      )
        throw new AppError(
          "Selecciona un solo municipio de la Cordillera por consejo.",
        );
    }
    return {
      recordType,
      councilScope: scope,
      date,
      title: councilTitle(scope, members),
      municipality: members[0] ?? "",
      municipalities: members,
      program: "",
      latitude: null,
      longitude: null,
      people: null,
      families: 0,
      weaponsSeized: 0,
      weaponsVoluntary: 0,
      objective: "",
      summary: "",
      pisccGoal: "",
      budgetApproved: 0,
      budgetExecuted: 0,
    };
  }
  const municipalities =
    a.municipalities === undefined
      ? undefined
      : validateMunicipalities(a.municipalities);
  const municipality =
    municipalities?.[0] ?? textField(a.municipality, "Municipio");
  if (!MUNICIPALITIES.some((m) => m === municipality))
    throw new AppError("Selecciona un municipio de Nariño.");
  const program = currentComponent(textField(a.program, "Programa")) as Program;
  if (!COMPONENTS.includes(program))
    throw new AppError("Componente no válido.");
  const withoutCoordinates = a.latitude == null && a.longitude == null;
  if (
    !withoutCoordinates &&
    (typeof a.latitude !== "number" ||
      typeof a.longitude !== "number" ||
      !Number.isFinite(a.latitude) ||
      !Number.isFinite(a.longitude) ||
      a.latitude < 0 ||
      a.latitude > 3.5 ||
      a.longitude < -79.5 ||
      a.longitude > -75.5)
  )
    throw new AppError(
      "Completa ambas coordenadas de referencia o deja ambas vacías. Si las registras, deben estar en el entorno de Nariño (latitud 0 a 3,5; longitud −79,5 a −75,5).",
    );
  // Legacy values remain readable; new journeys no longer require budget fields.
  const budgetApproved =
      a.budgetApproved === undefined ? 0 : num("budgetApproved", 1e14, false),
    budgetExecuted =
      a.budgetExecuted === undefined ? 0 : num("budgetExecuted", 1e14, false);
  if (budgetExecuted > budgetApproved)
    throw new AppError(
      "La ejecución no puede superar el presupuesto aprobado.",
    );
  return {
    recordType: recordType as RecordType,
    ...(a.xUrl !== undefined ? { xUrl: xPostUrl(a.xUrl) } : {}),
    title: textField(a.title, "Título", 200),
    date,
    municipality,
    ...(municipalities ? { municipalities } : {}),
    program,
    latitude: withoutCoordinates ? null : (a.latitude as number),
    longitude: withoutCoordinates ? null : (a.longitude as number),
    people: a.people === null ? null : num("people", 1e8),
    families: num("families", 1e8),
    weaponsSeized: num("weaponsSeized", 1e7),
    weaponsVoluntary: num("weaponsVoluntary", 1e7),
    objective: textField(a.objective, "Objetivo", 4000),
    summary: textField(a.summary, "Resumen", 8000),
    pisccGoal: textField(a.pisccGoal ?? "", "Meta PISCC", 1000, 0),
    budgetApproved,
    budgetExecuted,
  };
}

export function passwordField(value: unknown): string {
  if (typeof value !== "string" || value.length < 1 || value.length > 128)
    throw new AppError("Contraseña no válida.");
  return value;
}

export function bulletinTitle(
  program: string,
  section?: string,
  date?: string,
) {
  if (program !== "Observatorio" || !section) return null;
  const type = PERIODIC_BULLETINS.find(
    (t) => normalize(t) === normalize(section),
  );
  if (!type) return null;
  return (
    type + " - " + (date ? date.split("-").reverse().join("/") : "DD/MM/AAAA")
  );
}

export function publicationMetadata(
  value: {
    publicationType: unknown;
    publicationDate: unknown;
  },
  sections: readonly string[] = PUBLICATION_TYPES,
) {
  const publicationType = textField(
    value.publicationType,
    "Tipo de publicación",
    80,
  );
  if (!sections.includes(publicationType))
    throw new AppError("Tipo de publicación no válido.");
  return {
    publicationType,
    publicationDate: validatePublicationDate(value.publicationDate),
  };
}

export function validatePublicationDate(value: unknown) {
  const publicationDate = textField(value, "Fecha de publicación", 10);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(publicationDate) ||
    !Number.isFinite(Date.parse(publicationDate)) ||
    new Date(publicationDate).toISOString().slice(0, 10) !== publicationDate
  )
    throw new AppError("Fecha de publicación no válida.");
  return publicationDate;
}
