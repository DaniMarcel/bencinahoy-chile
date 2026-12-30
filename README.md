# BencinaHoy Chile

Monitor independiente de precios de **bencina 93, 95, 97, diésel, parafina, GLP y GNC** en vivo por comuna de Chile (datos oficiales CNE **Bencina en Línea**), integrado con buscador y calculadora exacta de **Tasación Fiscal y Permiso de Circulación SII** (D.L. 3.063 en UTM) y calculadora de gastos de viaje por carreteras chilenas.

[![Desplegar en Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FDaniMarcel%2Fbencinahoy-chile&project-name=bencinahoy-chile&repository-name=bencinahoy-chile)

---

## Características Principales

- **Precios CNE en vivo (ISR 30 min + respaldo verificado):** Más de 1.750 estaciones activas en 312 comunas y 16 regiones, con limpieza automática de estaciones en mantención, precios vencidos (>30 días) y valores atípicos ($400–$4.000 CLP/L).
- **Tasación Fiscal y Permiso de Circulación SII:** Procesamiento directo de la nómina oficial `liv2026.xlsx` (81.697 vehículos livianos), índice instantáneo de las 40 marcas más populares en Chile (2015–2026) y calculadora exacta de tramos en UTM (1% a 4,5%, mínimo 0,5 UTM).
- **Calculadora de Viaje en Auto:** Costos en combustible y peajes en rutas interurbanas de Chile (Santiago–Viña del Mar, Concepción, La Serena, Temuco, Puerto Montt) usando los promedios CNE del día.
- **SEO Programático y GEO (AI Overviews / ChatGPT / Perplexity):**
  - Páginas dedicadas por comuna (`/comuna/[slug]`), región (`/region/[slug]`), combustible (`/combustible/[tipo]`), estación (`/estacion/[id]`) y marca SII (`/permiso-circulacion/[marca]`).
  - JSON-LD (`WebSite`, `Dataset`, `GasStation` + `Offer`, `ItemList`, `SoftwareApplication`, `FAQPage`, `BreadcrumbList`).
  - `sitemap.xml`, `robots.txt` abierto a crawlers IA, `/llms.txt`, `/llms-full.txt`, `/ads.txt` y API pública JSON (`/api/v1/combustibles`, `/api/v1/permiso`).
- **Listo para Google AdSense (CLS = 0):** Páginas legales y de transparencia (`/acerca`, `/contacto`, `/privacidad` Ley 19.628 + Ley 21.719, `/terminos`, `/fuentes`), Consent Mode v2 y componente `AdSlot` activable con una sola variable de entorno (`NEXT_PUBLIC_ADSENSE_ID`).

## Stack Técnico

- **Framework:** Next.js `15.5.31` (App Router) + React `19` + TypeScript `5.8`
- **Estilos:** CSS puro modular (`src/styles/tokens.css`, `src/styles/base.css`, `*.module.css`) — cero Tailwind, cero frameworks CSS externos
- **Gestor de paquetes:** `pnpm`

## Desarrollo Local

```bash
pnpm install
pnpm run snapshot:update   # Actualiza snapshots verificados desde CNE y SII
pnpm typecheck
pnpm build
pnpm dev
```

## Variables de Entorno (Opcionales)

Todas las variables en [`.env.example`](./.env.example) son opcionales para desplegar en Vercel:

| Variable | Descripción |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Dominio canónico (si se omite, usa automáticamente `VERCEL_PROJECT_PRODUCTION_URL`). |
| `NEXT_PUBLIC_ADSENSE_ID` | Publisher ID de Google AdSense (`ca-pub-...`). Vacío = sin scripts ni espacios reservados. |
| `NEXT_PUBLIC_GA_ID` | Measurement ID opcional de Google Analytics 4 (`G-...`). |
| `NEXT_PUBLIC_HUB_URL` | URL del portal maestro OpenDataChile. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Correo editorial mostrado en `/contacto` y `/privacidad`. |

## Fuentes Oficiales de Datos

1. **Comisión Nacional de Energía (CNE) — Bencina en Línea:** `https://api.bencinaenlinea.cl/api/busqueda_estacion_filtro` y `/api/marca`
2. **Servicio de Impuestos Internos (SII) — Tasación Fiscal de Vehículos Livianos 2026:** `https://www.sii.cl/servicios_online/tasacion_fiscal_vehiculos/liv2026.xlsx`

> **Aviso:** Proyecto independiente de datos abiertos perteneciente a la red [OpenDataChile](https://github.com/DaniMarcel/opendatachile). No afiliado al Gobierno de Chile, CNE, ENAP ni SII.
