# TheCoffeeTaster — frontend

Sitio estático de Angular 21 (Standalone + Signals) para un blog y recetario
personal de café de especialidad. **No requiere backend ni base de datos**: el
contenido vive en JSON y Markdown dentro del repositorio y se publica con
`git push`.

## Desarrollo

```bash
pnpm start
```

El script regenera los artefactos derivados del contenido y luego levanta el
servidor de desarrollo en `http://localhost:4200/`.

## Arquitectura de contenido

| Tipo | Ubicación | Uso |
| :--- | :--- | :--- |
| Taxonomía | `src/app/data/taxonomy.json` | **Única fuente de verdad** de especies, variedades, tipos de origen, métodos, procesos y niveles de tueste. |
| Cafés | `src/app/data/coffees.json` | Datos del café (origen, variedad, especie, tipo de origen, proceso, tueste, notas). Sin recetas anidadas. |
| Recetas | `src/app/data/recipes.json` | Recetas independientes; cada una referencia un único café con `coffeeSlug`. |
| Manifiesto del blog | `src/app/data/posts.json` | Metadatos ligeros de los artículos y relación con cafés por `slug`. |
| Artículos | `public/posts/*.md` | Contenido narrativo en Markdown, cargado bajo demanda. |

Los tipos TypeScript (`CoffeeSpecies`, `CoffeeVariety`, `OriginType`,
`BrewMethod`, `CoffeeProcess`, `RoastLevel`), las etiquetas de la UI y las
opciones de los filtros se derivan de `taxonomy.json`. Para agregar o renombrar
una especie, variedad, tipo de origen, método, proceso o tueste, edita **solo ese
archivo**:

```json
"species": {
  "arabica": { "label": "Arábica" },
  "robusta": { "label": "Robusta" },
  "liberica": { "label": "Libérica" }
},
"varieties": {
  "castillo": { "label": "Castillo" },
  "caturra": { "label": "Caturra" },
  "bourbon-rosado": { "label": "Borbón Rosado" },
  "geisha": { "label": "Geisha" }
},
"originTypes": {
  "single-origin": { "label": "Single Origin" },
  "blend": { "label": "Blend" }
}
```

No guardes `speciesLabel`, `varietyLabel`, `processLabel` ni `methodLabel`
dentro de `coffees.json`: esas etiquetas se resuelven siempre desde la
taxonomía. Cada café guarda las claves (`arabica`, `bourbon-rosado`…), no las
etiquetas visibles.

### Variedad no es lo mismo que tipo

La etiqueta de un café suele mezclar conceptos que aquí se guardan por separado:

| En la etiqueta | Qué define | Campo |
| :--- | :--- | :--- |
| Variedad | Genética de la planta (Castillo, Caturra, Borbón Rosado, Geisha) | `variety` |
| Tipo | Especie (Arábica, Robusta) | `species` |
| Tipo | Mezcla u origen único (Single Origin, Blend) | `originType` |
| Tipo | Proceso (Lavado, Natural…) | `process` |
| Tipo | Tueste (Claro, Medio, Oscuro…) | `roastLevel` |

Las recetas ya no viven dentro del café. Van en `recipes.json` y se relacionan
con un único café mediante `coffeeSlug`:

```json
{
  "coffeeSlug": "finca-el-vergel-pink-bourbon-huila",
  "name": "Prensa Francesa 4:00",
  "method": "frenchPress"
}
```

Los cafés pueden omitir `id` y `slug`: se generan desde `farm + variety`.
Las recetas pueden omitir `id`: se genera desde `coffeeSlug + name`.
Si los escribes manualmente, se respetan.

El `ContentService` importa los JSON en tiempo de compilación (sin peticiones
HTTP para metadatos) y expone señales computadas para filtrar cafés. El
Markdown se sirve como asset estático y se transforma a HTML con `marked` y
`DomSanitizer`.

### Editar contenido a mano y validar

Plantillas listas para copiar: [`docs/PLANTILLAS.md`](docs/PLANTILLAS.md).

Edita directamente `coffees.json`, `recipes.json`, `posts.json`,
`taxonomy.json` y los archivos de `public/posts/`. Antes de generar el sitio,
ejecuta:

```bash
pnpm validate:content
```

El validador comprueba, entre otras cosas:

- Que `species`, `variety`, `originType`, `process`, `method` y `roastLevel` existan en `taxonomy.json`.
- Slugs e IDs únicos, manuales o generados, con formato válido.
- Fechas, números, ratios y pasos de las recetas.
- Que cada receta tenga su `coffeeSlug` y que ese café exista.
- Que `relatedCoffeeSlugs` apunte a cafés existentes.
- Que cada post de `posts.json` tenga su `.md` en `public/posts/`.
- Markdown huérfanos (como advertencia).

El campo `name` de un café es opcional: si no lo incluyes, la UI muestra
`farm — <variedad>`. Si lo incluyes, se respeta como nombre personalizado.

Si todo está bien, regenera los artefactos de prerender:

```bash
pnpm generate:content
```

`pnpm start` y `pnpm build` ya ejecutan la validación automáticamente antes de
generar. Si hay errores, el build se detiene y muestra la ruta exacta del
problema. Después solo queda:

```bash
git add .
git commit -m "feat(content): nuevo café/artículo"
git push
```

## Build y prerenderización (SSG)

```bash
pnpm build
```

El build usa `outputMode: "static"` y prerenderiza las rutas declaradas en
`src/app/app.routes.server.ts`:

- `/`
- `/cafes`
- `/blog`
- `/support`
- `/cafes/:slug` (un HTML por cada café del JSON)
- `/blog/:slug` (un HTML por cada artículo con `.md`)

Los parámetros dinámicos se leen de los JSON en build, así que un café o post
nuevo se prerenderiza automáticamente en la siguiente compilación.

Salida: `dist/cloudflare/browser/`. Para Cloudflare Pages, configura ese
directorio como *build output directory*.

### Artefactos generados

- `src/app/data/post-bodies.generated.ts`: mapa `slug → Markdown` usado solo
  durante el prerender para incluir el artículo completo en el HTML estático.
  Se regenera con `pnpm run generate:content` (o antes de `start`/`build`).

## Apoyo al proyecto (donaciones)

La página `/support` permite recibir aportes voluntarios sin backend. Toda la
configuración vive en `src/app/data/support.ts`:

```ts
export const SUPPORT: SupportConfig = {
  kofiUrl: 'https://ko-fi.com/TU_USUARIO',
  breBQr: 'bre-b-qr.svg',
  breBKey: '+57 300 000 0000',
  breBHolder: 'Iván Carvajal',
};
```

- **Ko-fi:** reemplaza `TU_USUARIO` por tu perfil real.
- **Bre-B:** sustituye `public/bre-b-qr.svg` por tu QR real (mismo nombre, o
  actualiza `breBQr` con la nueva ruta dentro de `public/`). También ajusta la
  llave y el titular.

Son enlaces e imágenes estáticas: no se manejan datos de pago en el sitio ni se
necesitan claves privadas. La página se enlaza desde el menú principal y se
prerenderiza como el resto de rutas.

## Code scaffolding

```bash
ng generate component component-name
ng generate --help
```

## Documentación de estilo

La guía de estilo, trazabilidad y replicabilidad visual del proyecto está en
[`docs/GUIA-ESTILO.md`](docs/GUIA-ESTILO.md).

## Recursos

- [Angular CLI](https://angular.dev/tools/cli)
- [Angular SSG / prerendering](https://angular.dev/guide/prerendering)
