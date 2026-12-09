# Plantillas de contenido

Guía rápida para editar a mano los JSON de TheCoffeeTaster manteniendo la
estructura que espera la aplicación y el validador.

Los cafés y las recetas están separados:

```text
src/app/data/
├── coffees.json   ← datos del café, sin recetas anidadas
├── recipes.json   ← recetas independientes, con coffeeSlug
├── posts.json
└── taxonomy.json
```

Cada receta pertenece a **un único café** mediante `coffeeSlug`. Un café puede
tener varias recetas.

## Valores válidos en la taxonomía actual

Antes de escribir, revisa `src/app/data/taxonomy.json`. Hoy permite:

| Campo | Valores disponibles |
| :--- | :--- |
| `type` | `bourbon-rosado` |
| `process` | `lavado` |
| `method` | `frenchPress`, `moka`, `olleta` |
| `roastLevel` | `medio` |

Si necesitas otro valor, agrégalo primero a `taxonomy.json`; de lo contrario el
validador lo rechazará.

---

## 1. Café

Archivo: `src/app/data/coffees.json`

```json
{
  "version": "1.0.0",
  "updatedAt": "2026-12-06T00:00:00Z",
  "coffees": [
    {
      "farm": "Finca X",
      "variety": "Bourbon Rosado",
      "type": "bourbon-rosado",
      "process": "lavado",
      "roastDate": "2026-12-06",
      "roastLevel": "medio",
      "origin": {
        "country": "Colombia",
        "region": "Huila",
        "farm": "Finca X",
        "altitudeMasl": 1700,
        "coordinates": {
          "lat": 2.0112,
          "lng": -75.5833
        }
      },
      "tastingNotes": ["durazno", "panela", "naranja"],
      "score": 87.5,
      "priceCop": 42000,
      "packageSizeGr": 250,
      "image": "/assets/coffees/finca-x.jpg"
    }
  ]
}
```

### Campos importantes

- `id`: **opcional**. Si no lo pones, se genera como `coffee-<slug>`.
- `slug`: **opcional**. Si no lo pones, se genera a partir de `farm + variety`.
- `farm`: productor o marca.
- `variety`: variedad del café.
- `name`: **opcional**. Si no lo pones, la UI muestra `farm — variety`.
- `type`, `process` y `roastLevel`: deben existir en `taxonomy.json`.
- `roastDate`: formato `YYYY-MM-DD`.
- `tastingNotes`: array de textos.
- **No incluyas `recipes` aquí**: van en `recipes.json`.

Con `farm: "Finca X"` y `variety: "Bourbon Rosado"`, el slug generado es:

```text
finca-x-bourbon-rosado
```

---

## 2. Receta

Archivo: `src/app/data/recipes.json`

```json
{
  "version": "1.0.0",
  "updatedAt": "2026-12-06T00:00:00Z",
  "recipes": [
    {
      "coffeeSlug": "finca-x-bourbon-rosado",
      "name": "Prensa Francesa 4:00",
      "method": "frenchPress",
      "doseGr": 30,
      "yieldGr": 450,
      "ratio": "1:15",
      "waterTempC": 94,
      "grindSize": "grueso",
      "brewTimeSec": 240,
      "water": {
        "type": "filtrada",
        "ppm": 80
      },
      "steps": [
        "Precalienta la prensa con agua caliente y vacíala.",
        "Añade 30 g de café molido grueso.",
        "Vierte 450 g de agua a 94 °C y remueve suavemente.",
        "A los 4:00 min presiona el émbolo y sirve."
      ],
      "tips": [
        "No dejes el café reposando sobre el poso después de presionar."
      ]
    }
  ]
}
```

### Campos importantes

