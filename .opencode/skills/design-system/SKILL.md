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
- **Mobile-first real:** en mobile se usan listas/cards y `Sheet`/bottom actions; en desktop tabla y layout con sidebar. No “encoger” una tabla desktop.
- **Branding centralizado:** nombre, isotipo y textos de marca se leen de `src/config/brand.ts`. No hardcodear “Mango”.

## Identidad y tokens (heredados de v1)
- **Tipografía:** DM Sans vía `next/font/google` (`--font-dm-sans` en `src/app/layout.tsx`), `font-sans` y `font-heading` globales. Montos con `tabular-nums`.
- **Tokens semánticos** en `globals.css` (light/dark): `background`, `foreground`, `card`, `popover`, `primary`, `secondary`, `muted`, `accent`, `destructive`, `success`, `warning`, `border`, `input`, `ring`, `chart-1..5`, `sidebar-*`, `surface-raised/sunken`, `subtle-foreground`, `success-soft`, `destructive-soft`, `warning-soft`, `tag-a/b/c` (+ fondos).
- **Forma:** `--radius: 0.5rem` (controles/cards `rounded-lg`, modales `rounded-xl`, pills `rounded-full`); sombras `shadow-card` y `shadow-pop` (definidas por `--elevation-*`).
- **Regla de oro:** prohibidos hex/rgb y escalas crudas de Tailwind (`text-emerald-600`, `bg-red-500`, `border-gray-200`, etc.). Usar `text-success`, `text-destructive`, `bg-muted`, `border-border`, `text-muted-foreground`, etc.
- **Etiquetas de usuario:** usar `src/lib/design/palette.ts` (`TAG_COLOR`, `TAG_COLOR_PRESETS`, `DEFAULT_TAG_COLOR`); el color de `Pago de tarjeta`/`Oculto` y los defaults salen de ahí.
- **Estilos dinámicos:** `style` inline solo con variables CSS o colores de `palette.ts`/datos (gráficos, swatches). Excepciones: logo Google, `themeColor` del layout, `icon.svg` y fixture de test de backup.

## Patrones
- **Card de métrica:** `MetricCard` (label uppercase muted + valor grande `tabular-nums` + hint/delta opcional + tono `positive`/`negative`).
- **Card:** `Card` shadcn con `shadow-card ring-border`; no agregar bordes/sombras ad-hoc.
- **Tabla:** shadcn `Table` con sort accesible, filas densas, `tabular-nums`, selección por checkbox, acciones en `DropdownMenu`, `EmptyState` explícito; en mobile se transforma en lista de items.
- **Formularios:** label visible y asociado, error debajo del campo, `Input/Select/Textarea/Switch/Checkbox` de shadcn, botones a la derecha en desktop y sticky/full-width en mobile.
- **Modales/Sheet:** `Dialog` en desktop; `Sheet`/bottom sheet en mobile para alta rápida. Título corto, acción primaria clara, cancelar accesible.
- **Filtros:** barra consistente (`Input` búsqueda + `Select`/`Popover` + chips removibles); no inventar filtros visuales distintos por vista.
- **Estados:** `Skeleton` para carga, `EmptyState` con CTA, error con reintento y feedback con `sonner` toast.

## Cómo agregar un componente
1. Leer `docs/design-system.md` y revisar tokens de `globals.css`.
2. Instalar/generar con shadcn (`pnpm dlx shadcn@latest add <component>`) y revisar contra los tokens del proyecto.
3. Crear wrappers de dominio en `src/components/<área>` sin duplicar estilos; lógica pura en `src/lib/local/*` con tests.
4. Verificar desktop y mobile (incluido teclado/focus visible).
5. Correr `pnpm lint`, `pnpm typecheck` y tests relacionados.

## Checklist antes de cerrar UI
- [ ] Sin colores/radios/sombras hardcodeados fuera de tokens y excepciones.
- [ ] Sin lógica de negocio dentro de JSX; helpers puros testeados.
- [ ] Textos en español, código en inglés, brand desde config.
- [ ] Funciona en 360px de ancho y en desktop.
- [ ] Focus visible, labels y contraste adecuados.
- [ ] Montos formateados con moneda/locale centralizados y `tabular-nums`.
