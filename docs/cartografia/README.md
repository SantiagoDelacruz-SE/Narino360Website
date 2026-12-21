# Cartografía municipal de Nariño

La aplicación incluye los 64 municipios con código DANE de departamento `52`.
La geometría generalizada procede del Marco Geoestadístico Nacional (DANE),
versión 2018 según las propiedades de la fuente. Se utiliza la conversión GeoJSON
publicada por [geoColombia](https://github.com/john-guerra/geoColombia), commit
`193ea4dff6a8aba291fcf33b39d2a83b95a30cb0`, archivo
`data/municipalities.geo.json`. La licencia MIT de esa distribución está en
[LICENSE-geoColombia.txt](LICENSE-geoColombia.txt).

Es cartografía de referencia para visualización departamental; no es una
certificación de linderos ni una fuente de sitios exactos de ejecución. Los límites y los datos del mapa
siguen disponibles si falla el proveedor de teselas.

## Reproducir el archivo local

Descargar el archivo de la revisión indicada y ejecutar:

```sh
python3 scripts/prepare-narino-cartography.py /ruta/municipalities.geo.json
```

El script conserva la geometría, selecciona los 64 municipios de Nariño,
normaliza los nombres Cuaspud Carlosama → Cuaspud y San Andrés de Tumaco →
Tumaco y calcula una referencia interior por municipio para ubicar su etiqueta.
Estas referencias no son cabeceras municipales ni coordenadas de actividades.
No se trasladan ni modifican los registros existentes.

## Lectura de las vistas

- Acciones: verde para los municipios con registros; un símbolo municipal con
  el total y un anillo proporcional a sus componentes. Seleccionar un municipio
  permite abrir **cada** registro del listado, incluidos los coincidentes.
- El mapa de acciones usa OpenStreetMap. El mapa de calor de Vista general
  usa Esri World Imagery con las capas de referencia World
  Transportation y World Boundaries and Places. La aplicación solicita las
  imágenes del área visible sin enviar registros ni credenciales al proveedor.
- En **Vista general → Mapa de calor** se cuentan las acciones filtradas.
  Cada actividad, operativo, mesa de trabajo o feria suma
  una presencia por municipio. Se excluyen noticias y no se pondera la población.
  El color se interpola desde verde (1) por amarillo (2) y naranja (5) hasta rojo
  (10 o más). La intensidad se atenúa con la distancia a la referencia municipal.
  Si coinciden áreas de influencia se muestra el máximo para evitar sumarlas.
  Un municipio sin registros no genera calor, aunque puede recibir el de un
  vecino. Para conocer el conteo exacto, consulta el municipio en el selector.
- Ambas vistas usan el municipio declarado y los filtros vigentes. Las
  coordenadas históricas se conservan como referencias municipales opcionales;
  no se representan como sitios exactos ni se separan visualmente.

Una misma actividad puede estar asociada a varios municipios. Cada municipio
recibe una presencia de esa actividad, mientras el contador general y su listado
mantienen un único registro. El filtro municipal limita la cobertura visible sin
repartir ni repetir los resultados agregados de la actividad.

## Mapa del Observatorio

La pestaña **Observatorio → Mapa de calor**, reservada a Administrador,
Observatorio y Lector de Observatorio, presenta el mapa de influencia de
grupos armados de la página 22 de la presentación estratégica de diciembre
de 2026. La lámina conserva su leyenda y se amplía en coordenadas de imagen.
Las zonas son las que indica el documento. El visor no calcula posiciones,
conteos ni límites a partir de las jornadas y no solicita teselas externas.
