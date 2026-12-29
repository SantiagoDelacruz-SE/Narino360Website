import { test, expect } from "@playwright/test";
import sharp from "sharp";
import { pdfFixture } from "./pdf-fixture";
import { impactFixture } from "./impact-fixture";
test("Funcionario registra jornada, carga evidencias y usa el carrusel", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await expect(page).toHaveURL(/acceso/);
  await page.getByLabel("Usuario", { exact: true }).fill("admin-prueba");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("Clave-Solo-Pruebas-2026");
  await page.getByRole("button", { name: "Ingresar al observatorio" }).click();
  await expect(
    page.getByRole("heading", {
      name: "Observatorio de Paz, Seguridad y Convivencia",
      exact: true,
    }),
  ).toBeVisible();
  const sidebar = page.locator(".sidebar");
  await expect(sidebar).not.toContainText("Información para construir");
  await expect(sidebar.getByText("Auditoría de accesos")).toBeVisible();
  await expect(sidebar.getByText("Mi cuenta y acceso")).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("dashboard-empty.png"),
    fullPage: true,
    animations: "disabled",
  });
  await page
    .getByRole("button", { name: "Nueva jornada", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByLabel("Título del registro")
    .fill("Encuentro comunitario de prueba");
  await dialog.getByLabel("Fecha", { exact: true }).fill("2026-10-15");
  await dialog
    .getByRole("combobox", { name: "Municipio", exact: true })
    .selectOption("Pasto");
  await dialog
    .getByRole("combobox", { name: "Componente", exact: true })
    .selectOption("Acción Unificada");
  await dialog.getByLabel("Latitud").fill("1.2136");
  await dialog.getByLabel("Longitud").fill("-77.2811");
  await dialog.getByLabel("Personas beneficiadas").fill("125");
  await dialog.getByLabel("Familias beneficiadas").fill("30");
  await dialog.getByLabel("Armas incautadas").fill("2");
  await dialog.getByLabel("Armas entregadas voluntariamente").fill("3");
  await dialog
    .getByLabel("Objetivo", { exact: true })
    .fill("Fortalecer la convivencia y el diálogo comunitario");
  await dialog
    .getByLabel("Resumen operativo y resultados")
    .fill("Jornada de desarme, convivencia y participación de jóvenes.");
  await expect(dialog.getByLabel("Presupuesto aprobado")).toHaveCount(0);
  await expect(dialog.getByLabel("Presupuesto ejecutado")).toHaveCount(0);
  await dialog
    .getByRole("button", { name: "Registrar jornada", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "Encuentro comunitario de prueba",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.locator(".territory-marker")).toBeVisible();
  await page
    .getByRole("button", { name: "Comunicación estratégica", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Mural de evidencias", exact: true })
    .click();
  await page.getByRole("button", { name: "Cargar fotografías" }).click();
  await dialog
    .getByLabel("Título", { exact: true })
    .fill("Evidencia de prueba");
  const png = await sharp({
    create: { width: 640, height: 360, channels: 3, background: "#367d59" },
  })
    .png()
    .toBuffer();
  await dialog.locator('input[type="file"]').setInputFiles({
    name: "evidencia.png",
    mimeType: "image/png",
    buffer: png,
  });
  await dialog
    .getByRole("button", { name: "Cargar archivos", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Evidencia de prueba" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Ver en alta definición" }).click();
  await expect(dialog.locator("img")).toBeVisible();
  await dialog.getByRole("button", { name: "Cerrar", exact: true }).click();
  await page
    .getByRole("button", { name: "Comunicación estratégica", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Presentación estratégica", exact: true })
    .click();
  await expect(
    page.getByText("Estas son plantillas de orientación", { exact: false }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Cargar diapositivas" }).click();
  await dialog
    .getByLabel("Título", { exact: true })
    .fill("Presentación de prueba");
  await dialog.locator('input[type="file"]').setInputFiles([
    { name: "uno.png", mimeType: "image/png", buffer: png },
    { name: "dos.png", mimeType: "image/png", buffer: png },
  ]);
  await dialog
    .getByRole("button", { name: "Cargar archivos", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  await expect(page.locator(".slide-counter")).toHaveText("1 / 2");
  await page.getByRole("button", { name: "Diapositiva siguiente" }).click();
  await expect(page.locator(".slide-counter")).toHaveText("2 / 2");
  await page.getByRole("button", { name: "Mover antes" }).click();
  await expect(page.locator(".slide-counter")).toHaveText("1 / 2");
  await page.locator(".presentation-viewer").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".slide-counter")).toHaveText("2 / 2");
  await expect(
    page.getByRole("button", { name: "Control presupuestal", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Analítica textual", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Jornadas y actividades", exact: true })
    .click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar datos" }).click();
  expect((await download).suggestedFilename()).toBe("narino360-jornadas.csv");
  await page
    .getByRole("button", { name: "Auditoría de accesos", exact: true })
    .click();
  await expect(
    page.getByText("jornadas.creadas", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Vista general", exact: true })
    .click();
  await page.screenshot({
    path: testInfo.outputPath("dashboard-desktop.png"),
    fullPage: true,
    animations: "disabled",
  });
  expect(errors).toEqual([]);
});
test("Invitado consulta desde móvil sin opciones de escritura", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/acceso");
  await page.getByRole("button", { name: "Invitado", exact: true }).click();
  await page.getByLabel("Nombre", { exact: true }).fill("María");
  await page.getByLabel("Apellido", { exact: true }).fill("Prueba");
  await page.getByLabel("Entidad u organización").fill("Entidad invitada");
  await page.getByLabel("Cargo o vínculo").fill("Analista");
  await page
    .getByRole("button", { name: "Registrar ingreso y continuar" })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Observatorio de Paz, Seguridad y Convivencia",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Nueva jornada", exact: true }),
  ).toHaveCount(0);
  await expect(page.locator(".leaflet-map")).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("dashboard-mobile.png"),
    fullPage: true,
    animations: "disabled",
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Abrir navegación" }).click();
  const sidebar = page.locator(".sidebar.open");
  await expect(sidebar.getByText("Mi cuenta y acceso")).toBeVisible();
  await expect(sidebar).not.toContainText("Información para construir");
  await expect(sidebar.getByText("Auditoría de accesos")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Comunicación estratégica", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Mural de evidencias", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "El territorio, en imágenes" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Cargar fotografías" }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Cerrar sesión", exact: true })
    .click();
  await expect(page).toHaveURL(/acceso/);
  expect(errors).toEqual([]);
});

test("Observatorio permite publicar, filtrar, descargar y eliminar boletines", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/acceso");
  await page.getByLabel("Usuario", { exact: true }).fill("admin-prueba");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("Clave-Solo-Pruebas-2026");
  await page.getByRole("button", { name: "Ingresar al observatorio" }).click();
  await page.getByRole("button", { name: "Componentes", exact: true }).click();
  await page
    .getByRole("button", { name: "Abrir componente Observatorio", exact: true })
    .click();
  await expect(page.getByRole("tab")).toHaveText(["Resumen", "Delitos"]);
  await expect(page.locator(".component-summary article")).toHaveCount(0);
  await page.getByText("Más opciones", { exact: true }).click();
  await expect(page.locator(".heading-actions")).toBeHidden();
  for (const item of [
    {
      title: "Boletín semanal - 05/11/2026",
      type: "Boletín semanal",
      date: "2026-11-05",
    },
    {
      title: "Boletín mensual - 01/11/2026",
      type: "Boletín mensual",
      date: "2026-11-01",
    },
  ]) {
    await page
      .getByRole("button", { name: "Cargar publicación", exact: true })
      .click();
    const dialog = page.getByRole("dialog");

    await dialog
      .getByLabel("Descripción o fuente")
      .fill("Publicación de prueba del observatorio");
    await dialog
      .getByRole("combobox", { name: "Tipo de publicación", exact: true })
      .selectOption(item.type);
    await dialog
      .getByLabel("Fecha de publicación", { exact: true })
      .fill(item.date);
    const title = dialog.getByLabel("Título", { exact: true });
    await expect(title).toHaveValue(item.title);
    await expect(title).not.toBeEditable();
    await dialog.locator('input[type="file"]').setInputFiles({
      name: "boletin.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n% Producto de prueba\n%%EOF"),
    });
    await dialog
      .getByRole("button", { name: "Cargar archivos", exact: true })
      .click();
    await expect(dialog).not.toBeVisible();
  }
  await expect(page.locator(".publication-card")).toHaveCount(2);
  await expect(page.locator(".publication-category")).toHaveCount(2);
  await page
    .locator(".publication-category")
    .filter({ hasText: "Boletín semanal" })
    .click();
  await expect(page.locator(".publication-card")).toHaveCount(1);
  await expect(
    page.getByRole("heading", { name: "Boletín semanal - 05/11/2026" }),
  ).toBeVisible();
  await page
    .getByRole("textbox", { name: "Buscar publicación", exact: true })
    .fill("sin coincidencia");
  await expect(page.locator(".publication-card")).toHaveCount(0);
  await page
    .getByRole("textbox", { name: "Buscar publicación", exact: true })
    .fill("");
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Descargar PDF", exact: true }).click();
  expect((await download).suggestedFilename()).toMatch(/\.pdf$/);
  await page.getByRole("button", { name: "Restablecer", exact: true }).click();
  await page
    .getByLabel("Publicaciones hasta", { exact: true })
    .fill("2026-11-04");
  await expect(page.locator(".publication-card")).toHaveCount(1);
  await expect(
    page.getByRole("heading", { name: "Boletín mensual - 01/11/2026" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Restablecer", exact: true }).click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: testInfo.outputPath("observatorio-desktop.png"),
    fullPage: true,
    animations: "disabled",
  });
  page.once("dialog", (dialog) => dialog.accept());
  await page
    .getByRole("button", {
      name: "Eliminar publicación Boletín semanal - 05/11/2026",
      exact: true,
    })
    .click();
  await expect(page.locator(".publication-card")).toHaveCount(1);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Boletín mensual - 01/11/2026" }),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(() =>
      page.locator(".sidebar").evaluate((e) => e.getBoundingClientRect().right),
    )
    .toBeLessThanOrEqual(0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: testInfo.outputPath("observatorio-mobile.png"),
    fullPage: true,
    animations: "disabled",
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page
    .getByRole("button", { name: "Cerrar sesión", exact: true })
    .click();
  await expect(page).toHaveURL(/acceso/);
  await page.getByRole("button", { name: "Invitado", exact: true }).click();
  await page.getByLabel("Nombre", { exact: true }).fill("Consulta");
  await page.getByLabel("Apellido", { exact: true }).fill("Prueba");
  await page.getByLabel("Entidad u organización").fill("Pruebas");
  await page.getByLabel("Cargo o vínculo").fill("Analista");
  await page
    .getByRole("button", { name: "Registrar ingreso y continuar" })
    .click();
  await page.getByRole("button", { name: "Abrir navegación" }).click();
  await page.getByRole("button", { name: "Componentes", exact: true }).click();
  await expect(page.locator(".component-card")).toHaveCount(3);
  await expect(page.getByRole("button", { name: "Abrir componente Observatorio" })).toHaveCount(0);
  await page.getByRole("button", { name: "Todos los PDF" }).click();
  await expect(page.locator(".publication-card")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Cargar publicación", exact: true }),
  ).toHaveCount(0);
  await expect(page.locator(".publication-delete")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("El mapa identifica su origen, carga teselas válidas y maneja 403 sin dibujar imágenes de bloqueo", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const tile = await sharp({
    create: { width: 256, height: 256, channels: 3, background: "#80BEFF" },
  })
    .png()
    .toBuffer();
  let mode: "ok" | "blocked" | "offline" = "ok";
  const requests: {
    referer: string | undefined;
    cookie: string | undefined;
  }[] = [];
  await page.route("https://tile.openstreetmap.org/**", async (route) => {
    const headers = route.request().headers();
    requests.push({ referer: headers.referer, cookie: headers.cookie });
    if (mode === "offline") {
      await route.abort("internetdisconnected");
      return;
    }
    await route.fulfill({
      status: mode === "blocked" ? 403 : 200,
      contentType: "image/png",
      headers: { "access-control-allow-origin": "*" },
      body: tile,
    });
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  const response = await page.goto("/acceso");
  expect(response!.headers()["referrer-policy"]).toBe(
    "strict-origin-when-cross-origin",
  );
  await page.getByLabel("Usuario", { exact: true }).fill("admin-prueba");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("Clave-Solo-Pruebas-2026");
  await page.getByRole("button", { name: "Ingresar al observatorio" }).click();
  await expect(
    page.getByRole("heading", {
      name: "Observatorio de Paz, Seguridad y Convivencia",
      exact: true,
    }),
  ).toBeVisible();
  const saved = await page.evaluate(async () => {
    const result = await fetch("/api/jornadas", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        title: "Jornada de prueba cartográfica",
        date: "2026-11-05",
        municipality: "Pasto",
        program: "PISCC",
        latitude: 1.2136,
        longitude: -77.2811,
        people: 10,
        families: 2,
        weaponsSeized: 0,
        weaponsVoluntary: 0,
        objective: "Prueba del mapa",
        summary: "Registro temporal para probar cartografía",
        pisccGoal: "",
      }),
    });
    return result.status;
  });
  expect(saved).toBe(201);
  await page.reload();
  const images = page.locator(".leaflet-tile-pane img.leaflet-tile-loaded");
  await expect.poll(() => images.count()).toBeGreaterThan(0);
  await expect
    .poll(() =>
      images.first().evaluate((image: HTMLImageElement) => image.naturalWidth),
    )
    .toBe(256);
  expect(requests.length).toBeGreaterThan(0);
  expect(
    requests.every((r) => r.referer === "http://127.0.0.1:3139/" && !r.cookie),
  ).toBe(true);
  await expect(page.locator(".map-feedback")).toHaveCount(0);
  const count = requests.length;
  await page.locator(".leaflet-control-zoom-in").click();
  await expect.poll(() => requests.length).toBeGreaterThan(count);
  mode = "blocked";
  await page.reload();
  await expect(
    page.getByText("Mapa base no disponible", { exact: true }),
  ).toBeVisible();
  await expect(page.locator(".map-feedback")).toContainText("HTTP 403");
  await expect(page.locator(".leaflet-tile-pane img")).toHaveCount(0);
  await expect
    .poll(() => page.locator(".territory-marker").count())
    .toBeGreaterThan(0);
  await page.locator(".map-panel").scrollIntoViewIfNeeded();
  await page.screenshot({
    path: testInfo.outputPath("mapa-error-controlado.png"),
    fullPage: true,
    animations: "disabled",
  });
  mode = "ok";
  await page
    .getByRole("button", { name: "Reintentar mapa", exact: true })
    .click();
  await expect.poll(() => images.count()).toBeGreaterThan(0);
  await expect(page.locator(".map-feedback")).toHaveCount(0);
  await expect
    .poll(() => page.locator(".territory-marker").count())
    .toBeGreaterThan(0);
  await expect.poll(() => images.count()).toBeGreaterThan(0);
  mode = "offline";
  await page.reload();
  await expect(page.locator(".map-feedback")).toContainText(
    "No se pudo conectar",
  );
  await expect(page.locator(".leaflet-tile-pane img")).toHaveCount(0);
  mode = "ok";
  await page
    .getByRole("button", { name: "Reintentar mapa", exact: true })
    .click();
  await expect.poll(() => images.count()).toBeGreaterThan(0);
  await expect(page.locator(".map-feedback")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("La administración valida usuarios con puntos y guiones sin errores de expresión regular", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  let reads = 0;
  page.on("request", (request) => {
    if (request.url().endsWith("/api/usuarios") && request.method() === "GET")
      reads++;
  });
  await page.goto("/acceso");
  await page.getByLabel("Usuario", { exact: true }).fill("admin-prueba");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("Clave-Solo-Pruebas-2026");
  await page.getByRole("button", { name: "Ingresar al observatorio" }).click();
  await expect(
    page.getByRole("heading", {
      name: "Observatorio de Paz, Seguridad y Convivencia",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Mi cuenta y acceso", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  expect(reads).toBe(0);
  await dialog
    .getByText("Gestionar cuentas institucionales", { exact: true })
    .click();
  await expect(dialog.locator(".user-list strong").first()).toBeVisible();
  expect(reads).toBe(1);
  const username = dialog.getByLabel("Usuario", { exact: true });
  await username.fill("nombre invalido");
  expect(
    await username.evaluate((input: HTMLInputElement) => input.checkValidity()),
  ).toBe(false);
  await username.fill("editor.local-prueba_26");
  expect(
    await username.evaluate((input: HTMLInputElement) => input.checkValidity()),
  ).toBe(true);
  await dialog
    .getByLabel("Nombre completo", { exact: true })
    .fill("Funcionario de prueba de formulario");
  await dialog
    .getByLabel("Contraseña inicial", { exact: true })
    .fill("Solo-Pruebas-Form-2026");
  await dialog
    .getByRole("button", { name: "Crear cuenta", exact: true })
    .click();
  await expect(
    dialog.getByText("Cuenta creada.", { exact: true }),
  ).toBeVisible();
  await expect(dialog.locator(".user-list")).toContainText(
    "editor.local-prueba_26",
  );
  expect(
    errors.filter((message) =>
      /Pattern attribute|Invalid regular expression/.test(message),
    ),
  ).toEqual([]);
});

test("Los errores y tiempos de espera de usuarios no recargan la página y las solicitudes se cancelan", async ({
  page,
}) => {
  await page.goto("/acceso");
  await page.getByLabel("Usuario", { exact: true }).fill("admin-prueba");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("Clave-Solo-Pruebas-2026");
  await page.getByRole("button", { name: "Ingresar al observatorio" }).click();
  await expect(
    page.getByRole("heading", {
      name: "Observatorio de Paz, Seguridad y Convivencia",
      exact: true,
    }),
  ).toBeVisible();
  let documentRequests = 0,
    failedRequests = 0;
  page.on("request", (request) => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame())
      documentRequests++;
  });
  page.on("requestfailed", (request) => {
    if (request.url().endsWith("/api/usuarios")) failedRequests++;
  });
  let mode: "unavailable" | "hung" | "expired" = "unavailable";
  await page.route("**/api/usuarios", async (route) => {
    if (mode === "hung") return;
    if (mode === "expired") {
      await route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({
          error: "La sesión expiró. Ingresa nuevamente.",
        }),
      });
      return;
    }
    await route.fulfill({
      status: 503,
      contentType: "text/html",
      body: "<html>Service unavailable</html>",
    });
  });
  async function openAccounts() {
    await page
      .getByRole("button", { name: "Mi cuenta y acceso", exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    const request = page.waitForRequest((r) =>
      r.url().endsWith("/api/usuarios"),
    );
    await dialog
      .getByText("Gestionar cuentas institucionales", { exact: true })
      .click();
    await request;
    return dialog;
  }
  let dialog = await openAccounts();
  await expect(dialog.getByRole("alert")).toContainText(
    "El servidor no está disponible",
  );
  expect(documentRequests).toBe(0);
  await dialog.getByRole("button", { name: "Cerrar", exact: true }).click();
  mode = "hung";
  await page.clock.install();
  dialog = await openAccounts();
  await page.clock.fastForward(30001);
  await expect(dialog.getByRole("alert")).toContainText(
    "El servidor no respondió a tiempo",
  );
  await expect(
    dialog.getByRole("button", { name: "Crear cuenta", exact: true }),
  ).toBeEnabled();
  expect(documentRequests).toBe(0);
  await dialog.getByRole("button", { name: "Cerrar", exact: true }).click();
  const beforeCancel = failedRequests;
  dialog = await openAccounts();
  await dialog.getByRole("button", { name: "Cerrar", exact: true }).click();
  await expect.poll(() => failedRequests).toBeGreaterThan(beforeCancel);
  mode = "expired";
  await page.context().clearCookies();
  dialog = await openAccounts();
  await expect(dialog.getByRole("alert")).toContainText("La sesión expiró");
  expect(documentRequests).toBe(0);
  await dialog.getByRole("button", { name: "Cerrar", exact: true }).click();
  await expect(
    page.getByRole("link", { name: "Volver a ingresar", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Volver a ingresar", exact: true })
    .click();
  await expect(page).toHaveURL(/acceso/);
});

test("Las diapositivas grandes se rechazan antes de subir y un JPEG válido se guarda", async ({
  page,
}) => {
  await page.goto("/acceso");
  await page.getByLabel("Usuario", { exact: true }).fill("admin-prueba");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("Clave-Solo-Pruebas-2026");
  await page.getByRole("button", { name: "Ingresar al observatorio" }).click();
  await page
    .getByRole("button", { name: "Comunicación estratégica", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Presentación estratégica", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Cargar diapositivas", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByLabel("Título", { exact: true })
    .fill("Portada JPEG de prueba");
  let uploads = 0;
  page.on("request", (request) => {
    if (request.url().endsWith("/api/media") && request.method() === "POST")
      uploads++;
  });
  await dialog.locator('input[type="file"]').setInputFiles({
    name: "portada-muy-grande.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.alloc(15 * 1024 * 1024 + 1),
  });
  await dialog
    .getByRole("button", { name: "Cargar archivos", exact: true })
    .click();
  await expect(dialog.getByRole("alert")).toContainText("supera los 15 MB");
  expect(uploads).toBe(0);
  await expect(
    dialog.getByRole("button", { name: "Cargar archivos", exact: true }),
  ).toBeEnabled();
  const jpeg = await sharp({
    create: { width: 1920, height: 1080, channels: 3, background: "#FFD500" },
  })
    .jpeg()
    .toBuffer();
  await dialog.locator('input[type="file"]').setInputFiles({
    name: "01_portada.jpg",
    mimeType: "image/jpeg",
    buffer: jpeg,
  });
  await dialog
    .getByRole("button", { name: "Cargar archivos", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  expect(uploads).toBe(1);
  await expect(page.locator(".slide-thumbnails")).toContainText(
    "Portada JPEG de prueba",
  );
});

test("Una respuesta perdida se confirma sin repetir la subida; un corte previo conserva el formulario", async ({
  page,
}) => {
  await page.goto("/acceso");
  await page.getByLabel("Usuario", { exact: true }).fill("admin-prueba");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("Clave-Solo-Pruebas-2026");
  await page.getByRole("button", { name: "Ingresar al observatorio" }).click();
  await page
    .getByRole("button", { name: "Comunicación estratégica", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Presentación estratégica", exact: true })
    .click();
  let mode: "lost-response" | "not-sent" = "lost-response",
    posts = 0;
  await page.route("**/api/media", async (route) => {
    if (route.request().method() !== "POST") {
      await route.continue();
      return;
    }
    posts++;
    if (mode === "lost-response") {
      const saved = await route.fetch();
      expect(saved.status()).toBe(201);
    }
    await route.abort("connectionreset");
  });
  const png = await sharp({
    create: { width: 1280, height: 720, channels: 3, background: "#10A13B" },
  })
    .png()
    .toBuffer();
  async function upload(title: string) {
    await page
      .getByRole("button", { name: "Cargar diapositivas", exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Título", { exact: true }).fill(title);
    await dialog.locator('input[type="file"]').setInputFiles({
      name: "conexion.png",
      mimeType: "image/png",
      buffer: png,
    });
    await dialog
      .getByRole("button", { name: "Cargar archivos", exact: true })
      .click();
    return dialog;
  }
  let dialog = await upload("Respuesta perdida de prueba");
  await expect(dialog).not.toBeVisible();
  await expect(page.locator(".slide-thumbnails")).toContainText(
    "Respuesta perdida de prueba",
  );
  expect(posts).toBe(1);
  const confirmed = await page.evaluate(async () => {
    const response = await fetch("/api/media");
    return (await response.json()).assets.filter(
      (a: { title: string }) => a.title === "Respuesta perdida de prueba",
    );
  });
  expect(confirmed).toHaveLength(1);
  expect(confirmed[0].uploadId).toMatch(/^[a-f0-9-]{36}$/);
  const previews = page.locator(".slide-thumbnails img");
  await expect(previews.first()).toHaveAttribute("src", /\?size=thumbnail$/);
  await expect(previews.first()).toHaveAttribute("loading", "lazy");
  mode = "not-sent";
  dialog = await upload("Solicitud no recibida de prueba");
  await expect(dialog.getByRole("alert")).toContainText("No se pudo confirmar");
  await expect(
    dialog.getByRole("button", { name: "Reanudar pendientes", exact: true }),
  ).toBeEnabled();
  expect(posts).toBe(2);
  const missing = await page.evaluate(async () => {
    const response = await fetch("/api/media");
    return (await response.json()).assets.filter(
      (a: { title: string }) => a.title === "Solicitud no recibida de prueba",
    ).length;
  });
  expect(missing).toBe(0);
});

test("54 diapositivas se ordenan, se preparan y se reanudan tras perder una confirmación sin duplicados", async ({
  page,
}) => {
  test.setTimeout(120000);
  await page.goto("/acceso");
  await page.getByLabel("Usuario", { exact: true }).fill("admin-prueba");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("Clave-Solo-Pruebas-2026");
  await page.getByRole("button", { name: "Ingresar al observatorio" }).click();
  await page
    .getByRole("button", { name: "Comunicación estratégica", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Presentación estratégica", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Cargar diapositivas", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByLabel("Título", { exact: true })
    .fill("Serie de 54 de prueba");
  const jpeg = await sharp({
    create: { width: 6000, height: 3375, channels: 3, background: "#FFD500" },
  })
    .jpeg()
    .toBuffer();
  const png = await sharp({
    create: { width: 640, height: 360, channels: 3, background: "#10A13B" },
  })
    .png()
    .toBuffer();
  await dialog.locator('input[type="file"]').setInputFiles(
    Array.from({ length: 54 }, (_, i) => {
      const number = 54 - i;
      return {
        name: number + (number === 1 ? ".jpg" : ".png"),
        mimeType: number === 1 ? "image/jpeg" : "image/png",
        buffer: number === 1 ? jpeg : png,
      };
    }),
  );
  let posts = 0,
    loseConfirmation = false;
  const names: string[] = [];
  await page.route("**/api/media", async (route) => {
    if (route.request().method() !== "POST") {
      if (loseConfirmation) {
        loseConfirmation = false;
        await route.abort("connectionreset");
      } else await route.continue();
      return;
    }
    posts++;
    const form = await new Response(
      new Uint8Array(route.request().postDataBuffer()!),
      {
        headers: { "content-type": route.request().headers()["content-type"] },
      },
    ).formData();
    const file = form.get("file") as File;
    names.push(file.name);
    if (posts === 1) {
      const metadata = await sharp(
        Buffer.from(await file.arrayBuffer()),
      ).metadata();
      expect(metadata.format).toBe("webp");
      expect(metadata.width).toBe(4096);
      expect(metadata.height).toBe(2304);
      expect(file.size).toBeLessThan(jpeg.length);
    }
    if (posts === 6) {
      const saved = await route.fetch();
      expect(saved.status()).toBe(201);
      loseConfirmation = true;
      await route.abort("connectionreset");
    } else await route.continue();
  });
  await dialog
    .getByRole("button", { name: "Cargar archivos", exact: true })
    .click();
  await expect(dialog.getByRole("alert")).toContainText(
    "5 de 54 archivos confirmados",
    { timeout: 30000 },
  );
  expect(posts).toBe(6);
  await expect(dialog.getByLabel("Título", { exact: true })).toBeDisabled();
  await dialog
    .getByRole("button", { name: "Reanudar pendientes", exact: true })
    .click();
  await expect(dialog).not.toBeVisible({ timeout: 60000 });
  expect(posts).toBe(54);
  expect(names).toEqual(
    Array.from({ length: 54 }, (_, i) => i + 1 + (i === 0 ? ".jpg" : ".png")),
  );
  const saved = await page.evaluate(async () => {
    const { assets } = await (await fetch("/api/media")).json();
    return assets.filter((a: { title: string }) =>
      a.title.startsWith("Serie de 54 de prueba · "),
    );
  });
  expect(saved).toHaveLength(54);
  expect(new Set(saved.map((a: { uploadId: string }) => a.uploadId)).size).toBe(
    54,
  );
  expect(saved.map((a: { title: string }) => a.title)).toEqual(
    Array.from({ length: 54 }, (_, i) => "Serie de 54 de prueba · " + (i + 1)),
  );
});

test("El administrador crea una cuenta Consulta y el funcionario navega sin controles de edición", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/acceso");
  await page.getByLabel("Usuario", { exact: true }).fill("admin-prueba");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("Clave-Solo-Pruebas-2026");
  await page.getByRole("button", { name: "Ingresar al observatorio" }).click();
  await page
    .getByRole("button", { name: "Mi cuenta y acceso", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByText("Gestionar cuentas institucionales", { exact: true })
    .click();
  await expect(dialog.locator(".user-list strong").first()).toBeVisible();
  await dialog
    .getByLabel("Nombre completo", { exact: true })
    .fill("Secretaria de prueba");
  await dialog
    .getByLabel("Usuario", { exact: true })
    .fill("secretaria-consulta");
  await dialog.getByLabel("Rol", { exact: true }).selectOption("Consulta");
  await dialog
    .getByLabel("Contraseña inicial", { exact: true })
    .fill("Clave-Consulta-Prueba-2026");
  await dialog
    .getByRole("button", { name: "Crear cuenta", exact: true })
    .click();
  await expect(
    dialog.getByText("Cuenta creada.", { exact: true }),
  ).toBeVisible();
  await expect(dialog.locator(".user-list")).toContainText(
    "secretaria-consulta · Consulta",
  );
  const slide = await sharp({
    create: { width: 640, height: 360, channels: 3, background: "#10A13B" },
  })
    .png()
    .toBuffer();
  const saved = await page.request.post("/api/media", {
    headers: { origin: new URL(page.url()).origin },
    multipart: {
      kind: "diapositiva",
      title: "Presentación para la cuenta Consulta",
      file: { name: "consulta.png", mimeType: "image/png", buffer: slide },
    },
  });
  expect(saved.status()).toBe(201);
  await dialog.getByRole("button", { name: "Cerrar", exact: true }).click();
  await page
    .getByRole("button", { name: "Cerrar sesión", exact: true })
    .click();
  await page.getByLabel("Usuario", { exact: true }).fill("secretaria-consulta");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("Clave-Consulta-Prueba-2026");
  await page.getByRole("button", { name: "Ingresar al observatorio" }).click();
  await expect(
    page.getByRole("heading", {
      name: "Observatorio de Paz, Seguridad y Convivencia",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Auditoría de accesos", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Nueva jornada", exact: true }),
  ).toHaveCount(0);
  for (const tab of [
    "FONSET",
    "Jornadas y actividades",
    "Comunicación estratégica",
    "Mural de evidencias",
    "Presentación estratégica",
    "Componentes",
  ]) {
    await page.getByRole("button", { name: tab, exact: true }).click();
    await expect(
      page.getByRole("button", {
        name: /^(Cargar|Editar|Eliminar|Mover antes|Mover después|Nueva jornada)/,
      }),
    ).toHaveCount(0);
    await expect(
      page.getByText("Importar jornadas", { exact: true }),
    ).toHaveCount(0);
  }
  await page
    .getByRole("button", { name: "Comunicación estratégica", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Presentación estratégica", exact: true })
    .click();
  await expect(page.locator(".slide-thumbnails")).toBeVisible();
  await page.locator(".slide-thumbnails button").last().click();
  await expect(page.locator(".slide-thumbnails button").last()).toHaveClass(
    /active/,
  );
  await page
    .getByRole("button", { name: "Mi cuenta y acceso", exact: true })
    .click();
  await expect(
    dialog.getByText("Tu cuenta es de solo lectura.", { exact: false }),
  ).toBeVisible();
  await expect(
    dialog.getByText("Gestionar cuentas institucionales", { exact: true }),
  ).toHaveCount(0);
  await dialog
    .getByLabel("Contraseña actual", { exact: true })
    .fill("Clave-Consulta-Prueba-2026");
  await dialog
    .getByLabel("Nueva contraseña", { exact: true })
    .fill("Clave-Consulta-Nueva-2026");
  await dialog
    .getByLabel("Confirmar nueva contraseña", { exact: true })
    .fill("Clave-Consulta-Nueva-2026");
  await dialog
    .getByRole("button", { name: "Actualizar contraseña", exact: true })
    .click();
  await expect(dialog.getByRole("status")).toContainText(
    "Contraseña actualizada",
  );
  await dialog.getByRole("button", { name: "Cerrar", exact: true }).click();
  await page
    .getByRole("button", { name: "Cerrar sesión", exact: true })
    .click();
  await page.getByLabel("Usuario", { exact: true }).fill("secretaria-consulta");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("Clave-Consulta-Nueva-2026");
  await page.getByRole("button", { name: "Ingresar al observatorio" }).click();
  await expect(
    page.getByRole("heading", {
      name: "Observatorio de Paz, Seguridad y Convivencia",
      exact: true,
    }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("El administrador edita rol y estado desde la web, revoca sesiones y conserva su propio acceso", async ({
  page,
  browser,
}, testInfo) => {
  await page.goto("/acceso");
  await page.getByLabel("Usuario", { exact: true }).fill("admin-prueba");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("Clave-Solo-Pruebas-2026");
  await page.getByRole("button", { name: "Ingresar al observatorio" }).click();
  await page
    .getByRole("button", { name: "Mi cuenta y acceso", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByText("Gestionar cuentas institucionales", { exact: true })
    .click();
  await expect(dialog.locator(".user-list strong").first()).toBeVisible();
  await dialog
    .getByLabel("Nombre completo", { exact: true })
    .fill("Funcionaria editable");
  await dialog.getByLabel("Usuario", { exact: true }).fill("acceso-editable");
  await dialog.getByLabel("Rol", { exact: true }).selectOption("Editor");
  await dialog
    .getByLabel("Contraseña inicial", { exact: true })
    .fill("Clave-Gestion-Prueba-2026");
  await dialog
    .getByRole("button", { name: "Crear cuenta", exact: true })
    .click();
  await expect(dialog.getByRole("status")).toContainText("Cuenta creada");
  const origin = new URL(page.url()).origin;
  const visitor = await browser.newPage();
  try {
    async function loginVisitor() {
      await visitor.goto(origin + "/acceso");
      await visitor
        .getByLabel("Usuario", { exact: true })
        .fill("acceso-editable");
      await visitor
        .getByLabel("Contraseña", { exact: true })
        .fill("Clave-Gestion-Prueba-2026");
      await visitor
        .getByRole("button", { name: "Ingresar al observatorio" })
        .click();
    }
    await loginVisitor();
    await expect(
      visitor.getByRole("button", { name: "Nueva jornada", exact: true }),
    ).toBeVisible();
    await dialog
      .getByRole("button", {
        name: "Editar acceso de acceso-editable",
        exact: true,
      })
      .click();
    let edit = dialog.getByRole("form", {
      name: "Editar acceso de acceso-editable",
      exact: true,
    });
    await edit
      .getByLabel("Nombre completo", { exact: true })
      .fill("Secretaria de consulta");
    await edit
      .getByLabel("Rol de acceso", { exact: true })
      .selectOption("Consulta");
    await edit
      .getByRole("button", { name: "Guardar cambios", exact: true })
      .click();
    await expect(dialog.getByRole("status")).toContainText(
      "Sus sesiones se cerraron",
    );
    expect((await visitor.request.get(origin + "/api/auth")).status()).toBe(
      401,
    );
    await loginVisitor();
    await expect(
      visitor.getByRole("heading", {
        name: "Observatorio de Paz, Seguridad y Convivencia",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      visitor.getByRole("button", { name: "Nueva jornada", exact: true }),
    ).toHaveCount(0);
    await dialog
      .getByRole("button", {
        name: "Editar acceso de acceso-editable",
        exact: true,
      })
      .click();
    edit = dialog.getByRole("form", {
      name: "Editar acceso de acceso-editable",
      exact: true,
    });
    await edit.getByLabel("Cuenta activa", { exact: true }).uncheck();
    await page.screenshot({
      path: testInfo.outputPath("edicion-accesos.png"),
      fullPage: true,
      animations: "disabled",
    });
    await edit
      .getByRole("button", { name: "Guardar cambios", exact: true })
      .click();
    await expect(dialog.getByRole("status")).toContainText(
      "Cuenta actualizada",
    );
    await expect(
      dialog.locator(".user-list > div").filter({ hasText: "acceso-editable" }),
    ).toContainText("Inactiva");
    expect((await visitor.request.get(origin + "/api/auth")).status()).toBe(
      401,
    );
    await loginVisitor();
    await expect(visitor.getByRole("alert")).toBeVisible();
    await dialog
      .getByRole("button", {
        name: "Editar acceso de acceso-editable",
        exact: true,
      })
      .click();
    edit = dialog.getByRole("form", {
      name: "Editar acceso de acceso-editable",
      exact: true,
    });
    await edit.getByLabel("Cuenta activa", { exact: true }).check();
    await edit
      .getByRole("button", { name: "Guardar cambios", exact: true })
      .click();
    await expect(dialog.getByRole("status")).toContainText(
      "Cuenta actualizada",
    );
    await loginVisitor();
    await expect(
      visitor.getByRole("heading", {
        name: "Observatorio de Paz, Seguridad y Convivencia",
        exact: true,
      }),
    ).toBeVisible();
    await dialog
      .getByRole("button", {
        name: "Editar acceso de admin-prueba",
        exact: true,
      })
      .click();
    const own = dialog.getByRole("form", {
      name: "Editar acceso de admin-prueba",
      exact: true,
    });
    await own
      .getByLabel("Rol de acceso", { exact: true })
      .selectOption("Consulta");
    await own
      .getByRole("button", { name: "Guardar cambios", exact: true })
      .click();
    await expect(dialog.getByRole("alert")).toContainText(
      "administrador activo",
    );
    await own
      .getByRole("button", { name: "Cancelar edición", exact: true })
      .click();
    await expect(
      dialog.getByRole("button", {
        name: "Editar acceso de admin-prueba",
        exact: true,
      }),
    ).toBeEnabled();
  } finally {
    await visitor.close();
  }
});

test("FONSET y componentes distinguen operativos y ferias; los PDF se leen con páginas y zoom sin ejecutar scripts", async ({
  page,
  browser,
}, testInfo) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("dialog", async (dialog) => {
    errors.push("PDF ejecutó un diálogo: " + dialog.message());
    await dialog.dismiss();
  });
  await page.goto("/acceso");
  await page.getByLabel("Usuario", { exact: true }).fill("admin-prueba");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("Clave-Solo-Pruebas-2026");
  await page.getByRole("button", { name: "Ingresar al observatorio" }).click();
  await expect(page.locator(".map-container")).toHaveClass(/action-map/);
  await expect(page.locator(".leaflet-heatmap-layer")).toHaveCount(0);
  await expect(page.locator(".municipal-legend")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Mapa territorial", exact: true }),
  ).toHaveCount(0);
  const kpi = (label: string) =>
    page.locator(".kpi-card").filter({ hasText: label }).locator(".kpi-value");
  // With no visible records the dashboard omits the entire KPI grid.
  const initialActivities = kpi("Actividades ejecutadas");
  const before = (await initialActivities.count())
    ? Number((await initialActivities.innerText()).replace(/\./g, ""))
    : 0;
  await page.getByRole("button", { name: "FONSET", exact: true }).click();
  await expect(page.getByText("En construcción", { exact: true })).toHaveCount(
    0,
  );
  await expect(
    page.getByRole("heading", {
      name: "Proyectos FONSET",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.locator(".leaflet-map")).toHaveCount(0);
  await expect(page.locator(".heading-actions")).toBeHidden();
  await page.getByRole("button", { name: "Componentes", exact: true }).click();
  await expect(page.locator(".component-card")).toHaveCount(4);
  await page.screenshot({
    path: testInfo.outputPath("componentes-desktop.png"),
    fullPage: true,
    animations: "disabled",
  });
  await page
    .getByRole("button", {
      name: "Abrir componente Acción Unificada",
      exact: true,
    })
    .click();
  for (const item of [
    {
      tab: "Operativos",
      type: "Operativo",
      title: "Operativo territorial PISCC",
      municipality: "Pasto",
      lat: "1.2136",
      lng: "-77.2811",
    },
    {
      tab: "Ferias",
      type: "Feria",
      title: "Feria de servicios PISCC",
      municipality: "Ipiales",
      lat: "0.83",
      lng: "-77.64",
    },
    {
      tab: "Mesas de trabajo",
      type: "Mesa de trabajo",
      title: "Mesa de coordinación municipal",
      municipality: "Pasto",
      lat: "",
      lng: "",
    },
    {
      tab: "Noticias",
      type: "Noticia",
      title: "Noticia relevante PISCC",
      municipality: "Tumaco",
      lat: "",
      lng: "",
    },
  ]) {
    const tab = page.getByRole("tab", { name: item.tab, exact: true });
    await expect(tab).toHaveCount(0);
    await page.getByRole("tab", { name: "Resumen", exact: true }).click();
    await page
      .getByRole("button", { name: "Nuevo registro", exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    await dialog
      .getByLabel("Tipo de registro", { exact: true })
      .selectOption(item.type);
    await expect(dialog.getByLabel("Componente", { exact: true })).toHaveValue(
      "Acción Unificada",
    );
    await dialog
      .getByLabel("Título del registro", { exact: true })
      .fill(item.title);
    await dialog.getByLabel("Fecha", { exact: true }).fill("2026-11-09");
    await dialog
      .getByLabel("Municipio", { exact: true })
      .selectOption(item.municipality);
    if (item.type !== "Noticia") {
      await dialog
        .getByLabel("Latitud de referencia (opcional)", { exact: true })
        .fill(item.lat);
      await dialog
        .getByLabel("Longitud de referencia (opcional)", { exact: true })
        .fill(item.lng);
    }
    await dialog
      .getByLabel("Objetivo", { exact: true })
      .fill("Comunicar y registrar la gestión institucional");
    await dialog
      .getByLabel("Resumen operativo y resultados", { exact: true })
      .fill("Contenido verificable para " + item.title);
    await dialog
      .getByRole("button", {
        name:
          item.type === "Noticia"
            ? "Publicar noticia"
            : "Registrar " + item.type.toLowerCase(),
        exact: true,
      })
      .click();
    await expect(dialog).not.toBeVisible();
    await tab.click();
    await expect(page.locator(".component-record")).toHaveCount(1);
    await expect(
      page.getByRole("heading", { name: item.title, exact: true }),
    ).toBeVisible();
  }
  await page
    .getByRole("button", { name: "Vista general", exact: true })
    .click();
  await expect(kpi("Operativos ejecutados")).toHaveText("1");
  await expect(kpi("Actividades ejecutadas")).toHaveText(String(before + 2));
  await page.locator(".map-panel").scrollIntoViewIfNeeded();
  await page.screenshot({
    path: testInfo.outputPath("mapa-puntos-color.png"),
    fullPage: true,
    animations: "disabled",
  });
  await page.getByRole("button", { name: "Componentes", exact: true }).click();
  await page
    .getByRole("button", {
      name: "Abrir componente Banco de Alimentos",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("tab", { name: "Operativos", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", {
      name: "Operativo territorial PISCC",
      exact: true,
    }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Todos los componentes", exact: true })
    .click();
  await page
    .getByRole("button", {
      name: "Abrir componente Acción Unificada",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("tab", { name: "Documentos", exact: true }),
  ).toHaveCount(0);
  await page.getByText("Más opciones", { exact: true }).click();
  await page
    .getByRole("button", { name: "Cargar publicación", exact: true })
    .click();
  let dialog = page.getByRole("dialog");
  await expect(
    dialog.getByLabel("Componente del archivo", { exact: true }),
  ).toHaveValue("Acción Unificada");
  await dialog
    .getByLabel("Título", { exact: true })
    .fill("Documento PISCC de dos páginas");
  await dialog
    .getByLabel("Tipo de publicación", { exact: true })
    .selectOption("Otros productos");
  await dialog
    .getByLabel("Fecha de publicación", { exact: true })
    .fill("2026-11-09");
  await dialog.locator('input[type="file"]').setInputFiles({
    name: "producto.pdf",
    mimeType: "application/pdf",
    buffer: pdfFixture(),
  });
  await dialog
    .getByRole("button", { name: "Cargar archivos", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  await page
    .getByRole("button", {
      name: "Previsualizar PDF Documento PISCC de dos páginas",
      exact: true,
    })
    .click();
  dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("status")).toHaveText("Página 1 de 2");
  const canvas = dialog.locator("canvas");
  await expect
    .poll(() => canvas.evaluate((c: HTMLCanvasElement) => c.width))
    .toBeGreaterThan(300);
  await expect
    .poll(() =>
      canvas.evaluate((c: HTMLCanvasElement) => {
        const pixels = c
          .getContext("2d")!
          .getImageData(0, 0, c.width, c.height).data;
        for (let i = 0; i < pixels.length; i += 4)
          if (pixels[i] < 180 && pixels[i + 3] > 200) return true;
        return false;
      }),
    )
    .toBe(true);
  await dialog
    .getByRole("button", { name: "Página siguiente", exact: true })
    .click();
  await expect(dialog.getByRole("status")).toHaveText("Página 2 de 2");
  await expect(
    dialog.getByRole("button", { name: "Página siguiente", exact: true }),
  ).toBeDisabled();
  await dialog.getByLabel("Zoom del PDF", { exact: true }).selectOption("1.5");
  await page.screenshot({
    path: testInfo.outputPath("pdf-previsualizacion.png"),
    fullPage: true,
    animations: "disabled",
  });
  const download = page.waitForEvent("download");
  await dialog
    .getByRole("link", { name: "Descargar PDF", exact: true })
    .click();
  expect((await download).suggestedFilename()).toMatch(/\.pdf$/);
  await dialog.getByRole("button", { name: "Cerrar", exact: true }).click();
  const assets = (await (await page.request.get("/api/media")).json()).assets;
  const pdf = assets.find(
    (a: { title: string }) => a.title === "Documento PISCC de dos páginas",
  );
  const origin = new URL(page.url()).origin;
  const anonymous = await browser.newContext();
  try {
    expect(
      (await anonymous.request.get(origin + "/api/media/" + pdf.id)).status(),
    ).toBe(401);
  } finally {
    await anonymous.close();
  }
  // A PDF with no component is an existing Observatorio product.
  const legacy = await page.request.post("/api/media", {
    headers: { origin },
    multipart: {
      kind: "publicacion",
      title: "Boletín previo a componentes",
      publicationType: "Boletín diario",
      publicationDate: "2026-11-09",
      file: {
        name: "legado.pdf",
        mimeType: "application/pdf",
        buffer: pdfFixture(),
      },
    },
  });
  expect(legacy.status()).toBe(201);
  const account = { username: "lector-pdf", password: "Clave-Solo-Pruebas-2026" };
  const created = await page.request.post("/api/usuarios", {
    headers: { origin },
    data: { ...account, name: "Lectura PDF", role: "Lector de Observatorio" },
  });
  expect(created.status()).toBe(201);
  const visitor = await page.request.post("/api/auth", {
    headers: { origin },
    data: { action: "login", ...account },
  });
  expect(visitor.status()).toBe(200);
  await page.goto("/#observatorio");
  await page.reload();
  await expect(
    page.getByRole("heading", {
      name: "Boletín diario - 09/11/2026",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Cargar publicación", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", {
      name: "Previsualizar PDF Boletín diario - 09/11/2026",
      exact: true,
    })
    .click();
  await expect(page.getByRole("dialog").getByRole("status")).toHaveText(
    "Página 1 de 2",
  );
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Cerrar", exact: true })
    .click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page
    .getByRole("button", { name: "Abrir navegación", exact: true })
    .click();
  await page.getByRole("button", { name: "Componentes", exact: true }).click();
  await page.screenshot({
    path: testInfo.outputPath("componentes-mobile.png"),
    fullPage: true,
    animations: "disabled",
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(errors).toEqual([]);
});

test("acciones y recurrencia municipal conservan los 36 registros sin inventar lugares", async ({
  page,
}, testInfo) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const tile = await sharp({
    create: { width: 256, height: 256, channels: 3, background: "#e9f1f3" },
  })
    .png()
    .toBuffer();
  await page.route("https://tile.openstreetmap.org/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "image/png",
      headers: { "access-control-allow-origin": "*" },
      body: tile,
    }),
  );
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/acceso");
  await page.getByLabel("Usuario", { exact: true }).fill("admin-prueba");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("Clave-Solo-Pruebas-2026");
  await page.getByRole("button", { name: "Ingresar al observatorio" }).click();
  await expect(
    page.getByRole("heading", {
      name: "Observatorio de Paz, Seguridad y Convivencia",
      exact: true,
    }),
  ).toBeVisible();
  const records = Array.from({ length: 36 }, (_, index) => ({
    title: "Registro municipal exclusivo " + (index + 1),
    date: "2026-11-10",
    municipality: index < 28 ? "Pasto" : "Tumaco",
    program: "Cultivos para la Paz",
    recordType: ["Actividad", "Operativo", "Feria"][index % 3],
    latitude: index === 0 ? null : 1.2136,
    longitude: index === 0 ? null : -77.2811,
    people: index < 28 ? 0 : 10000,
    families: 0,
    weaponsSeized: 0,
    weaponsVoluntary: 0,
    objective: "Verificar referencias municipales",
    summary: "Resumen exclusivo del registro " + (index + 1),
    pisccGoal: "Meta " + (index + 1),
  }));
  const saved = await page.request.post("/api/jornadas", {
    headers: { origin: new URL(page.url()).origin },
    data: records,
  });
  expect(saved.status()).toBe(201);
  const readRecords = async () =>
    (await (await page.request.get("/api/jornadas")).json()).activities.filter(
      (a: { program: string }) => a.program === "Cultivos para la Paz",
    );
  const before = await readRecords();
  expect(before).toHaveLength(36);
  await page.reload();
  await page
    .getByRole("combobox", { name: "Componente", exact: true })
    .selectOption("Cultivos para la Paz");
  const markers = page.locator(".municipal-marker");
  const rows = page.locator(".map-record-list .map-record");
  await expect(markers).toHaveCount(2);
  await expect(rows).toHaveCount(36);
  await expect(page.locator(".map-record-count")).toContainText(
    "36 acciones · 2 de 64 municipios",
  );
  await expect(page.locator("path[data-municipality]")).toHaveCount(64);
  const pasto = page.locator('.municipal-marker[data-municipality="Pasto"]');
  const tumaco = page.locator('.municipal-marker[data-municipality="Tumaco"]');
  expect(await pasto.getAttribute("data-anchor")).not.toBe(
    await tumaco.getAttribute("data-anchor"),
  );
  await expect(pasto).toHaveAttribute("aria-label", /referencia municipal/i);
  await pasto.click();
  await expect(rows).toHaveCount(28);
  await expect(
    page.getByLabel("Explorar municipio", { exact: true }),
  ).toHaveValue("Pasto");
  await page.getByRole("button", { name: "Ver todos", exact: true }).click();
  await expect(rows).toHaveCount(36);
  for (const record of before) {
    await page
      .locator('.map-record[data-activity-id="' + record.id + '"]')
      .click();
    const dialog = page.getByRole("dialog");
    await expect(
      dialog.getByRole("heading", { name: record.title, exact: true }),
    ).toBeVisible();
    await expect(dialog).toContainText(record.summary);
    await dialog.getByRole("button", { name: "Cerrar", exact: true }).click();
  }
  await page.locator(".map-record-list").evaluate((list) => {
    list.scrollTop = 0;
  });
  await page.locator(".map-panel").screenshot({
    path: testInfo.outputPath("acciones-36-registros.png"),
    animations: "disabled",
  });
  await page
    .getByRole("button", { name: "Mapa de calor", exact: true })
    .click();
  await expect(markers).toHaveCount(0);
  const heat = page.locator("canvas.leaflet-heatmap-layer");
  await expect(heat).toBeVisible();
  const pixels = await heat.evaluate((el: HTMLCanvasElement) => {
    const data = el
      .getContext("2d")!
      .getImageData(0, 0, el.width, el.height).data;
    let green = false,
      red = false,
      fade = false;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] > 120 && data[i + 1] > data[i]) green = true;
      if (data[i + 3] > 200 && data[i] > 180 && data[i + 1] < 60) red = true;
      if (data[i + 3] > 0 && data[i + 3] < 100) fade = true;
    }
    return { green, red, fade };
  });
  expect(pixels).toEqual({ green: true, red: true, fade: true });
  for (const [city, count] of [
    ["Pasto", "28"],
    ["Tumaco", "8"],
    ["Ipiales", "0"],
  ]) {
    await expect(
      page.locator('path[data-municipality="' + city + '"]'),
    ).toHaveAttribute("data-action-count", count);
  }
  await expect(page.locator(".map-record-count")).toContainText(
    "36 acciones · 2 de 64 municipios",
  );
  await expect(rows).toHaveCount(36);
  await expect(page.locator(".municipal-legend")).toContainText(
    "Acciones por municipio",
  );
  await page
    .getByLabel("Explorar municipio", { exact: true })
    .selectOption("Tumaco");
  await expect(rows).toHaveCount(8);
  await page.locator(".map-record-list").evaluate((list) => {
    list.scrollTop = 0;
  });
  await page.locator(".map-panel").screenshot({
    path: testInfo.outputPath("recurrencia-36-registros.png"),
    animations: "disabled",
  });
  await page
    .getByRole("button", { name: "Mapa de acciones", exact: true })
    .click();
  await expect(markers).toHaveCount(2);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(() =>
      page.locator(".leaflet-map").evaluate((element) => {
        const box = element.getBoundingClientRect();
        return [...element.querySelectorAll("path[data-municipality]")].every(
          (path) => {
            const bounds = path.getBoundingClientRect();
            return (
              bounds.left >= box.left &&
              bounds.right <= box.right &&
              bounds.top >= box.top &&
              bounds.bottom <= box.bottom
            );
          },
        );
      }),
    )
    .toBe(true);
  await expect(
    page.getByLabel("Explorar municipio", { exact: true }),
  ).toBeVisible();
  await page.getByLabel("Explorar municipio", { exact: true }).selectOption("");
  await expect(rows).toHaveCount(36);
  await rows.first().focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Cerrar", exact: true })
    .click();
  await page.locator(".map-panel").screenshot({
    path: testInfo.outputPath("acciones-movil.png"),
    animations: "disabled",
  });
  expect(await readRecords()).toEqual(before);
  expect(errors).toEqual([]);
});

test("Informes y entregas: 49 actas sin duplicar eventos, personas sin desglose, PDF y lectura móvil", async ({
  page,
  browser,
}, testInfo) => {
  test.setTimeout(120000);
  page.setDefaultTimeout(15000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/acceso");
  await page.getByLabel("Usuario", { exact: true }).fill("admin-prueba");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("Clave-Solo-Pruebas-2026");
  await page.getByRole("button", { name: "Ingresar al observatorio" }).click();
  await expect(
    page.getByRole("heading", {
      name: "Observatorio de Paz, Seguridad y Convivencia",
      exact: true,
    }),
  ).toBeVisible();
  const origin = new URL(page.url()).origin;
  const before = (await (await page.request.get("/api/jornadas")).json())
    .activities.length;
  await page.goto("/#componentes/banco-de-alimentos");
  await page
    .getByRole("button", { name: "Nuevo registro", exact: true })
    .click();
  let dialog = page.getByRole("dialog");
  await dialog
    .getByLabel("Título del registro", { exact: true })
    .fill("Jornada sintética sin cifra individual");
  await dialog.getByLabel("Fecha", { exact: true }).fill("2026-11-11");
  await dialog.getByLabel("Pasto", { exact: true }).check();
  await expect(
    dialog.getByLabel("Personas beneficiadas", { exact: true }),
  ).toHaveValue("");
  await dialog
    .getByLabel("Objetivo", { exact: true })
    .fill("Verificar trazabilidad de entregas sin distribuir el impacto.");
  await dialog
    .getByLabel("Resumen operativo y resultados", { exact: true })
    .fill("Registro de prueba con personas sin desagregar.");
  await dialog
    .getByRole("button", { name: "Registrar jornada", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  const journey = (
    await (await page.request.get("/api/jornadas")).json()
  ).activities.find(
    (a: { title: string }) =>
      a.title === "Jornada sintética sin cifra individual",
  );
  expect(journey.people).toBeNull();
  const secondCreated = await page.request.post("/api/jornadas", {
    headers: { origin },
    data: {
      ...journey,
      title: "Segunda jornada de la misma acta",
      program: "Cultivos para la Paz",
    },
  });
  expect(secondCreated.status()).toBe(201);
  const secondJourney = (
    await (await page.request.get("/api/jornadas")).json()
  ).activities.find(
    (a: { title: string }) => a.title === "Segunda jornada de la misma acta",
  );

  await expect(
    page.getByRole("tab", { name: "Entregas e impactos" }),
  ).toHaveCount(0);
  await page.getByText("Más opciones", { exact: true }).click();
  await page.getByRole("button", { name: "Crear o importar informe" }).click();
  const bundle = impactFixture("ui-impacto-" + Date.now());
  const file = {
    name: "informe-sintetico.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(bundle)),
  };
  await page
    .getByLabel("Importar informe JSON", { exact: true })
    .setInputFiles(file);
  dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("49 referencias de entregas");
  await expect(
    dialog.getByLabel("Estado del período", { exact: true }),
  ).toHaveValue("Pendiente");
  await dialog
    .getByLabel("Adjuntar informe general PDF (opcional)", { exact: true })
    .setInputFiles({
      name: "soporte-de-informe.pdf",
      mimeType: "application/pdf",
      buffer: pdfFixture(),
    });
  await dialog
    .getByRole("button", {
      name: "Guardar informe e importar entregas",
      exact: true,
    })
    .click();
  await expect(dialog).not.toBeVisible();
  await expect(page.locator(".delivery-card")).toHaveCount(49);
  await expect(page.locator(".impact-scope")).toContainText(
    "1.000 personas de impacto reportado",
  );
  await expect(page.locator(".impact-scope")).toContainText(
    "Período pendiente de aclarar",
  );
  expect(
    (await (await page.request.get("/api/jornadas")).json()).activities,
  ).toHaveLength(before + 2);
  await page
    .getByLabel("Importar informe JSON", { exact: true })
    .setInputFiles(file);
  await expect(
    page.locator(".impact-workspace").getByRole("alert"),
  ).toContainText("ya está registrado");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Nueva entrega", exact: true })
    .click();
  dialog = page.getByRole("dialog");
  await dialog
    .getByLabel("Nombre de la entrega", { exact: true })
    .fill("Entrega sin acta ni archivos");
  await expect(
    dialog.getByLabel("Número de acta (opcional)", { exact: true }),
  ).not.toHaveAttribute("required", "");
  await expect(dialog.locator('input[type="file"]')).toHaveCount(0);
  await dialog
    .getByRole("button", { name: "Guardar entrega", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  await expect(page.locator(".delivery-card")).toHaveCount(50);
  await page
    .getByRole("button", { name: "Editar entrega 001", exact: true })
    .click();
  dialog = page.getByRole("dialog");
  await expect(
    dialog.getByLabel("Fecha literal del documento", { exact: true }),
  ).toHaveValue("13 de agosto de 20206");
  await dialog
    .getByLabel("Añadir fecha confirmada", { exact: true })
    .fill("2026-05-20");
  await dialog
    .getByRole("button", { name: "Añadir fecha", exact: true })
    .click();
  await dialog
    .getByLabel("Buscar municipio de destino", { exact: true })
    .fill("Pasto");
  await dialog.getByLabel("Pasto", { exact: true }).check();
  await dialog
    .getByLabel("Buscar municipio de destino", { exact: true })
    .fill("Tumaco");
  await dialog.getByLabel("Tumaco", { exact: true }).check();
  await dialog
    .getByRole("button", { name: "Añadir producto", exact: true })
    .click();
  await dialog.getByLabel("Producto", { exact: true }).fill("Arroz");
  await dialog.getByLabel("Cantidad", { exact: true }).fill("2");
  await dialog.getByLabel("Unidad", { exact: true }).fill("bultos");
  await dialog
    .getByLabel("Vincular jornada " + journey.id, { exact: true })
    .check();
  await dialog
    .getByLabel("Vincular jornada " + secondJourney.id, { exact: true })
    .check();
  await dialog
    .getByLabel("Estado de revisión", { exact: true })
    .selectOption("Revisada");
  await dialog
    .getByRole("button", { name: "Guardar entrega", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  const first = page
    .locator(".delivery-card")
    .filter({ has: page.getByText("Acta 001 · Revisada", { exact: true }) });
  await expect(first).toContainText("Pasto · Tumaco");
  await expect(first).toContainText("Arroz: 2 bultos");
  await expect(first).toContainText(
    "Sin desagregar · impacto disponible por línea",
  );
  await first
    .getByRole("button", { name: /Ver jornada vinculada/ })
    .first()
    .click();
  dialog = page.getByRole("dialog");
  await expect(dialog.locator(".detail-stats")).toContainText("Sin desagregar");
  await dialog.getByRole("button", { name: "Cerrar", exact: true }).click();
  await page
    .getByRole("button", { name: "Previsualizar soporte PDF", exact: true })
    .click();
  dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("status")).toHaveText("Página 1 de 2");
  await dialog.getByRole("button", { name: "Cerrar", exact: true }).click();
  await page.getByLabel("Buscar entrega", { exact: true }).fill("001");
  await expect(page.locator(".delivery-card")).toHaveCount(1);
  await page.locator(".impact-workspace").screenshot({
    path: testInfo.outputPath("informe-entregas.png"),
    animations: "disabled",
  });
  await page
    .getByRole("button", { name: "Vista general", exact: true })
    .click();
  await expect(page.locator(".impact-overview")).toContainText(
    "1.000 personas reportadas",
  );
  await page
    .getByRole("combobox", { name: "Municipio", exact: true })
    .selectOption("Pasto");
  await expect(page.locator(".impact-overview")).toContainText(
    "Sin desglose para estos filtros",
  );
  await expect(
    page.locator(".impact-overview .impact-value"),
  ).not.toContainText("1.000");
  await page
    .getByRole("button", { name: "Consultar informes", exact: true })
    .click();
  await expect(
    page.getByRole("tab", { name: "Entregas e impactos", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await page.reload();
  await expect(
    page.getByRole("tab", { name: "Entregas e impactos", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  const created = await page.request.post("/api/usuarios", {
    headers: { origin },
    data: {
      username: "impact-lectura",
      name: "Consulta de informes",
      role: "Consulta",
      password: "Clave-Prueba-Impactos-2026",
    },
  });
  expect(created.status()).toBe(201);
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  try {
    const reader = await context.newPage();
    reader.on("pageerror", (e) => errors.push(e.message));
    await reader.goto("/acceso");
    await reader.getByLabel("Usuario", { exact: true }).fill("impact-lectura");
    await reader
      .getByLabel("Contraseña", { exact: true })
      .fill("Clave-Prueba-Impactos-2026");
    await reader
      .getByRole("button", { name: "Ingresar al observatorio" })
      .click();
    await expect(
      reader.getByRole("heading", {
        name: "Observatorio de Paz, Seguridad y Convivencia",
        exact: true,
      }),
    ).toBeVisible();
    await reader.goto("/#componentes/banco-de-alimentos/impactos");
    await reader.getByRole("button", { name: /Abrir informe/ }).click();
    await expect(reader.locator(".delivery-card")).toHaveCount(50);
    await expect(
      reader.getByRole("button", { name: "Nuevo informe", exact: true }),
    ).toHaveCount(0);
    await expect(
      reader.getByLabel("Importar informe JSON", { exact: true }),
    ).toHaveCount(0);
    await expect(
      reader.getByRole("button", { name: /Editar entrega/ }),
    ).toHaveCount(0);
    await expect(
      reader.getByRole("button", { name: /Eliminar entrega/ }),
    ).toHaveCount(0);
    await reader.getByLabel("Buscar entrega", { exact: true }).fill("001");
    await expect(reader.locator(".delivery-card")).toHaveCount(1);
    await reader.locator(".impact-workspace").screenshot({
      path: testInfo.outputPath("informe-consulta-movil.png"),
      animations: "disabled",
    });
    expect(
      await reader.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  } finally {
    await context.close();
  }
  expect(errors).toEqual([]);
});

test("Una actividad de Banco de Alimentos cubre nueve municipios, cuenta una sola vez y conserva los totales al filtrar y editar", async ({
  page,
}, testInfo) => {
  test.setTimeout(120000);
  page.setDefaultTimeout(15000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const tile = await sharp({
    create: { width: 256, height: 256, channels: 3, background: "#eef5f1" },
  })
    .png()
    .toBuffer();
  await page.route("https://tile.openstreetmap.org/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "image/png",
      headers: { "access-control-allow-origin": "*" },
      body: tile,
    }),
  );
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/acceso");
  await page.getByLabel("Usuario", { exact: true }).fill("admin-prueba");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("Clave-Solo-Pruebas-2026");
  await page.getByRole("button", { name: "Ingresar al observatorio" }).click();
  await expect(
    page.getByRole("heading", {
      name: "Observatorio de Paz, Seguridad y Convivencia",
      exact: true,
    }),
  ).toBeVisible();
  const read = async () =>
    (await (await page.request.get("/api/jornadas")).json()).activities;
  const before = (await read()).length;
  const title = "Actividad sintética de cobertura en nueve municipios";
  const destinations = [
    "Linares",
    "Guaitarilla",
    "El Peñol",
    "La Florida",
    "Taminango",
    "Policarpa",
    "Buesaco",
    "Belén",
    "Arboleda",
  ];
  await page.goto("/#componentes/banco-de-alimentos");
  await page
    .getByRole("button", { name: "Nuevo registro", exact: true })
    .click();
  let dialog = page.getByRole("dialog");
  await dialog.getByLabel("Título del registro", { exact: true }).fill(title);
  await dialog.getByLabel("Fecha", { exact: true }).fill("2026-09-03");
  for (const municipality of destinations) {
    await dialog
      .getByLabel("Buscar municipio de la actividad", { exact: true })
      .fill(municipality);
    await dialog.getByLabel(municipality, { exact: true }).check();
  }
  await dialog
    .getByLabel("Buscar municipio de la actividad", { exact: true })
    .fill("");
  await expect(dialog.locator(".activity-municipalities legend")).toContainText(
    "9 seleccionados",
  );
  await dialog.getByLabel("Personas beneficiadas", { exact: true }).fill("90");
  await dialog.getByLabel("Familias beneficiadas", { exact: true }).fill("9");
  await dialog
    .getByLabel("Objetivo", { exact: true })
    .fill("Registrar una sola intervención con varios municipios de destino.");
  await dialog
    .getByLabel("Resumen operativo y resultados", { exact: true })
    .fill(
      "Datos sintéticos para comprobar cobertura compartida sin multiplicar beneficiarios.",
    );
  await dialog
    .getByRole("button", { name: "Registrar jornada", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  let records = await read();
  expect(records).toHaveLength(before + 1);
  const record = records.find((a: { title: string }) => a.title === title);
  expect(record.municipalities).toEqual(destinations);
  expect(record.people).toBe(90);
  await page
    .getByRole("button", { name: "Vista general", exact: true })
    .click();
  await page
    .getByRole("combobox", { name: "Componente", exact: true })
    .selectOption("Banco de Alimentos");
  await page.getByLabel("Fecha inicial", { exact: true }).fill("2026-09-03");
  await page.getByLabel("Fecha final", { exact: true }).fill("2026-09-03");
  const kpi = (label: string) =>
    page.locator(".kpi-card").filter({ hasText: label }).locator(".kpi-value");
  await expect(kpi("Actividades ejecutadas")).toHaveText("1");
  await expect(kpi("Municipios con registros")).toContainText("9");
  await expect(kpi("Personas beneficiadas")).toHaveText("90");
  await expect(kpi("Familias beneficiadas")).toHaveText("9");
  await expect(page.locator(".map-record-count")).toContainText(
    "1 acción · 9 de 64 municipios",
  );
  await expect(page.locator(".municipal-marker")).toHaveCount(9);
  await expect(page.locator(".map-record")).toHaveCount(1);
  await page
    .getByRole("button", { name: "Mapa de calor", exact: true })
    .click();
  for (const name of destinations) {
    await expect(
      page.locator('path[data-municipality="' + name + '"]'),
    ).toHaveAttribute("data-action-count", "1");
    await expect(
      page.locator('path[data-municipality="' + name + '"]'),
    ).toHaveAttribute("fill-opacity", "0");
  }
  await expect(page.locator('path[data-municipality="Pasto"]')).toHaveAttribute(
    "data-action-count",
    "0",
  );
  await page.locator(".map-panel").screenshot({
    path: testInfo.outputPath("una-actividad-nueve-municipios.png"),
    animations: "disabled",
  });
  await page
    .getByRole("combobox", { name: "Municipio", exact: true })
    .selectOption("Belén");
  await expect(kpi("Actividades ejecutadas")).toHaveText("1");
  await expect(kpi("Personas beneficiadas")).toHaveText(
    "Sin desglose municipal",
  );
  await expect(kpi("Familias beneficiadas")).toHaveText(
    "Sin desglose municipal",
  );
  await expect(page.locator(".map-record-count")).toContainText(
    "1 acción · 1 de 64 municipios",
  );
  await expect(page.locator('path[data-municipality="Belén"]')).toHaveAttribute(
    "data-action-count",
    "1",
  );
  await expect(
    page.locator('path[data-municipality="Linares"]'),
  ).toHaveAttribute("data-action-count", "0");
  await expect(
    page.getByLabel("Explorar municipio", { exact: true }),
  ).toHaveValue("Belén");
  await expect(page.locator(".map-record")).toHaveCount(1);
  await page
    .getByRole("combobox", { name: "Municipio", exact: true })
    .selectOption("El Tambo");
  await expect(kpi("Actividades ejecutadas")).toHaveCount(0);
  await expect(page.locator(".map-record")).toHaveCount(0);
  await page
    .getByRole("combobox", { name: "Municipio", exact: true })
    .selectOption("");
  await expect(kpi("Personas beneficiadas")).toHaveText("90");
  await page.locator(".map-record").click();
  dialog = page.getByRole("dialog");
  for (const name of destinations) await expect(dialog).toContainText(name);
  await expect(dialog).toContainText(
    "No están distribuidos entre sus 9 municipios",
  );
  await dialog.getByRole("button", { name: "Cerrar", exact: true }).click();
  await page
    .getByRole("button", { name: "Jornadas y actividades", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Editar " + title, exact: true })
    .click();
  dialog = page.getByRole("dialog");
  await expect(
    dialog.locator('.activity-municipalities input[type="checkbox"]:checked'),
  ).toHaveCount(9);
  await dialog.getByLabel("Arboleda", { exact: true }).uncheck();
  await dialog
    .getByLabel("Buscar municipio de la actividad", { exact: true })
    .fill("Tumaco");
  await dialog.getByLabel("Tumaco", { exact: true }).check();
  await dialog
    .getByRole("button", { name: "Guardar cambios", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  records = await read();
  expect(records).toHaveLength(before + 1);
  const updated = records.find((a: { id: number }) => a.id === record.id);
  expect(updated.municipalities).toHaveLength(9);
  expect(updated.municipalities).toContain("Tumaco");
  expect(updated.municipalities).not.toContain("Arboleda");
  expect(updated.people).toBe(90);
  const downloadPromise = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Exportar datos", exact: true })
    .click();
  const download = await downloadPromise;
  const { readFile } = await import("node:fs/promises");
  const csv = await readFile((await download.path())!, "utf8");
  expect(csv.trim().split("\r\n")).toHaveLength(2);
  expect(csv).toContain("Tumaco");
  expect(csv).not.toContain("Arboleda");
  expect(csv).toContain("sin desglose municipal");
  await page.setViewportSize({ width: 390, height: 844 });
  await page
    .getByRole("button", { name: "Editar " + title, exact: true })
    .click();
  dialog = page.getByRole("dialog");
  await expect(
    dialog.locator('.activity-municipalities input[type="checkbox"]:checked'),
  ).toHaveCount(9);
  await dialog.screenshot({
    path: testInfo.outputPath("seleccion-municipios-movil.png"),
    animations: "disabled",
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await dialog.getByRole("button", { name: "Cerrar", exact: true }).click();
  expect(errors).toEqual([]);
});

test("FONSET registra, consulta y edita proyectos con costos COP y conserva el acceso de solo lectura", async ({
  page,
  browser,
}, testInfo) => {
  test.setTimeout(120000);
  page.setDefaultTimeout(15000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/acceso");
  await page.getByLabel("Usuario", { exact: true }).fill("admin-prueba");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("Clave-Solo-Pruebas-2026");
  await page.getByRole("button", { name: "Ingresar al observatorio" }).click();
  await expect(
    page.getByRole("heading", {
      name: "Observatorio de Paz, Seguridad y Convivencia",
      exact: true,
    }),
  ).toBeVisible();
  const before = await (await page.request.get("/api/jornadas")).json();
  await page.getByRole("button", { name: "FONSET", exact: true }).click();
  const workspace = page.locator(".fonset-workspace");
  const dialog = page.getByRole("dialog");
  const objective =
    "Fortalecer la convivencia ciudadana mediante formación y dotación comunitaria. ".repeat(
      7,
    ) + "Objetivo completo verificable.";
  const create = async (
    name: string,
    cost: string,
    status: string,
    purpose: string,
  ) => {
    await page
      .getByRole("button", { name: "Nuevo proyecto", exact: true })
      .click();
    await dialog.getByLabel("Nombre del proyecto", { exact: true }).fill(name);
    await dialog
      .getByLabel("Objetivo del proyecto", { exact: true })
      .fill(purpose);
    await dialog
      .getByLabel("Costo del proyecto (COP)", { exact: true })
      .fill(cost);
    await dialog
      .getByLabel("Estado del proyecto", { exact: true })
      .fill(status);
    await dialog
      .getByRole("button", { name: "Guardar proyecto", exact: true })
      .click();
    await expect(dialog).not.toBeVisible();
    await expect(
      workspace.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
  };
  await create(
    "Convivencia FONSET de prueba",
    "125000000.50",
    "En revisión del comité",
    objective,
  );
  await create(
    "Dotación FONSET de prueba",
    "1000000",
    "En ejecución",
    "Dotación comunitaria de prueba",
  );
  await expect(workspace.locator(".fonset-project-card")).toHaveCount(2);
  await expect(workspace.locator('[data-fonset-stat="cost"]')).toContainText(
    "126.000.000,50",
  );
  await workspace
    .getByLabel("Buscar proyecto", { exact: true })
    .fill("formación");
  await expect(workspace.locator(".fonset-project-card")).toHaveCount(1);
  await workspace
    .getByLabel("Filtrar proyectos por estado", { exact: true })
    .selectOption("En revisión del comité");
  await expect(workspace.locator('[data-fonset-stat="cost"]')).toContainText(
    "125.000.000,50",
  );
  await workspace
    .getByRole("button", { name: "Limpiar filtros", exact: true })
    .click();
  await expect(workspace.locator(".fonset-project-card")).toHaveCount(2);
  await workspace
    .getByRole("button", {
      name: "Ver proyecto Convivencia FONSET de prueba",
      exact: true,
    })
    .click();
  await expect(dialog.locator(".fonset-detail p")).toHaveText(objective);
  await dialog.getByRole("button", { name: "Cerrar", exact: true }).click();
  await workspace
    .getByRole("button", {
      name: "Editar proyecto Convivencia FONSET de prueba",
      exact: true,
    })
    .click();
  await dialog
    .getByLabel("Costo del proyecto (COP)", { exact: true })
    .fill("130000000.75");
  await dialog
    .getByLabel("Estado del proyecto", { exact: true })
    .fill("Finalizado por comité");
  await dialog
    .getByRole("button", { name: "Guardar proyecto", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  await expect(workspace.locator('[data-fonset-stat="cost"]')).toContainText(
    "131.000.000,75",
  );
  await page.reload();
  await expect(workspace.locator(".fonset-project-card")).toHaveCount(2);
  const stored = await (await page.request.get("/api/fonset")).json();
  expect(
    stored.projects.find(
      (p: { name: string }) => p.name === "Convivencia FONSET de prueba",
    ).costCents,
  ).toBe(13000000075);
  await workspace.screenshot({
    path: testInfo.outputPath("fonset-proyectos-desktop.png"),
    animations: "disabled",
  });
  const download = page.waitForEvent("download");
  await workspace
    .getByRole("button", { name: "Exportar proyectos CSV", exact: true })
    .click();
  expect((await download).suggestedFilename()).toBe("proyectos-fonset.csv");
  const created = await page.request.post("/api/usuarios", {
    headers: { origin: new URL(page.url()).origin },
    data: {
      username: "fonset-lectura",
      name: "Consulta FONSET",
      role: "Consulta",
      password: "Clave-Prueba-Fonset-2026",
    },
  });
  expect(created.status()).toBe(201);
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  try {
    const reader = await context.newPage();
    reader.on("pageerror", (e) => errors.push(e.message));
    await reader.goto("/acceso");
    await reader.getByLabel("Usuario", { exact: true }).fill("fonset-lectura");
    await reader
      .getByLabel("Contraseña", { exact: true })
      .fill("Clave-Prueba-Fonset-2026");
    await reader
      .getByRole("button", { name: "Ingresar al observatorio" })
      .click();
    await expect(
      reader.getByRole("heading", {
        name: "Observatorio de Paz, Seguridad y Convivencia",
        exact: true,
      }),
    ).toBeVisible();
    await reader.goto("/#fonset");
    const readonly = reader.locator(".fonset-workspace");
    await expect(readonly.locator(".fonset-project-card")).toHaveCount(2);
    await expect(
      readonly.getByRole("button", { name: "Nuevo proyecto", exact: true }),
    ).toHaveCount(0);
    await expect(
      readonly.getByRole("button", { name: /^Editar proyecto / }),
    ).toHaveCount(0);
    await expect(
      readonly.getByRole("button", { name: /^Eliminar proyecto / }),
    ).toHaveCount(0);
    await readonly
      .getByRole("button", {
        name: "Ver proyecto Convivencia FONSET de prueba",
        exact: true,
      })
      .click();
    await expect(
      reader.getByRole("dialog").locator(".fonset-detail p"),
    ).toHaveText(objective);
    await reader
      .getByRole("dialog")
      .getByRole("button", { name: "Cerrar", exact: true })
      .click();
    await readonly.screenshot({
      path: testInfo.outputPath("fonset-consulta-movil.png"),
      animations: "disabled",
    });
    expect(
      await reader.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  } finally {
    await context.close();
  }
  for (const name of [
    "Dotación FONSET de prueba",
    "Convivencia FONSET de prueba",
  ]) {
    await workspace
      .getByRole("button", { name: "Eliminar proyecto " + name, exact: true })
      .click();
    await expect(dialog).toContainText(name);
    await dialog
      .getByRole("button", { name: "Eliminar proyecto", exact: true })
      .click();
    await expect(dialog).not.toBeVisible();
    await expect(
      workspace.getByRole("heading", { name, exact: true }),
    ).toHaveCount(0);
  }
  await expect(
    workspace.getByRole("heading", {
      name: "Aún no hay proyectos FONSET registrados",
      exact: true,
    }),
  ).toBeVisible();
  expect(await (await page.request.get("/api/jornadas")).json()).toEqual(
    before,
  );
  expect(errors).toEqual([]);
});

test("Menú, gestión de boletines y revisión de pines de WhatsApp", async ({
  page,
}) => {
  await page.goto("/acceso");
  await page.getByLabel("Usuario", { exact: true }).fill("admin-prueba");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("Clave-Solo-Pruebas-2026");
  await page.getByRole("button", { name: "Ingresar al observatorio" }).click();
  const nav = page.getByRole("navigation", { name: "Navegación principal" });
  await expect(nav.getByRole("button")).toHaveText([
    "Vista general",
    "Observatorio",
    "FONSET",
    "Componentes",
    "Jornadas y actividades",
    "Comunicación estratégica",
    "Facebook",
  ]);
  await nav.getByText("Observatorio").click();
  await page.getByText("Administrar secciones", { exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Nueva sección").fill("Boletines regionales");
  await dialog.getByText("Crear sección").click();
  await expect(dialog).not.toBeVisible();
  await page
    .getByRole("button", { name: "Cargar publicación", exact: true })
    .click();
  await dialog
    .getByLabel("Título", { exact: true })
    .fill("Boletín para editar");
  await dialog
    .getByLabel("Tipo de publicación", { exact: true })
    .selectOption("Boletín diario");
  await dialog.getByLabel("Fecha de publicación").fill("2026-08-01");
  const kind = dialog.getByLabel("Tipo de publicación", { exact: true });
  const title = dialog.getByLabel("Título", { exact: true });
  await expect(title).toHaveValue("Boletín diario - 01/08/2026");
  await kind.selectOption("Boletín temático");
  await expect(title).toBeEditable();
  await expect(title).toHaveValue("Boletín para editar");
  await kind.selectOption("Boletín diario");
  await dialog.locator('input[type="file"]').setInputFiles({
    name: "edicion.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4\n%%EOF"),
  });
  await dialog.getByText("Cargar archivos", { exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await page
    .locator(".publication-card")
    .filter({ hasText: "Boletín diario - 01/08/2026" })
    .getByText("Editar título y sección", { exact: true })
    .click();
  await dialog.getByLabel("Fecha de publicación").fill("2026-08-02");
  await expect(dialog.getByLabel("Título de publicación")).toHaveValue(
    "Boletín diario - 02/08/2026",
  );
  await dialog.getByText("Guardar cambios").click();
  await expect(dialog).not.toBeVisible();
  await page
    .locator(".publication-card")
    .filter({ hasText: "Boletín diario - 02/08/2026" })
    .getByText("Editar título y sección", { exact: true })
    .click();
  await dialog
    .getByRole("combobox", { name: "Sección", exact: true })
    .selectOption("Boletines regionales");
  await dialog
    .getByLabel("Título de publicación")
    .fill("Boletín regional actualizado");
  await dialog.getByText("Guardar cambios").click();
  await expect(dialog).not.toBeVisible();
  await page.reload();
  await expect(
    page
      .locator(".publication-card")
      .filter({ hasText: "Boletín regional actualizado" }),
  ).toContainText("Boletines regionales");
  await nav.getByText("Jornadas y actividades").click();
  const pin =
    "📌 PIN INFORMATIVO 88\n● FECHA: 5 de enero de 2026\n● LUGAR: Pasto y Tumaco\n● ACTIVIDAD: Jornada regional PISCC\n● OBJETIVO: Apoyo\n● RESULTADOS: Encuentro regional";
  async function preview() {
    await page.getByText("Importar PIN de WhatsApp").click();
    await dialog.getByLabel("Mensajes de WhatsApp").fill(pin + "\n" + pin);
    await dialog.getByText("Revisar reportes").click();
  }
  await preview();
  await expect(dialog.getByRole("status")).toContainText("1 de 2 listos");
  await expect(dialog.getByLabel("Quitar Pasto")).toBeVisible();
  await expect(dialog.getByLabel("Quitar Tumaco")).toBeVisible();
  await dialog.getByLabel("Añadir municipio").selectOption("Ipiales");
  page.once("dialog", (d) => d.accept());
  await dialog.getByText("Importar 1 seleccionados").click();
  await expect(dialog).not.toBeVisible();
  await expect(
    page.getByText("Jornada regional PISCC", { exact: true }),
  ).toHaveCount(1);
  await preview();
  await expect(dialog.getByRole("status")).toHaveText(
    "0 de 2 listos · 2 duplicados",
  );
});

test("Nueva jornada distingue jornadas, PIN y archivos dañados sin guardar ni reutilizar la carga anterior", async ({
  page,
}) => {
  await page.goto("/acceso");
  await page.getByLabel("Usuario", { exact: true }).fill("admin-prueba");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("Clave-Solo-Pruebas-2026");
  await page.getByRole("button", { name: "Ingresar al observatorio" }).click();
  await page
    .getByRole("button", { name: "Nueva jornada", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByText("Asistir carga desde boletín o archivo").click();
  const load = (text: string) =>
    dialog.locator("input[type=file]").setInputFiles({
      name: "reporte.json",
      mimeType: "application/json",
      buffer: Buffer.from(text),
    });
  const item = {
    title: "Taller de revisión",
    date: "05/12/2026",
    municipality: "Pasto",
    program: "PISCC",
    people: null,
    families: 0,
    weaponsSeized: 0,
    weaponsVoluntary: 0,
    objective: "Revisar",
    summary: "Se revisó el reporte",
  };
  await load(JSON.stringify([item]));
  await expect(dialog.getByText("1 jornada validada")).toBeVisible();
  await dialog.getByText("Revisar jornadas del archivo").click();
  await expect(dialog.getByText(/2026-12-05 · Taller/)).toBeVisible();
  await load(JSON.stringify(item) + " texto de más");
  await expect(dialog.getByRole("alert")).toContainText("JSON válido");
  await expect(dialog.getByText("Confirmar importación")).toHaveCount(0);
  await load(
    JSON.stringify([
      {
        pin_numero: 30,
        texto_completo: "PIN INFORMATIVO 30",
        campos: {
          FECHA: "3 de octubre de 2026",
          LUGAR: "Pasto",
          ACTIVIDAD: "Taller de revisión",
          OBJETIVO: "Revisar",
          RESULTADOS: "Se revisó el reporte",
          COMPONENTE: "PISCC",
        },
      },
    ]),
  );
  await expect(dialog.getByRole("status")).toContainText("1 de 1 listos");
  await expect(dialog.getByLabel("Título del registro")).toHaveValue(
    item.title,
  );
  await expect(dialog.locator("input[type=date]")).toHaveValue("2026-10-03");
  await expect(dialog.getByLabel("Resumen operativo y resultados")).toHaveValue(
    item.summary,
  );
  await expect(dialog.getByLabel("Quitar Pasto")).toBeVisible();
});

test("La carga de PIN valida el archivo de jornadas, omite repeticiones y rechaza fragmentos", async ({
  page,
}) => {
  await page.goto("/acceso");
  await page.getByLabel("Usuario", { exact: true }).fill("admin-prueba");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("Clave-Solo-Pruebas-2026");
  await page.getByRole("button", { name: "Ingresar al observatorio" }).click();
  await page
    .getByRole("button", { name: "Jornadas y actividades", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  const item = {
    title: "Validación de carga masiva",
    date: "2026-12-05",
    municipality: "Pasto",
    program: "PISCC",
    people: null,
    families: 0,
    weaponsSeized: 0,
    weaponsVoluntary: 0,
    objective: "Revisión",
    summary: "Prueba de lote",
  };
  const upload = async (text: string) =>
    dialog.locator("input[type=file]").setInputFiles({
      name: "chat_pines_extraidos.json",
      mimeType: "application/json",
      buffer: Buffer.from(text),
    });
  const open = () => page.getByText("Importar PIN de WhatsApp").click();
  await open();
  await upload("  },\n  " + JSON.stringify(item) + "]");
  await expect(dialog.getByRole("alert")).toContainText("Falta el inicio");
  await expect(dialog.getByText("Confirmar importación")).toHaveCount(0);
  await upload(JSON.stringify([item, item]));
  await expect(
    dialog.getByText(/Por importar · 1 · Repetidas que se omitirán · 1/),
  ).toBeVisible();
  await dialog.getByText("Confirmar importación").click();
  await expect(dialog).not.toBeVisible();
  await open();
  await upload(JSON.stringify([item]));
  await expect(dialog.getByText("Confirmar importación")).toBeDisabled();
});

test("Facebook institucional y mapa de influencia exclusivo del Observatorio", async ({
  page,
}) => {
  const tile = await sharp({
    create: { width: 256, height: 256, channels: 3, background: "#375041" },
  })
    .png()
    .toBuffer();
  const providers = new Set<string>();
  await page.route(
    /^https:\/\/(tile\.openstreetmap\.org|server\.arcgisonline\.com)\//,
    async (route) => {
      const url = new URL(route.request().url());
      providers.add(
        url.hostname === "tile.openstreetmap.org"
          ? "osm"
          : url.pathname.split("/MapServer")[0].split("/").pop()!,
      );
      await route.fulfill({
        status: 200,
        contentType: "image/png",
        headers: { "access-control-allow-origin": "*" },
        body: tile,
      });
    },
  );
  await page.goto("/acceso");
  await page.getByLabel("Usuario", { exact: true }).fill("admin-prueba");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("Clave-Solo-Pruebas-2026");
  await page.getByRole("button", { name: "Ingresar al observatorio" }).click();
  const nav = page.getByRole("navigation", { name: "Navegación principal" });
  await expect.poll(() => providers.has("osm")).toBe(true);
  expect(providers.has("World_Imagery")).toBe(false);
  const target = await page.evaluate(() => {
    let opened = "";
    window.open = (url) => {
      opened = String(url);
      return null;
    };
    (
      Array.from(document.querySelectorAll("nav button")).find(
        (b) => b.textContent === "Facebook",
      ) as HTMLButtonElement
    ).click();
    return opened;
  });
  expect(target).toBe("https://www.facebook.com/SubseSeguridadCiudadana");
  const reportFile = await page.request.post("/api/media", {
    headers: { Origin: "http://127.0.0.1:3139" },
    multipart: {
      kind: "documento",
      program: "Observatorio",
      title: "Documento del Observatorio",
      file: {
        name: "documento.pdf",
        mimeType: "application/pdf",
        buffer: pdfFixture(),
      },
    },
  });
  expect(reportFile.status()).toBe(201);
  const upload = await page.request.post("/api/media", {
    headers: { Origin: "http://127.0.0.1:3139" },
    multipart: {
      kind: "mapa-influencia",
      program: "Observatorio",
      title: "Mapa de grupos armados",
      caption: "Cartografía de referencia",
      file: { name: "mapa.png", mimeType: "image/png", buffer: tile },
    },
  });
  expect(upload.status()).toBe(201);
  await page.reload();
  await nav.getByText("Observatorio", { exact: true }).click();
  await expect(page.getByRole("tab", { name: "Mapa de calor" })).toBeVisible();
  const rows = [
    ["Observatorio", "Mesa de trabajo", "Mesa técnica del Observatorio"],
    ["Observatorio", "Noticia", "Comunicado del Observatorio"],
    ["PISCC", "Actividad", "Gestión unificada"],
  ].map(([program, recordType, title]) => ({
    program,
    recordType,
    title,
    municipality: "Pasto",
    date: "2026-11-26",
    objective: "Planificación regional",
    summary: "Seguimiento territorial",
    people: null,
    families: 0,
    weaponsSeized: 0,
    weaponsVoluntary: 0,
  }));
  expect(
    (
      await page.request.post("/api/jornadas", {
        headers: { Origin: "http://127.0.0.1:3139" },
        data: rows,
      })
    ).status(),
  ).toBe(201);
  await page.reload();
  await nav.getByText("Observatorio", { exact: true }).click();
  await expect(page.getByRole("tab")).toHaveText([
    "Resumen",
    "Mesas de trabajo",
    "Noticias",
    "Documentos",
    "Mapa de calor",
    "Delitos",
  ]);
  const panel = page.locator(".influence-panel");
  await page.getByRole("tab", { name: "Mapa de calor" }).click();
  await expect(
    panel.getByRole("heading", { name: "Mapa de grupos armados" }),
  ).toBeVisible();
  await expect(panel.getByRole("listitem")).toHaveCount(5);
  const image = panel.locator(".leaflet-image-layer");
  await expect(image).toHaveJSProperty("naturalWidth", 256);
  const width = () => image.evaluate((el) => el.getBoundingClientRect().width);
  const original = await width();
  await panel.getByRole("button", { name: "Acercar mapa" }).click();
  await expect.poll(width).toBeGreaterThan(original);
  await panel.getByRole("button", { name: "Ajustar" }).click();
  await expect.poll(width).toBe(original);
  expect(providers.has("World_Imagery")).toBe(false);
  await expect(
    page.locator(".municipal-marker, .map-record, .leaflet-heatmap-layer"),
  ).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 850 });
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBe(390);
  await expect(image).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 900 });
  const meetings = page.getByRole("tab", { name: "Mesas de trabajo" });
  await meetings.click();
  await page.getByRole("button", { name: "Ver detalle", exact: true }).click();
  await page.getByRole("button", { name: "Editar jornada" }).click();
  const edit = page.getByRole("dialog");
  await edit
    .getByLabel("Tipo de registro", { exact: true })
    .selectOption("Feria");
  await edit.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(edit).not.toBeVisible();
  await expect(meetings).toHaveCount(0);
  const summary = page.getByRole("tab", { name: "Resumen" });
  await expect(summary).toHaveAttribute("aria-selected", "true");
  await summary.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Ferias" })).toBeFocused();
  await page.goto("/#componentes/piscc");
  await expect(
    page.getByRole("heading", { name: "Acción Unificada", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("tab", { name: "Mapa de calor" })).toHaveCount(0);
});

test("Noticias de X requieren revisión y ocultan contadores vacíos", async ({
  page,
}) => {
  const url = "https://x.com/AndresPB1981/status/1900000000000000001";
  await page.goto("/acceso");
  await page.getByLabel("Usuario", { exact: true }).fill("admin-prueba");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("Clave-Solo-Pruebas-2026");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Ingresar al observatorio").click();
  await page
    .getByRole("navigation", { name: "Navegación principal" })
    .getByRole("button", { name: "Observatorio", exact: true })
    .click();
  await page.getByRole("tab", { name: "Resumen" }).click();
  await expect(
    page.getByRole("tab", { name: "Entregas e impactos" }),
  ).toHaveCount(0);
  await expect(
    page.locator(".component-summary strong").filter({ hasText: /^0$/ }),
  ).toHaveCount(0);
  await button("Noticia desde X").click();
  const dialog = page.getByRole("dialog");
  const read = async () =>
    (await (await page.request.get("/api/jornadas")).json()).activities;
  const before = await read();
  await dialog.getByLabel("Enlace de X").fill("https://x.com/otra/status/456");
  await button("Revisar publicación").click();
  await expect(dialog.getByRole("alert")).toContainText("@AndresPB1981");
  const search = new URL(
    (await dialog
      .getByRole("link", { name: /Buscar #LaPrimeraAlDía/ })
      .getAttribute("href"))!,
  );
  expect(search.origin + search.pathname).toBe("https://x.com/search");
  expect(search.searchParams.get("q")).toBe(
    "from:AndresPB1981 #LaPrimeraAlDía",
  );
  for (const [suffix, message] of [
    ["2", "#LaPrimeraAlDía"],
    ["3", "No se pudo verificar"],
  ]) {
    await dialog.getByLabel("Enlace de X").fill(url.slice(0, -1) + suffix);
    await button("Revisar publicación").click();
    await expect(dialog.getByRole("alert")).toContainText(message);
    await expect(button("Publicar en Nariño 360")).toHaveCount(0);
  }
  await dialog.getByLabel("Enlace de X").fill(url + "?s=20");
  await button("Revisar publicación").click();
  await expect(dialog.getByLabel("Título de la noticia")).toHaveValue("");
  await dialog.getByLabel("Título de la noticia").fill("Borrador descartado");
  await button("Cambiar enlace").click();
  await dialog.getByLabel("Enlace de X").fill(url);
  await button("Revisar publicación").click();
  await expect(dialog.getByLabel("Título de la noticia")).toHaveValue("");
  await expect(dialog.getByLabel("Resumen de la noticia")).toHaveValue(
    "Texto para revisar #LaPrimeraAlDía",
  );
  await dialog
    .getByLabel("Título de la noticia")
    .fill("Noticia local de prueba");
  await dialog.getByLabel("Resumen de la noticia").fill("Resumen revisado");
  await dialog
    .getByRole("combobox", { name: "Municipio" })
    .selectOption("Pasto");
  await expect(
    dialog.getByRole("combobox", { name: "Componente" }),
  ).toHaveValue("Observatorio");
  await button("Publicar en Nariño 360").click();
  await expect(dialog).toBeVisible();
  expect(await read()).toHaveLength(before.length);
  await dialog.getByRole("checkbox").check();
  await button("Publicar en Nariño 360").click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole("tab", { name: "Noticias" }).click();
  const card = page
    .locator(".component-record")
    .filter({ hasText: "Noticia local de prueba" });
  await expect(card.getByRole("link")).toHaveAttribute("href", url);
  await expect(card).toContainText("Resumen revisado");
  await button("Noticia desde X").click();
  await dialog.getByLabel("Enlace de X").fill(url);
  await button("Revisar publicación").click();
  await expect(dialog.getByRole("alert")).toContainText("ya está registrada");
  expect(await read()).toHaveLength(before.length + 1);
});

test("Consejos de seguridad por municipio y por sesión en la vista general", async ({
  page,
}) => {
  await page.goto("/acceso");
  await page.getByLabel("Usuario", { exact: true }).fill("admin-prueba");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("Clave-Solo-Pruebas-2026");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Ingresar al observatorio").click();
  await button("Jornadas y actividades").click();
  const dialog = page.getByRole("dialog");
  for (const place of ["", "Taminango", "Leiva", "Pasto"]) {
    await button("Nueva jornada").click();
    await dialog
      .getByLabel("Tipo de registro")
      .selectOption("Consejo de seguridad");
    await expect(dialog.getByLabel("Componente", { exact: true })).toHaveCount(
      0,
    );
    await expect(dialog.getByRole("textbox", { name: "Objetivo" })).toHaveCount(
      0,
    );
    await dialog.getByLabel("Fecha", { exact: true }).fill("2026-04-03");
    if (place === "Pasto") {
      await dialog
        .getByRole("checkbox", { name: "Pasto", exact: true })
        .check();
    } else if (place) {
      await dialog.getByLabel("Alcance del consejo").selectOption("Cordillera");
      await dialog.getByLabel("Municipio de la Cordillera").selectOption(place);
    } else
      await dialog
        .getByLabel("Alcance del consejo")
        .selectOption("Departamental");
    await button("Registrar consejo de seguridad").click();
    await expect(dialog).toHaveCount(0);
  }
  await button("Consejos de seguridad").click();
  await expect(page.locator("tbody tr")).toHaveCount(4);
  await expect(button("Consejo de seguridad Cordillera - Leiva")).toBeVisible();
  await button("Consejo de seguridad departamental").click();
  await expect(dialog).not.toContainText("Objetivo");
  await button("Cerrar").click();
  await button("Vista general").click();
  await page
    .getByLabel("Filtrar tipo de registro")
    .selectOption("Consejo de seguridad");
  await expect(
    page
      .locator(".kpi-card")
      .filter({ hasText: "Consejos de seguridad" })
      .locator(".kpi-value"),
  ).toHaveText("3");
  await expect(page.locator(".map-record-count")).toContainText(
    "3 acciones · 3 de 64 municipios",
  );
  await expect(page.locator(".map-record-list")).not.toContainText(
    "departamental",
  );
});

test("Totales institucionales y consejos sin fecha en la consulta general", async ({
  page,
}) => {
  await page.goto("/acceso");
  await page.getByLabel("Usuario", { exact: true }).fill("admin-prueba");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("Clave-Solo-Pruebas-2026");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Ingresar al observatorio").click();
  const reported = page.getByRole("region", {
    name: "Totales institucionales",
  });
  await expect(reported.locator(".kpi-value")).toHaveText([
    "7.831",
    "15",
    "$7.072.321.869",
  ]);
  await page.setViewportSize({ width: 360, height: 800 });
  expect(
    await reported
      .locator(".kpi-value")
      .evaluateAll((nodes) =>
        nodes.every((n) => n.scrollWidth <= n.clientWidth),
      ),
  ).toBe(true);
  await page.setViewportSize({ width: 1440, height: 900 });
  await button("Jornadas y actividades").click();
  await button("Nueva jornada").click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByLabel("Tipo de registro")
    .selectOption("Consejo de seguridad");
  await dialog.getByLabel("Sin fecha", { exact: true }).check();
  await expect(dialog.getByLabel("Fecha", { exact: true })).toBeDisabled();
  await dialog.getByRole("checkbox", { name: "Córdoba", exact: true }).check();
  await button("Registrar consejo de seguridad").click();
  await expect(dialog).toHaveCount(0);
  const row = page
    .getByRole("row")
    .filter({ hasText: "Consejo de seguridad Córdoba" });
  await expect(row).toContainText("Sin fecha");
  await button("Vista general").click();
  await page
    .getByLabel("Filtrar tipo de registro")
    .selectOption("Consejo de seguridad");
  await expect(reported).toHaveCount(0);
  const record = page
    .locator(".map-record")
    .filter({ hasText: "Consejo de seguridad Córdoba" });
  await expect(record).toContainText("Sin fecha");
  await page.getByLabel("Fecha final").fill("2026-12-31");
  await expect(record).toHaveCount(0);
  await page.getByLabel("Fecha final").fill("");
  await expect(record).toHaveCount(1);
  await page.getByLabel("Fecha inicial").fill("2026-01-01");
  await expect(record).toHaveCount(0);
});

test("Vista general concilia jornadas e informe sin crear acciones en el mapa", async ({
  page,
}) => {
  await page.goto("/acceso");
  await page.getByLabel("Usuario", { exact: true }).fill("admin-prueba");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("Clave-Solo-Pruebas-2026");
  await page.getByRole("button", { name: "Ingresar al observatorio" }).click();
  const kpi = (name: string) =>
    page.locator(".kpi-card").filter({ hasText: name }).locator(".kpi-value");
  await expect(page.locator(".reported-kpis .kpi-note")).toHaveText([
    "Banco de alimentos",
    "Juega, Crece, Aprende Seguro",
    "FONSET",
  ]);
  const headers = { Origin: new URL(page.url()).origin };
  const title = "Sesión sintética ya incluida";
  expect(
    (
      await page.request.post("/api/jornadas", {
        headers,
        data: {
          date: "2026-01-10",
          title,
          objective: "Prueba de suma",
          summary: "Prueba del indicador",
          municipality: "Pasto",
          program: "Cultivos para la Paz",
          people: 210,
          families: 0,
          weaponsVoluntary: 0,
          weaponsSeized: 0,
        },
      })
    ).status(),
  ).toBe(201);
  await page.reload();
  await expect(kpi("Personas beneficiadas")).toBeVisible();
  const count = async (name: string) =>
    Number(
      (await kpi(name).textContent())!.split("/")[0].replaceAll(".", "").trim(),
    );
  const base = await count("Personas beneficiadas");
  const coverage = await count("Municipios con registros");
  const { activities } = await (await page.request.get("/api/jornadas")).json();
  const missing = [
    "Aldana",
    "Ancuya",
    "Providencia",
    "San Pablo",
    "Funes",
    "Gualmatán",
  ].find(
    (name) =>
      !activities.some(
        (a: { municipalities?: string[]; municipality: string }) =>
          (a.municipalities ?? [a.municipality]).includes(name),
      ),
  )!;
  expect(missing).toBeTruthy();
  const id = activities.find((a: { title: string }) => a.title === title).id;
  const report = {
    ...impactFixture("informe-conciliado").report,
    overview: { municipalities: ["Pasto", missing], includedActivityIds: [id] },
  };
  expect(
    (
      await page.request.post("/api/impactos", { headers, data: report })
    ).status(),
  ).toBe(201);
  await page.reload();
  await expect(kpi("Personas beneficiadas")).toBeVisible();
  expect(await count("Personas beneficiadas")).toBe(base + 1000 - 210);
  expect(await count("Municipios con registros")).toBe(coverage + 1);
  await expect(page.locator(".coverage-note")).toContainText(missing);
  await expect(page.locator(".map-record-count")).toContainText(
    coverage + " de 64 municipios",
  );
  await expect(page.locator(".kpi-grid")).not.toContainText(
    /Referencia de intervención|sin desagregar|Meta:|Ref\. 194|La Cordillera cuenta/i,
  );
  await page
    .getByRole("combobox", { name: "Municipio", exact: true })
    .selectOption(missing);
  expect(await count("Municipios con registros")).toBe(1);
  await expect(kpi("Personas beneficiadas")).toHaveCount(0);
  await expect(page.locator(".map-record")).toHaveCount(0);
});

test("Publicaciones de Comunicación estratégica muestra imágenes, videos y enlaces sin mezclarlos con evidencias", async ({
  page,
}, testInfo) => {
  await page.goto("/acceso");
  await page.getByLabel("Usuario", { exact: true }).fill("admin-prueba");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("Clave-Solo-Pruebas-2026");
  await page.getByRole("button", { name: "Ingresar al observatorio" }).click();
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Comunicación estratégica").click();
  await button("Publicaciones").click();
  await expect(page).toHaveURL(/#publicaciones$/);
  await expect(button("Publicaciones")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Aún no hay publicaciones")).toBeVisible();
  const source = "https://www.facebook.com/SubseSeguridadCiudadana/posts/123";
  const dlg = page.getByRole("dialog");
  const png = await sharp({
    create: { width: 320, height: 180, channels: 3, background: "#10a13b" },
  })
    .png()
    .toBuffer();
  for (const type of ["Enlace", "Imagen", "Video"]) {
    await button("Nueva publicación").click();
    await dlg
      .getByLabel("Título", { exact: true })
      .fill("Comunicaciones " + type);
    await dlg.getByLabel("Fecha de publicación").fill("2026-12-17");
    if (type === "Enlace") {
      await dlg.getByLabel("Enlace a la publicación").fill(source);
      await expect(dlg.getByAltText("Vista previa del enlace")).toBeVisible();
      await expect(dlg.getByLabel("Descripción")).toHaveValue(
        "Acciones & resultados",
      );
      await expect(dlg.getByLabel("Título", { exact: true })).toHaveValue(
        "Comunicaciones Enlace",
      );
    } else
      await dlg
        .locator("input[type=file]")
        .setInputFiles(
          type === "Imagen"
            ? { name: "afiche.png", mimeType: "image/png", buffer: png }
            : "tests/fixtures/green.webm",
        );
    await button("Publicar").click();
    await expect(dlg).toHaveCount(0);
  }
  await page.reload();
  const cards = page.locator(".comm-posts .publication-card");
  await expect(cards).toHaveCount(3);
  await expect(
    page.getByRole("link", { name: "Ver en Facebook" }),
  ).toHaveAttribute("href", source);
  await expect(cards.locator(".comm-cover")).toHaveAttribute("href", source);
  await expect(cards.locator(".comm-cover img")).toHaveJSProperty(
    "naturalWidth",
    320,
  );
  await expect(cards.getByText("Acciones & resultados")).toBeVisible();
  await page
    .getByRole("combobox", { name: "Formato", exact: true })
    .selectOption("Enlace");
  await expect(cards).toHaveCount(1);
  await button("Restablecer").click();
  await button("Ampliar Comunicaciones Imagen").click();
  await expect(dlg.getByRole("img")).toBeVisible();
  await button("Cerrar").click();
  const player = page.locator(".comm-posts video");
  await expect
    .poll(() => player.evaluate((video: HTMLVideoElement) => video.videoWidth))
    .toBe(160);
  await player.evaluate(async (video: HTMLVideoElement) => {
    video.muted = true;
    await video.play();
  });
  await expect
    .poll(() => player.evaluate((video: HTMLVideoElement) => video.currentTime))
    .toBeGreaterThan(0);
  await button("Editar Comunicaciones Enlace").click();
  await dlg
    .getByLabel("Título", { exact: true })
    .fill("Comunicaciones Campaña");
  await button("Guardar cambios").click();
  await expect(page.getByText("Comunicaciones Campaña")).toBeVisible();
  await page.getByLabel("Buscar publicación").fill("campana");
  await expect(cards).toHaveCount(1);
  await button("Restablecer").click();
  await page
    .getByRole("combobox", { name: "Formato", exact: true })
    .selectOption("Imagen");
  await expect(cards).toHaveCount(1);
  await button("Restablecer").click();
  await button("Mural de evidencias").click();
  await expect(page.getByText("Comunicaciones Imagen")).toHaveCount(0);
  await button("Publicaciones").click();
  await page.setViewportSize({ width: 390, height: 820 });
  await expect(cards).toHaveCount(3);
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    )
    .toBe(true);
  await expect
    .poll(() =>
      page
        .locator(".sidebar")
        .evaluate((el) => el.getBoundingClientRect().right),
    )
    .toBeLessThanOrEqual(0);
  await page.screenshot({
    path: testInfo.outputPath("comunicacion.png"),
    fullPage: true,
  });
  page.once("dialog", (d) => d.accept());
  await button("Eliminar Comunicaciones Imagen").click();
  await expect(cards).toHaveCount(2);
  const r = await page.request.post("/api/auth", {
    headers: { origin: new URL(page.url()).origin },
    data: {
      action: "guest",
      firstName: "Lectura",
      lastName: "Medios",
      entity: "Prueba",
      position: "Consulta",
    },
  });
  expect(r.status()).toBe(200);
  await page.reload();
  await expect(cards).toHaveCount(2);
  await expect(button("Nueva publicación")).toHaveCount(0);
  await expect(page.locator(".comm-posts .publication-delete")).toHaveCount(0);
});

test("El componente Observatorio y sus rutas solo están disponibles para los roles autorizados", async ({
  page,
  request,
}) => {
  const headers = { origin: "http://127.0.0.1:3139" };
  const setup = await request.post("/api/auth", {
    headers,
    data: {
      action: "login",
      username: "admin-prueba",
      password: "Clave-Solo-Pruebas-2026",
    },
  });
  expect(setup.ok()).toBe(true);
  const map = await request.post("/api/media", {
    headers,
    multipart: {
      kind: "mapa-influencia",
      program: "Observatorio",
      title: "Referencia reservada",
      file: {
        name: "mapa.png",
        mimeType: "image/png",
        buffer: await sharp({
          create: {
            width: 100,
            height: 100,
            channels: 3,
            background: "#234876",
          },
        })
          .png()
          .toBuffer(),
      },
    },
  });
  expect(map.status()).toBe(201);
  const mapTab = page.getByRole("tab", { name: "Mapa de calor" });
  await page.goto("/acceso");
  await page.getByRole("button", { name: "Invitado", exact: true }).click();
  await page.getByLabel("Nombre", { exact: true }).fill("Ana");
  await page.getByLabel("Apellido", { exact: true }).fill("Prueba");
  await page.getByLabel("Entidad u organización").fill("Entidad invitada");
  await page.getByLabel("Cargo o vínculo").fill("Invitada");
  await page
    .getByRole("button", { name: "Registrar ingreso y continuar" })
    .click();
  const nav = page.getByRole("navigation", { name: "Navegación principal" });
  const menu = nav.getByText("Observatorio", { exact: true });
  async function checkRestricted() {
    await expect(nav).toBeVisible();
    await expect(menu).toHaveCount(0);
    await expect(
      page
        .locator(".program-card, .municipal-legend, select option")
        .filter({ hasText: "Observatorio" }),
    ).toHaveCount(0);
    await nav.getByText("Componentes", { exact: true }).click();
    await expect(page.locator(".component-card")).toHaveCount(3);
    await expect(
      page.getByRole("button", { name: "Abrir componente Observatorio" }),
    ).toHaveCount(0);
    for (const hash of [
      "observatorio",
      "componentes/observatorio",
      "componentes/observatorio/impactos",
    ]) {
      await page.goto("/#" + hash);
      await expect(page).toHaveURL(/#resumen$/);
      await expect(page.getByRole("tab", { name: "Resumen" })).toHaveCount(0);
      await expect(page.getByRole("tab", { name: "Delitos" })).toHaveCount(0);
      await expect(mapTab).toHaveCount(0);
    }
  }
  await checkRestricted();
  const login = async (username: string) => {
    const result = await page.request.post("/api/auth", {
      headers,
      data: { action: "login", username, password: "Clave-Solo-Pruebas-2026" },
    });
    expect(result.ok()).toBe(true);
  };
  await login("admin-prueba");
  const r = await page.request.put("/api/delitos", {
    headers,
    data: {
      revision: 0,
      cells: [
        ["2026-01-15", 0, 0, 0, 0, 0, 7],
        ["2026-02-03", 11, 1, 1, 3, 1, 8],
      ],
    },
  });
  expect(r.status()).toBe(200);
  await page.reload();
  await menu.click();
  await page.getByRole("tab", { name: "Delitos" }).click();
  await expect(
    page.getByRole("button", { name: "Actualizar matriz" }),
  ).toBeVisible();
  const total = page.locator(".crime-kpis strong").first();
  await expect(total).toHaveText("15");
  await page.getByRole("button", { name: "Actualizar matriz" }).click();
  const modal = page.getByRole("dialog");
  await modal.locator('input[type="file"]').setInputFiles({
    name: "prueba.xlsx",
    mimeType: "application/octet-stream",
    buffer: Buffer.from([0xd0, 0xcf, 0x11, 0xe0]),
  });
  await expect(modal.getByLabel("Contraseña del Excel")).toHaveAttribute(
    "type",
    "password",
  );
  await page.keyboard.press("Escape");
  await expect(modal).toHaveCount(0);
  await page.getByLabel("Tipo de delito").selectOption("Amenazas");
  await expect(total).toHaveText("8");
  await page.getByRole("button", { name: "Borrar filtros" }).click();
  await expect(total).toHaveText("15");
  const historical = await page.request.put("/api/delitos", {
    headers,
    data: { revision: 1, cells: [["2019-01-01", 0, 0, 0, 0, 0, 3]] },
  });
  expect(historical.status()).toBe(200);
  await page.reload();
  await page.getByRole("tab", { name: "Delitos" }).click();
  await expect(total).toHaveText("18");
  await expect(page.getByText("Evolución anual")).toBeVisible();
  await page.getByLabel("Año", { exact: true }).selectOption("2019");
  await expect(total).toHaveText("3");
  await expect(page.getByText("Evolución mensual 2019")).toBeVisible();
  await page.getByLabel("Año", { exact: true }).selectOption("2026");
  await expect(total).toHaveText("15");
  for (const [i, role] of [
    "Consulta",
    "Editor",
    "Observatorio",
    "Lector de Observatorio",
  ].entries()) {
    await login("admin-prueba");
    const username = "rol-delitos-" + i;
    const created = await page.request.post("/api/usuarios", {
      headers,
      data: {
        name: "Usuario de prueba",
        username,
        role,
        password: "Clave-Solo-Pruebas-2026",
      },
    });
    expect(created.status()).toBe(201);
    await login(username);
    await page.reload();
    if (role !== "Lector de Observatorio") {
      await checkRestricted();
      continue;
    }
    await menu.click();
    await expect(page.getByRole("tab", { name: "Resumen" })).toBeVisible();
    const tab = page.getByRole("tab", { name: "Delitos" });
    await mapTab.click();
    await expect(
      page.getByRole("heading", { name: "Referencia reservada" }),
    ).toBeVisible();
    await tab.click();
    await expect(total).toHaveText("18");
    await expect(
      page.getByRole("button", { name: "Actualizar matriz" }),
    ).toHaveCount(0);
  }
});
