# Observatorio de Paz, Seguridad y Convivencia · Nariño 360

Aplicación independiente en Next.js, React y TypeScript para la Subsecretaría de
Seguridad Ciudadana de la Gobernación de Nariño. No importa código ni datos de
Streamlit. Inicia sin registros operativos ni credenciales predefinidas.

## Iniciar

Requisitos: Node.js 24 LTS y npm 11. El almacenamiento requiere un proceso Node.js
con disco persistente; no es una aplicación para exportar como HTML estático.

```bash
npm ci
npm run user:create -- administrador "Nombre del administrador" Administrador
npm run dev
```

El comando de creación solicita y confirma una contraseña de al menos 12 caracteres
sin mostrarla en la terminal. No la incluyas en argumentos, archivos versionados ni
mensajes. Crea la primera cuenta una sola vez. Después, el administrador puede
crear funcionarios desde **Mi cuenta y acceso → Gestionar cuentas institucionales**.
Para agregar un editor desde terminal:

```bash
npm run user:create -- editor "Nombre del funcionario" Editor
```

Los invitados ingresan por `/acceso` registrando nombre, apellido, entidad y cargo.
No pueden modificar información. Las cuentas institucionales ingresan como
**Funcionario**, con estos roles:

| Rol           | Permisos                                                                                                                                                                                                         |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Consulta      | Ver tablero, mapa, jornadas, evidencias, presentación y publicaciones; filtrar, exportar y descargar. Cuenta con credenciales para el gobernador, secretarios y otros funcionarios que solo necesitan consultar. |
| Editor        | Consultar y gestionar jornadas y archivos.                                                                                                                                                                       |
| Observatorio | Lectura general. Este perfil es distinto de Lector de Observatorio y no da acceso al componente. |
| Lector de Observatorio | Lectura general y consulta del componente Observatorio, incluidos sus documentos, mapa y Delitos. |
| Administrador | Actualización de la matriz de delitos, gestión completa, creación de cuentas, auditoría y eliminación de jornadas.                                                                                                                                      |

Solo el administrador puede crear cuentas desde **Mi cuenta y acceso → Gestionar
cuentas institucionales**, seleccionando **Consulta (solo lectura)** cuando
corresponda. También puedes crear una cuenta de consulta desde terminal:

```bash
npm run user:create -- gobernador "Nombre del gobernador" Consulta
```

Las cuentas Consulta pueden cambiar su propia contraseña. Sus accesos quedan en
la auditoría y el servidor rechaza las modificaciones de contenidos, incluso si
se intentan fuera de la interfaz. El esquema de usuarios se actualiza al abrir la
base de datos por primera vez tras el despliegue, preservando IDs, hashes,
roles anteriores y sesiones. Esta actualización no cambia los archivos cargados.
Los cambios de contraseña revocan las demás sesiones del funcionario.

Para editar una cuenta existente, ingresa como administrador a **Mi cuenta y
acceso → Gestionar cuentas institucionales → Editar acceso**, junto al usuario.
Puedes cambiar el nombre completo, seleccionar el rol
y marcar o desmarcar **Cuenta activa**. Pulsa **Guardar cambios** para aplicar.
El nombre de usuario y la contraseña se conservan. Una cuenta inactiva no puede
iniciar sesión. Los cambios de rol o estado revocan todas las sesiones de esa
cuenta, incluso al reactivarla; tendrá que ingresar de nuevo. Si modificas tu
propio acceso, volverás a la pantalla de ingreso. El servidor conserva al menos
un administrador activo y registra los cambios en auditoría con sus valores
anteriores y nuevos.

## Acceso al componente Observatorio

Solo **Administrador** y **Lector de Observatorio** tienen acceso al componente.
Para Invitado, Consulta, Editor y Observatorio se ocultan el menú, la tarjeta,
los filtros y los datos del componente en los listados, resúmenes y exportaciones.
Los enlaces directos al componente vuelven a Vista general. El servidor comprueba
los permisos en la carga inicial, las API, las descargas y las modificaciones.
Los boletines históricos sin asignación también quedan protegidos.

## Visor de delitos

En **Observatorio → Delitos**, Administrador y Lector de Observatorio
consultan las cifras por fecha, delito, municipio, sexo, grupo de edad y zona.
Invitado, Consulta, Editor y Observatorio carecen de acceso. El servidor comprueba el rol en
cada solicitud. El administrador asigna el rol en **Mi cuenta y acceso → Gestionar
cuentas institucionales → Editar acceso**.

