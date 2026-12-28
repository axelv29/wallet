---
name: Design System — Mango
description: Patrones visuales y de componentes para Mango con shadcn/ui, tokens Tailwind y mobile-first. Usar al crear o modificar cualquier pantalla o componente UI.
---

# Design System — Mango

Fuente de verdad completa: `docs/design-system.md`. Tokens: `src/app/globals.css`.
Primitivos: `src/components/ui`.

## Principios
- **Consistencia lineal:** todas las cards, tablas, formularios y métricas comparten radios, bordes, alturas, espaciados y tipografía. Si algo se repite, crear un wrapper reutilizable.
- **shadcn/ui primero:** usar componentes generados en `src/components/ui` + Radix. No agregar librerías UI alternativas ni estilos CSS ad-hoc por pantalla.
- **Mobile-first real:** en mobile se usan listas/cards y `Sheet`/bottom actions; en desktop tabla y layout inset con sidebar. No “encoger” una tabla desktop.
- **Branding centralizado:** nombre y textos de marca se leen de `src/config/brand.ts`; el logo usa `BrandMark` (Lucide `Wallet`). No hardcodear “Mango”.

## Identidad y tokens (tema neutral shadcn)
- **Tipografía:** una sola fuente, `Geist` vía `next/font/google` (`--font-geist-sans` en `src/app/layout.tsx`) para títulos, cuerpo, controles, tablas y números. Sin `font-heading`, sin `text-[Npx]` ni mayúsculas/tracking ad-hoc. Montos con `tabular-nums`.
- **Escala:** página `text-2xl font-semibold tracking-tight`; card/diálogo/sección `text-base font-semibold`; cuerpo/tabla/controles `text-sm`; metadatos/ayudas `text-xs text-muted-foreground`; KPI `text-2xl/3xl font-semibold tabular-nums`.
- **Tokens semánticos** en `globals.css` (light/dark en OKLCH): `background`, `foreground`, `card`, `popover`, `primary`, `secondary`, `muted`, `accent`, `destructive`, `success`, `warning`, `border`, `input`, `ring`, `chart-1..5` (escala de grises), `sidebar-*`, `surface-raised/sunken`, `subtle-foreground`, `success-soft`, `destructive-soft`, `warning-soft`, `tag-a/b/c`. Solo `destructive` conserva croma (rojo shadcn).
- **Forma:** `--radius: 0.625rem`; cards/paneles/modales `rounded-xl`; controles `rounded-lg`/`rounded-md`; pills `rounded-full`. Sombras: `shadow-card` (reposo), `shadow-raised` (hover clicable), `shadow-pop` (flotantes).
- **Regla de oro:** prohibidos hex/rgb y escalas crudas de Tailwind (`text-emerald-600`, `bg-red-500`, `border-gray-200`, etc.). Usar `text-success`, `text-destructive`, `bg-muted`, `border-border`, `text-muted-foreground`, etc.
- **Etiquetas de usuario:** `src/lib/design/palette.ts` (`TAG_COLOR`, `TAG_COLOR_PRESETS`, `DEFAULT_TAG_COLOR`) ahora en grises; la UI las pinta con tokens neutrales y sin selector de color.
- **Estilos dinámicos:** `style` inline solo con variables CSS/tokens o datos de gráficos (`var(--chart-n)`, `color-mix`). Excepciones: logo Google, `themeColor` del layout, `icon.svg` y fixture de test de backup.

## Patrones
- **Shell inset:** sidebar sobre `bg-sidebar` (sin borde derecho) y panel principal `bg-background md:m-2 md:ml-0 md:rounded-xl md:border md:shadow-card` (con `md:ml-2` al colapsar). Conservar estado/persistencia/hover pin/Escape/`inert` del sidebar.
- **Card:** `Card` shadcn con `rounded-xl border bg-card shadow-card`; lift solo en clicables (`hover:shadow-raised`); sin cards anidadas.
- **KPI del dashboard:** 4 cards individuales estilo `dashboard-01` (label + ícono, `Badge` de variación, valor grande `tabular-nums`, footer en `bg-muted/40` con tendencia/descripción, sin degradado), grid 1/2/4 columnas. Resúmenes de Cuentas/Movimientos también en grids de cards.
- **Tabla:** shadcn `Table` con sort accesible, header sticky `bg-card text-xs`, celdas `text-sm`, `tabular-nums`, selección por checkbox, acciones en `DropdownMenu`, `EmptyState` explícito; en mobile lista en card.
- **Formularios:** label `text-sm font-medium` visible y asociado, error debajo, `Input/Select/Textarea/Switch/Checkbox` shadcn; secciones con label `text-xs text-muted-foreground` sin mayúsculas.
- **Modales/Sheet:** `Dialog` en desktop; `Sheet` en mobile. Título `text-base font-semibold`, overlay `bg-black/20` sin blur, acción primaria clara.
- **Filtros:** barra consistente (`Input` + `Select`/`Popover` + chips); panel `bg-card rounded-xl border shadow-card`, cerrado por defecto.
- **Estados:** `Skeleton`, `EmptyState` con CTA, feedback con `sonner` (sin `richColors`).

## Cómo agregar un componente
1. Leer `docs/design-system.md` y revisar tokens de `globals.css`.
2. Instalar/generar con shadcn (`corepack pnpm dlx shadcn@latest add <component>`) y revisar contra los tokens del proyecto.
3. Crear wrappers de dominio en `src/components/<área>` sin duplicar estilos; lógica pura en `src/lib/local/*` con tests.
4. Verificar desktop y mobile (incluido teclado/focus visible).
5. Correr `corepack pnpm lint`, `corepack pnpm typecheck` y tests relacionados.

## Checklist antes de cerrar UI
- [ ] Sin colores/radios/sombras hardcodeados fuera de tokens y excepciones.
- [ ] Sin `font-heading`, `text-[Npx]` ni mayúsculas/tracking ad-hoc.
- [ ] Sin lógica de negocio dentro de JSX; helpers puros testeados.
- [ ] Textos en español, código en inglés, brand desde config.
- [ ] Funciona en 360px de ancho y en desktop.
- [ ] Focus visible, labels y contraste adecuados.
- [ ] Montos formateados con moneda/locale centralizados y `tabular-nums`.