- `id`: **opcional**. Si no lo pones, se genera con `coffeeSlug + name`.
- `coffeeSlug`: debe coincidir con el slug generado del café.
- `method`: debe existir en `taxonomy.methods`.
- `doseGr` y `yieldGr`: números mayores que 0.
- `ratio`: formato `1:15` o `1:16.6`.
- `waterTempC`: entre 0 y 100 °C.
- `brewTimeSec`: mayor que 0.
- `steps`: al menos un paso.
- `tips`, `water` y `filter`: opcionales.

Para agregar otra receta al mismo café, añade otro objeto con el mismo
`coffeeSlug`. Los IDs se generan solos; si dos recetas tienen el mismo nombre,
el segundo recibe un sufijo numérico.

Si no sabes qué `coffeeSlug` usar, ejecuta `pnpm validate:content`: cuando no
coincide, el error muestra la lista de slugs disponibles.

---

## 3. Post

Archivo: `src/app/data/posts.json`

```json
{
  "version": "1.0.0",
  "posts": [
    {
      "slug": "cata-finca-x",
      "title": "Cata en Finca X: Bourbon Rosado",
      "date": "2026-12-06",
      "summary": "Notas de cata y receta de Prensa Francesa para un Bourbon Rosado lavado.",
      "tags": ["cata", "bourbon rosado", "huila"],
      "readTime": "4 min",
      "relatedCoffeeSlugs": ["finca-x-bourbon-rosado"],
      "coverImage": "/assets/posts/cata-finca-x.jpg",
      "featured": false
    }
  ]
}
```

Además, debes crear el Markdown con el mismo `slug`:

`public/posts/cata-finca-x.md`

```md
# Cata en Finca X: Bourbon Rosado

> Una tarde de cata para entender cómo el proceso lavado deja brillar
> la acidez y la panela de un Bourbon Rosado.

Publicado: 2026-12-06
Tiempo de lectura: 4 min
Tags: cata · bourbon rosado · huila
Café relacionado: [Finca X — Bourbon Rosado](/cafes/finca-x-bourbon-rosado)

---

## Lo que encontré en la taza

En nariz aparecieron notas de panela y cacao. En boca, una naranja
fresca y un final dulce, limpio y persistente.

## Parámetros de la receta

| Parámetro | Valor |
|-----------|-------|
| Método | Prensa Francesa |
| Dosis | 15 g |
| Agua | 250 g |
| Ratio | 1:16.6 |
| Temperatura | 93 °C |
| Molienda | Media-fina |
| Tiempo | 3:00 min |

## Receta paso a paso

1. Precalienta la prensa y vacía el agua.
2. Añade 15 g de café molido.
3. Vierte 250 g de agua a 93 °C y remueve suavemente.
4. A los 3 minutos presiona el émbolo y sirve.

> Consejo: si queda amargo, gruesa un poco más la molienda.

## Conclusión

Un café dulce y limpio, ideal para empezar a explorar procesos lavados
con variedades poco comunes.
```

### Campos importantes

- `slug`: **manual y obligatorio**. Debe coincidir exactamente con el nombre
  del archivo Markdown: `public/posts/<slug>.md`.
- `title`, `summary` y `readTime`: textos obligatorios.
- `date`: formato `YYYY-MM-DD`.
- `tags`: array de textos.
- `relatedCoffeeSlugs`: array de slugs de cafés. Puede estar vacío, pero cada
  slug debe existir en `coffees.json`.
- `coverImage`: opcional.
- `featured`: opcional, `true` o `false`.
- El Markdown debe incluir un encabezado H1 (`# Título`).

Si cambias el `slug` del post, debes renombrar también su archivo `.md`.

---

## Validar y generar

Después de editar:

```bash
pnpm validate:content
pnpm build
```

`pnpm build` y `pnpm start` validan automáticamente. Si hay errores, el build se
detiene y muestra la ruta exacta del problema.

El validador también avisa si:

- Un café no tiene recetas.
- Quedan recetas anidadas dentro de `coffees.json`.
- Hay un `.md` que no está listado en `posts.json`.