Elige **Año** para ver la evolución mensual. Con varios años se muestra la
evolución anual. El intervalo indica la cobertura efectiva de las fechas de hecho.

Solo el administrador puede usar **Actualizar matriz**. Selecciona una matriz
PSCC u OPSCC en XLSX de hasta 32 MB. Debe incluir las doce hojas de datos.
El importador omite las doce pestañas abreviadas de resumen del histórico.
Si el libro usa el cifrado Agile de Excel, escribe la contraseña de apertura
en la ventana y pulsa **Abrir y revisar**. La lectura se realiza localmente
en un navegador moderno con HTTPS. El servidor recibe solo cifras agrupadas
tras la confirmación, sin archivo, contraseña, barrios, horas ni edades exactas.

Comprueba los totales y el corte por año antes de confirmar. Se añaden los
años nuevos y se reemplazan los años cuya cobertura incluye todo el período
ya publicado para ese año. Los años ausentes o con menor cobertura se conservan.
El corte se calcula con la última fecha de hecho de cada año. El servidor
rechaza recortes y revisiones desactualizadas. La tabla privada
`matriz_delitos` se respalda junto con el resto de SQLite.

Cada tipo suma **TOTAL CASOS**. Una fila puede representar varios casos.
La zona se reconoce en ZONA o CLASE DE SITIO. Las edades no enteras, desconocidas,
no positivas o mayores de 120 van a «Sin confirmar». Los municipios desconocidos
suman al total sin marcar un polígono. Se reconocen Pasto (CT), San Andrés de
Tumaco, Olaya y Peñol por sus nombres municipales en Nariño. El gráfico indica
si el período incluye meses parciales.

## Funcionalidades

- Vista general con cobertura y recurrencia municipal. Contadores separados de
  actividades (incluidas ferias y mesas de trabajo) y operativos. Filtros por componente, tipo de
  registro, municipio y fechas; exportación CSV con el tipo de registro.
  El selector **Mapa de acciones / Mapa de calor** comparte filtros y referencias
  municipales. Acciones muestra cobertura, total municipal y componentes; el
  listado permite abrir cada actividad, operativo, feria o mesa de trabajo.
  Calor representa recurrencia: cada acción cuenta una vez, sin ponderar por
  beneficiarios. La escala fija es 0, 1, 2–4, 5–9 y 10 o más acciones.
  Ambos mapas usan el municipio declarado; las coordenadas se conservan como
  referencias opcionales, sin desplazamientos visuales ni sitios exactos.
  Los 64 límites municipales y su procedencia están documentados en
  [Cartografía](docs/cartografia/README.md).

- Actividades de Banco de Alimentos con uno o varios municipios. Cada actividad
  se cuenta una vez en el total general y aparece en cada destino del mapa. Los
  resultados compartidos no se distribuyen al aplicar un filtro municipal.
- Entregas e impactos consolidados: informes con líneas, período pendiente o
  confirmado y PDF privado; actas con varios destinos, productos y vínculos a
  jornadas existentes. La vista general integra los informes conciliados del
  Banco de Alimentos sin crear jornadas ni repartir personas entre municipios. Las jornadas permiten dejar personas en blanco
  como «Sin desagregar». Consulta [la guía de registro](docs/entregas-impactos.md).
- FONSET registra proyectos con nombre, objetivo, costo en pesos colombianos y
  estado libre. Incluye búsqueda, filtro por estado, detalle y exportación CSV.
  Administrador y Editor crean y editan; solo Administrador elimina. Consulta e
  Invitado pueden leer. El total corresponde al costo de los proyectos de la
  consulta, sin acreditar ejecución presupuestal. Consulta [la guía FONSET](docs/fonset.md).
- Componentes: Observatorio, Banco de Alimentos, Cultivos para la Paz y
  Acción Unificada. Las pestañas de actividades, operativos, ferias, mesas de
  trabajo y noticias solo aparecen cuando hay registros de ese tipo en el
  componente. Para añadir el primero, usa **Resumen → Nuevo registro** y elige
  **Tipo de registro**. Al editar o eliminar el último registro de una pestaña
  activa se vuelve al resumen. Los enlaces de cada componente se conservan al
  recargar. El enlace antiguo `#territorio` abre Vista general y `#observatorio`
  abre los documentos del componente Observatorio cuando los hay. Su pestaña **Mapa de calor**
  muestra la cartografía de influencia de grupos armados de la presentación
  de diciembre de 2026 (página 22), con sus convenciones y zoom. Solo Administrador y
  Lector de Observatorio pueden consultar este mapa y la diapositiva original
  de diciembre. La restricción abarca la página inicial, el catálogo, las
  miniaturas y los enlaces directos. La vista general mantiene la recurrencia de acciones.
