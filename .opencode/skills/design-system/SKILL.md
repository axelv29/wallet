---
name: Design System — Mango
description: Patrones visuales y de componentes para Mango con shadcn/ui, tokens Tailwind y mobile-first. Usar al crear o modificar cualquier pantalla o componente UI.
---

# Design System — Mango

## Principios
- **Consistencia lineal:** todas las cards, tablas, formularios y métricas comparten radios, bordes, alturas, espaciados y tipografía. Si algo se repite, crear un wrapper reutilizable.
- **shadcn/ui primero:** usar componentes generados en `src/components/ui` + Radix. No agregar librerías UI alternativas ni estilos CSS ad-hoc por pantalla.
- **Mobile-first real:** en mobile se usan listas/cards y `Sheet`/bottom actions; en desktop tabla y layout con sidebar. No “encoger” una tabla desktop.
- **Branding centralizado:** nombre, isotipo y textos de marca se leen de `src/config/brand.ts`. No hardcodear “Mango”.

## Tokens
- Definir variables semánticas en `src/app/globals.css` (light/dark) consumidas por Tailwind (`background`, `foreground`, `card`, `popover`, `primary`, `secondary`, `muted`, `accent`, `destructive`, `success`, `warning`, `border`, `input`, `ring`).
- Radios consistentes: `--radius` base para controles (`sm/md`), cards y modales (`lg/xl`).
- Tipografía de sistema nativa; números tabulares (`tabular-nums`) en montos.
- Colores semánticos para finanzas: ingresos = success, gastos = destructive/foreground según contexto, nunca valores hex sueltos en componentes.
- Iconografía: `lucide-react`.

## Patrones
- **Card de métrica:** label uppercase muted + valor grande + delta opcional con icono/tendencia + contexto accesible. Misma estructura en todo el producto.
- **Tabla:** shadcn `Table` + TanStack Table para sorting/filtros; `tabular-nums` en montos; acciones en `DropdownMenu`; estados vacíos explícitos; en mobile se transforma en lista de items.
- **Formularios:** label visible, error debajo del campo, `Input/Select/Textarea` de shadcn, botones a la derecha en desktop y sticky/full-width en mobile.
- **Modales/Sheet:** `Dialog` en desktop; `Sheet`/bottom sheet en mobile para alta rápida. Título corto, acción primaria clara, cancelar accesible.
- **Filtros:** barra consistente (`Input` búsqueda + `Select`/`Popover` + chips removibles); no inventar filtros visuales distintos por vista.
- **Estados:** `Skeleton` para carga, estado vacío con CTA, error con reintento y feedback con `sonner` toast.

## Cómo agregar un componente
1. Instalar/generar con shadcn (`pnpm dlx shadcn@latest add <component>`) y revisar contra los tokens del proyecto.
2. Crear wrappers de dominio en `src/components/<área>` sin duplicar estilos.
3. Verificar desktop y mobile (incluido teclado/focus visible).
4. Correr `pnpm lint`, `pnpm typecheck` y tests relacionados.

## Checklist antes de cerrar UI
- [ ] Sin colores/radios/espaciados hardcodeados fuera de tokens.
- [ ] Textos en español, código en inglés, brand desde config.
- [ ] Funciona en 360px de ancho y en desktop.
- [ ] Focus visible, labels y contraste adecuados.
- [ ] Montos formateados con moneda/locale centralizados y `tabular-nums`.