- Los resúmenes omiten las tarjetas con valor cero. **Documentos** aparece al
  guardar el primer PDF y **Entregas e impactos** al guardar el primer informe.
  Un editor puede iniciar ambas operaciones desde **Resumen → Más opciones**.
  La pestaña del mapa aparece al guardar la imagen en el catálogo. Para actualizarla,
  administración puede enviar a `POST /api/media` el archivo de imagen con
  `kind=mapa-influencia`, `program=Observatorio`, el título y la fuente en
  `caption`. Se muestra la última imagen cargada de este tipo.
- Al abrir la base de datos se reasignan las jornadas y los informes de PISCC
  a Acción Unificada. Se conservan los identificadores, las metas y los vínculos.
  El catálogo de archivos, los enlaces y las importaciones anteriores siguen
  admitiendo PISCC como nombre histórico de Acción Unificada.
- Catálogo de los 64 municipios. Jornadas con referencias decimales opcionales
  y metas PISCC. Los registros individuales siempre se pueden abrir desde el
  listado del mapa, aunque compartan municipio o coordenadas.
  Las teselas se cargan desde `tile.openstreetmap.org` en el mapa de acciones
  y desde `server.arcgisonline.com` en las vistas de calor satelital. Si no están
  disponibles, se conserva la consulta de coordenadas en los registros. Se envía
  únicamente el origen de la aplicación mediante
  `Referrer-Policy: strict-origin-when-cross-origin`, manteniendo la caché HTTP.
  El estado HTTP de cada imagen se comprueba antes de mostrarla: un 403 u otro
  fallo detiene la capa base, muestra un aviso y permite reintentar manualmente.
  Los límites, los totales municipales y sus registros siguen disponibles; no se usan servidores alternos
  para eludir bloqueos del proveedor.
- Registro y edición manual, importación JSON de hasta 200 jornadas por operación
  y extracción asistida de boletines de WhatsApp. Desde **Nueva jornada →
  Asistir carga desde boletín o archivo**, el selector detecta las jornadas
  listas para confirmar o abre la revisión de PIN. Admite una lista JSON,
  un objeto o un objeto JSON completo por línea. Las jornadas usan `date`
  en AAAA-MM-DD. También se admite DD/MM/AAAA en el formulario. Los archivos
  de jornadas ya preparadas se revisan en la lista antes de confirmar.
  También se pueden cargar desde **Importar PIN de WhatsApp**. Ambas rutas
  indican cuántas jornadas se guardarán y cuáles se omitirán por repetición.
  Si recibes un ZIP, extráelo y selecciona el archivo JSON completo. Copiar
  una vista previa puede cortar el inicio de la lista o los textos largos.
  Un error de lectura cancela el lote entero antes de guardar.
- En **Jornadas y actividades → Importar PIN de WhatsApp**, pega mensajes,
  selecciona un TXT, un Excel (.xlsx) o una lista JSON con `texto_completo`,
  `pin_numero` y `campos`. Máximo 200 reportes y 2 MB. En Excel se lee la
  primera hoja con `Pin N°`, `Texto Completo` y `FECHA`. Puedes completar
  `MUNICIPIOS` (separados por punto y coma), `COMPONENTE` y `OBJETIVO`.
  La fecha de actividad admite fechas de Excel, AAAA-MM-DD, DD/MM/AAAA o
  fechas en español. Para listas como «18, 19 y 20 de octubre de 2026» se
  propone el primer día y se conserva el período en el resumen. El envío
  de WhatsApp (`Fecha Envío Chat` en M/D/AA con hora AM/PM o fecha y hora
  de Excel) se guarda por separado. La fecha de creación la asigna el servidor.
  Si la numeración difiere del mensaje, prevalece la columna del archivo y
  se muestra un aviso. Revisa las fechas de ejecución,
  los municipios, el componente y los resultados. Puedes excluir filas y
  corregir sugerencias. Solo se envían los registros seleccionados válidos
  al confirmar. La huella SHA-256 del texto normalizado o la combinación de
  fecha, título normalizado y conjunto de municipios detectan repeticiones.
  El número de PIN puede repetirse. El servidor vuelve a comprobar el lote
  dentro de la transacción. Si hay un conflicto, recarga antes de reintentar.
- Para publicar una noticia de [@AndresPB1981](https://x.com/AndresPB1981),
  entra a **Resumen** del componente o **Jornadas y actividades**, pulsa
  **Noticia desde X** y usa **Buscar #LaPrimeraAlDía en X** para encontrar publicaciones
  de esa cuenta. Pega el enlace individual y selecciona **Revisar publicación**.
  Solo un administrador o editor puede hacerlo. Se consulta el servicio oEmbed de X
  sin enviar las credenciales de la aplicación. La fecha sugerida se obtiene del
  identificador de la publicación y se expresa en hora de Colombia. Abre el enlace
  original, revisa el título y resumen, selecciona municipio y componente y confirma
  la revisión antes de pulsar **Publicar en Nariño 360**. El servidor comprueba
  tanto en la vista previa como al importar que el texto original contiene la etiqueta
  completa **#LaPrimeraAlDía** (con tilde, sin distinguir mayúsculas). Añadirla al
  resumen no cambia el resultado. Si X no devuelve el texto, reintenta más tarde.
  La noticia conserva su fuente y se rechazan enlaces repetidos aun si cambian los
  parámetros del enlace. No se publica en X ni se generan acciones en los mapas.
- En **Comunicación estratégica → Publicaciones** (`#publicaciones`), los
  administradores y editores pueden publicar, editar y retirar contenidos de
  Nariño 360. Cada publicación tiene título, fecha, descripción opcional y
  un enlace HTTPS, una imagen o un video. También se puede acompañar el
  archivo con el enlace original de Facebook. Las imágenes JPG, PNG y WebP
  admiten hasta 15 MB y los videos MP4 y WebM hasta 80 MB. Los videos se
  conservan en su formato original y requieren un códec compatible con el
  navegador. Para videos grandes se recomienda compartir el enlace.
  Las publicaciones se consultan con sesión iniciada y se mantienen separadas
  del mural, la presentación y el catálogo del Observatorio.
- **Facebook** abre [SubseSeguridadCiudadana](https://www.facebook.com/SubseSeguridadCiudadana).
  Se puede configurar otra página institucional con `NEXT_PUBLIC_FACEBOOK_URL` antes de compilar.
- Extracción por patrones de fecha (AAAA-MM-DD o DD/MM/AAAA), municipio, programa,
  personas, familias, armas y coordenadas explícitas. Requiere revisión humana.
- Mural HD con selector de 2 a 4 columnas en escritorio, vista ampliada y descarga.
  En pantallas pequeñas se adapta a dos columnas. Carga de JPG, PNG o WebP: hasta
  20 imágenes por operación (100 en el carrusel), 15 MB y 40 megapíxeles por archivo. Conversión WebP de
  hasta 4096 px con eliminación de metadatos. El mural y el carrusel utilizan
  miniaturas de hasta 640 px y carga diferida; el visor y la descarga conservan
  la imagen HD. Las miniaturas antiguas se generan al consultarlas sin cambiar
  los originales. Los PDF y las imágenes se sirven por streaming, con caché
  privada que revalida la sesión antes de reutilizar los archivos.
  Las transformaciones de imágenes se procesan de una en una para limitar memoria.
- Carrusel panorámico 16:9: imágenes oficiales cargadas por funcionarios, títulos,
  descripciones, miniaturas, orden editable, eliminación, teclado y pantalla
  completa cuando el navegador la permite. Avance manual. Sin archivos muestra
  plantillas expresamente identificadas, que no son material oficial.
- Observatorio de publicaciones: boletines diarios, semanales, mensuales, de
  investigación, temáticos y otros productos institucionales. Carga de PDF con
  título, descripción, categoría y fecha de publicación; búsqueda, filtros por
  categoría y fechas, orden cronológico, previsualización y descarga autenticada.
  En Observatorio, solo los boletines diarios, semanales y mensuales generan
  su título a partir de la fecha, por ejemplo **Boletín diario - 03/09/2026**. Para
  corregirlo, usa **Editar título y sección** y cambia la fecha o la sección.
  Los boletines temáticos y de investigación, la radiografía y El Ojo Ciudadano
  conservan su título propio y su descripción por separado.
  El visor PDF permite cambiar de página y ajustar el zoom, se ejecuta en el
  navegador y utiliza recursos de la propia aplicación. Las descargas mantienen
  la autenticación y sus encabezados de seguridad. Solo el administrador gestiona los archivos del Observatorio. Los demás componentes
  conservan sus permisos de lectura y edición.
- Paleta institucional: amarillo `#FFD500` y verde `#10A13B`, con azul claro
  `#80BEFF`, azul `#0071AC`, café `#896633`, rojo `#DA1C24`, negro y blanco
  como colores secundarios.
- Auditoría administrativa de accesos y cambios, y registro de procedencia de
  invitados. Consulta de los últimos 500 eventos, con exportación CSV de auditoría.

### Carga de información

Ingresa como funcionario y usa **Nueva jornada**. El formulario incluye la carga
asistida y el archivo JSON. `public/plantilla-jornadas.json` es una estructura con
valores pendientes; no pasa la validación hasta completar los campos obligatorios,
como fecha, municipio, objetivo y resumen. No incluye datos de demostración
importables por accidente.

En **Actividad** y **Consejo de seguridad** se puede marcar **Sin fecha** de
forma explícita. En JSON se representa con `"date": null`. Estos registros se
incluyen en los totales y el mapa cuando corresponda, se ordenan después de los
fechados y se excluyen al aplicar cualquier límite de fecha. Los PIN requieren fecha.

Para **Consejo de seguridad**, entra por **Jornadas y actividades → Nueva jornada**.
Indica la fecha y el alcance. El título se genera a partir del territorio. Estos
registros son independientes de los componentes y no admiten datos del caso,
resultados, PIN ni evidencias adjuntas. El acceso **Consejos de seguridad** filtra
la lista de jornadas.

- **Municipal** permite uno o varios municipios en el mismo registro.
- **Departamental** cuenta como consejo sin sumar municipios ni aparecer en el mapa.
- **Cordillera** requiere un registro por municipio. El mapa lo muestra en su
  municipio. En **Vista general**, los registros de la Cordillera con la misma
  fecha cuentan como una sola sesión. El resto de los consejos se cuenta por
  registro, incluso si comparten fecha.

Para los demás tipos, selecciona **Tipo de registro** (Actividad, Operativo,
Feria, Mesa de trabajo o Noticia) y el
componente. También puedes entrar desde **Componentes** y usar **Registrar
operativo**, **Registrar feria**, **Registrar mesa de trabajo** o **Publicar noticia** para completar esos campos
automáticamente. Las noticias se consultan en su componente y en el registro, y
no suman intervenciones ni beneficiarios al tablero. Todos los tipos permiten
dejar ambas coordenadas vacías: el mapa utiliza el municipio declarado. Si se
conserva una referencia decimal, se deben completar las dos coordenadas.
Los registros anteriores sin tipo se muestran como Actividad. Un editor puede
reclasificarlos sin duplicarlos, conservando sus datos y archivos asociados.

En **Comunicación estratégica → Mural de evidencias** carga fotos o PDF y, opcionalmente, asócialos a una
jornada, municipio y componente. Los filtros de fecha de archivos usan la fecha de
carga; los de jornadas usan la fecha de ejecución.

En **Observatorio → Documentos** usa **Editar título y sección** para actualizar
un PDF sin volver a cargarlo. En este componente lo hace el administrador. Solo el
administrador puede crear, renombrar o eliminar secciones compartidas entre los
componentes. Antes de eliminar una sección hay que mover sus publicaciones.
«Otros productos» se reserva para documentos que carecen de sección.

En **Cargar publicación** sube el PDF, elige una sección
e indica la fecha de publicación. Los filtros usan esa fecha, independientemente
del día en que se cargó el archivo. El selector **Componente del archivo** permite
publicarlo en cualquiera de los componentes autorizados. Los boletines anteriores sin
componente siguen en Observatorio. Los PDF del mural conservan ese acceso y,
cuando están asociados a un componente o a una jornada suya, también aparecen en
sus documentos. **Componentes → Todos los PDF** permite consultar incluso los
soportes sin componente. Usa **Previsualizar PDF** para abrir el visor; también
está disponible desde el mural y los soportes del detalle de una jornada.

El proceso de compilación prepara el worker y las fuentes de PDF.js en
`public/pdfjs/`; son recursos generados desde la dependencia, no datos cargados.
El despliegue en Render debe seguir ejecutando `npm ci --include=dev && npm run
build`. No requiere modificar el disco persistente ni volver a cargar documentos.

En **Comunicación estratégica → Presentación estratégica → Cargar diapositivas** sube imágenes, preferiblemente
16:9. Si tu presentación está en PowerPoint o PDF, exporta primero sus páginas a
imágenes. Puedes seleccionar las 54 diapositivas de una presentación en una sola
operación (máximo 100). Nómbralas `01_portada.jpg`, `02_contexto.jpg`, etc.; el
carrusel las carga en orden numérico de nombre, de una en una. Antes del envío,
el navegador reduce las dimensiones hasta 4096 px y prepara la imagen en WebP;
los archivos originales del computador no se modifican.

Si se pierde la respuesta de una subida, el navegador comprueba una vez si esa
carga quedó registrada mediante su identificador único. Solo continúa si el
servidor confirma su existencia. No reenvía automáticamente el archivo; si no
puede confirmar el resultado, mantiene los archivos y el progreso en el formulario.
Pulsa **Reanudar pendientes** cuando vuelva la conexión: comprueba el archivo
pendiente antes de reenviarlo y conserva su identificador para evitar duplicados,
incluso si el intento anterior termina tarde. No cierres el formulario ni recargues
la página: la cola se conserva solo mientras esa ventana está abierta. **Elegir
otros archivos** descarta la cola pendiente; no elimina los archivos ya guardados.

La vista general sin filtros muestra las cifras institucionales de 7.831 familias
beneficiadas, 15 instituciones educativas y $7.072.321.869 de inversión en seguridad.
Son totales reportados, sin desglose territorial. Con filtros solo se cuentan las
familias informadas en las jornadas seleccionadas. Los totales institucionales no
se suman a las jornadas, las entregas ni los proyectos FONSET.

La cobertura reúne municipios de jornadas y de informes conciliados sin repetirlos.
Los mapas reflejan las jornadas con municipio registrado. Los acumulados pueden incluir
participantes recurrentes. La validación geográfica usa un rango aproximado del
entorno de Nariño; no certifica pertenencia a límites municipales.

## Persistencia y despliegue

Para obtener una URL pública desde el navegador, sigue la
[guía de despliegue en Render](docs/despliegue-render.md). El repositorio incluye
un Blueprint con disco persistente; crear ese servicio requiere revisar y aceptar
el costo en Render. La configuración por sí sola no realiza el despliegue.

```bash
npm run build
npm start
```

Configura `DATA_DIR` para una carpeta persistente fuera de `public/` (por defecto,
`./data`). Usa el mismo directorio para crear usuarios y ejecutar el servidor.
Incluye:

- `observatorio.sqlite`, con usuarios, sesiones, jornadas, intentos y las tablas
  `registro_accesos_usuarios` y `registro_invitados`, además de `impactos_informes`
  `donacion_entregas`, `donacion_entrega_jornadas` y `fonset_proyectos`.
- `media.json` y `media/`, con el catálogo de archivos y sus contenidos. La galería
  lee los catálogos antiguos en forma de lista. Al guardar, escribe un objeto con
  `assets` y `sections` en una única operación. Conserva una copia del catálogo
  antes de actualizar si prevés volver a una versión anterior.

El servidor de producción requiere HTTPS para las cookies seguras. Detrás de un
proxy configura `APP_ORIGIN` con el origen público exacto (esquema y dominio, sin
barra final), por ejemplo `https://observatorio.example.gov.co`. Las mutaciones
verifican el origen. Conserva los permisos del directorio; realiza respaldos
consistentes de SQLite (incluidos WAL/SHM si está en uso) y de los archivos.

Esta versión está diseñada para **una instancia Node.js con volumen persistente**.
El catálogo JSON no coordina escrituras entre múltiples instancias. Para escalar,
se debe migrar el almacenamiento de archivos y su catálogo a un servicio compartido.
No se ha realizado despliegue público ni migración de datos institucionales.

## Validación

```bash
npm run lint
npm run typecheck
npm run build
npm test
npm run test:ui
```

`npm test` ejecuta pruebas de integración HTTP sobre la compilación de producción
en el puerto 3138, usando una base temporal y credenciales solo de prueba. Verifica
permisos, CSRF, validación/importación, persistencia, imágenes privadas, cambio de
contraseña y auditoría.

Las pruebas de navegador usan el puerto 3139, un directorio temporal independiente
y Chromium. Usa `CHROMIUM_PATH` si tu ejecutable está en otra ubicación o instala
el navegador de Playwright con `npx playwright install chromium`. Los registros y
archivos de prueba se eliminan al terminar; las capturas quedan en `test-results/`
y están excluidas de Git. No se crean credenciales de prueba en el almacén real.
