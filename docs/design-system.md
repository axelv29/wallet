# Design System — Mango

> Fuente de verdad visual de Mango (Wallet v2). Identidad heredada de la v1
> (`legacy/v1/css/base.css`) y portada a tokens semánticos de Tailwind/shadcn.
> Tokens canónicos: `src/app/globals.css`. Catálogo de componentes base:
> `src/components/ui`.

## 1. Identidad

- **Nombre:** `Mango` (leer siempre de `src/config/brand.ts`; nunca hardcodear).
- **Concepto v1:** fondo papel cálido, superficies blancas, acento índigo,
  tipografía DM Sans, bordes suaves y radios contenidos. Información antes que
  decoración: ledger denso y legible en desktop, listas cómodas en mobile.
- **Tipografía:** DM Sans variable vía `next/font/google` en `src/app/layout.tsx`
  (`--font-dm-sans`, clase `font-sans` global). Títulos con `tracking-tight`.
- **Montos:** siempre `tabular-nums`, formateados con `formatAmount` / `es-UY`.
- **Iconografía:** `lucide-react`, tamaños `size-3` a `size-5`; nunca emojis
  como iconos de UI.

## 2. Tokens semánticos

Definidos en `src/app/globals.css` para `:root` (claro) y `.dark` (oscuro).
Los componentes consumen las utilidades que Tailwind deriva de estos tokens
(`bg-card`, `text-muted-foreground`, `border-border`, `text-success`, etc.).

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `--background` | `#f5f4f1` | `#111113` | Fondo de la app |
| `--foreground` | `#18181b` | `#f4f4f5` | Texto principal |
| `--card` / `--popover` | `#ffffff` | `#18181b` | Superficies |
| `--primary` | `#5b52f5` | `#7c75f8` | Acento, acción primaria |
| `--primary-foreground` | `#ffffff` | `#111113` | Texto sobre acento |
| `--secondary` / `--muted` | `#f0eeeb` | `#1f1f23` | Superficie secundaria |
| `--muted-foreground` | `#52525b` | `#a1a1aa` | Texto secundario |
| `--accent` | `#eceafd` | `#1e1c3a` | Hover/selección suave |
| `--accent-foreground` | `#4740e8` | `#c7c3ff` | Texto sobre acento suave |
| `--destructive` | `#dc2626` | `#f87171` | Negativo, errores |
| `--destructive-soft` | `#fee2e2` | `#450a0a` | Fondo de alerta/negativo |
| `--success` | `#16a34a` | `#4ade80` | Ingresos, confirmación |
| `--success-soft` | `#dcfce7` | `#052e16` | Fondo positivo |
| `--warning` | `#c47b0a` | `#fbbf24` | Avisos, cobertura parcial |
| `--warning-soft` | `#fef3c7` | `#431407` | Fondo de aviso |
| `--border` | `#e3e0db` | `#303036` | Bordes y separadores |
| `--input` | `#d6d1c9` | `#3a3a42` | Borde de controles |
| `--ring` | `#8b83f7` | `#8b83f7` | Foco visible |
| `--surface-raised` | `#f0eeeb` | `#1f1f23` | Superficie elevada |
| `--surface-sunken` | `#ebe9e5` | `#27272a` | Superficie hundida |
| `--subtle-foreground` | `#a1a1aa` | `#52525b` | Texto terciario |
| `--chart-1..5` | `#5b52f5 #16a34a #c47b0a #9d174d #1e40af` | `#7c75f8 #4ade80 #fbbf24 #e9d5ff #bfdbfe` | Gráficos |
| `--sidebar-*` | blanco / texto `#18181b` / acento índigo | `#18181b` / texto `#f4f4f5` | Shell lateral |
| `--tag-a/b/c` + `-bg` | rosa / amarillo / azul suaves | equivalentes oscuros | Pills de etiquetas del sistema |

Radios: `--radius: 0.5rem` → `rounded-sm` 4.8px, `rounded-md` 6.4px,
`rounded-lg` 8px (controles/cards), `rounded-xl` 12px (modales/superficies),
`rounded-full` solo para pills, avatares y dots.

Sombras: `shadow-card` (superficies en reposo) y `shadow-pop` (popovers,
dropdowns, selects y sheets). Definidas con `--elevation-*` en `globals.css`.

## 3. Reglas de uso

- **Solo tokens.** Prohibido usar escalas crudas de Tailwind
  (`text-emerald-600`, `bg-red-500`, `border-gray-200`, etc.) o hex/rgb en
  componentes. Usar `text-success`, `text-destructive`, `bg-muted`,
  `border-border`, `text-muted-foreground`.
- **Primitivos primero.** Usar `src/components/ui/*` (shadcn/ui + Radix) y
  wrappers de dominio. No agregar librerías UI alternativas ni CSS ad-hoc por
  pantalla.
- **Ingresos vs gastos:** montos positivos/ingresos en `text-success`; negativos
  o acciones destructivas en `text-destructive`; contexto neutro en
  `text-foreground`/`text-muted-foreground`.
- **Etiquetas de usuario:** los colores persistidos salen de
  `src/lib/design/palette.ts` (`TAG_COLOR`, `TAG_COLOR_PRESETS`,
  `DEFAULT_TAG_COLOR`). Al crear una etiqueta nueva usar `DEFAULT_TAG_COLOR`;
  en UI de edición ofrecer `TAG_COLOR_PRESETS`.
- **Colores dinámicos:** cuando un valor depende de datos (categorías, tags,
  heatmap) se permite `style` inline únicamente con variables CSS o colores
  provenientes de `palette.ts`/tokens. Nunca un hex nuevo en el componente.
- **Mobile-first real:** 360px es el ancho mínimo de referencia. En mobile se
  usan listas/cards, `Sheet` y acciones táctiles; en desktop (`md+`) tabla y
  sidebar. No se achica una tabla desktop.

### Excepciones documentadas

| Archivo | Contenido | Motivo |
|---|---|---|
| `src/lib/design/palette.ts` | Hex de presets de etiquetas | Valores persistidos en datos de usuario |
| `src/app/login/login-form.tsx` | Logo de Google (4 hex de marca) | Marca de terceros, no se recolorea |
| `src/app/layout.tsx` | `viewport.themeColor` | Requiere color literal; valores del tema |
| `src/app/icon.svg` | Acento de marca | Asset estático, sin acceso a CSS |

`src/components/ui/*` ya está tokenizado (`card`, `popover`, `dropdown-menu`,
`select`, `sheet`, `button`, `badge`, `input`, etc.). No reemplazar tokens por
hex al actualizar primitivos.

## 4. Patrones de componentes

- **Página:** `PageHeader` (título `text-2xl font-semibold tracking-tight`,
  descripción `text-sm text-muted-foreground`, acciones a la derecha). Existe
  `PageHeader` en `src/components/layout/page-header.tsx`.
  Contenedor estándar: `mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 md:p-8`.
- **Card:** `Card` shadcn con `shadow-card ring-1 ring-border`; `CardHeader` +
  `CardContent`. No usar bordes/sombras sueltas por pantalla.
- **Métrica:** `MetricCard` (`src/components/stats/metric-card.tsx`): label
  uppercase muted, valor grande `text-2xl font-semibold tabular-nums`, hint
  opcional y tono `positive`/`negative`.
- **Badge/Pill:** `Badge` shadcn para estados; tags con color de usuario usan
  el color persistido con fondo suave (`color-mix` o `bg-{color}/15`).
- **Tabla ledger (desktop):** `Table` shadcn, header con botones de
  ordenamiento accesibles, filas densas, `tabular-nums` en montos, selección por
  checkbox, acciones en `DropdownMenu`, estados vacíos con `EmptyState`.
  En mobile se renderiza una lista de cards/items, no la tabla.
  La edición inline usa `InlineEditCell` (doble clic o Enter/F2; Enter guarda,
  Escape cancela, blur guarda) y los filtros por columna viven en
  `TransactionsColumnFilters` con operadores según tipo de dato. La agrupación
  por período usa filas de encabezado con checkbox de grupo y total.
- **Demo data / cuenta de ejemplo:** `src/lib/local/demo-data.ts` genera la
  cuenta de ejemplo (`createDemoWalletData`). El modo ejemplo es un sandbox en
  memoria del `WalletProvider`: no escribe en IndexedDB, al salir (`exitDemoMode`)
  se descartan los cambios y se restauran los datos reales; al cargar se limpia
  cualquier registro demo persistido por versiones previas (`stripDemoData`).
  No autoseedear datos demo en el almacenamiento real.
- **Importación CSV/XLS:** `ImportStatementDialog` en Movimientos: archivo CSV/TSV/XLS/XLSX → mapeo de columnas con `Select` shadcn → vista previa (fechas ISO, montos formateados, tags/cuotas/notas) → confirmación con dedupe por hash. Usa tokens (`bg-muted/40`, `border`, `text-warning`) y no depende de IA.
- **Edición inline:** las sugerencias de beneficiario/categoría usan
  `Popover`/`PopoverContent` tokenizados (`bg-popover`, `shadow-pop`,
  `ring-border`), nunca `<datalist>` nativo ni estilos del sistema.
- **Filtros:** barra consistente (`Input` búsqueda + `Select`/`Popover` +
  chips removibles) y panel de filtros colapsable; en mobile hoja o panel
  desplegable.
- **Formularios:** label visible y asociado, error debajo del campo,
  `Input`/`Select`/`Textarea`/`Switch`/`Checkbox` shadcn, dialog con título
  corto, acción primaria clara y cancelar accesible; en mobile acciones
  sticky/full-width.
- **Diálogos/Sheet:** `Dialog` para edición/confirmación; `Sheet` para
  navegación o alta rápida en mobile. Usar `shadow-pop` en superficies
  flotantes.
- **Estados:** `Skeleton` en carga, `EmptyState` (icono obligatorio, título,
  descripción, acción opcional) para vacíos, `toast` de `sonner` para feedback.
- **Gráficos:** SVG puro con `var(--chart-n)`, `var(--success)`,
  `var(--destructive)`, `var(--primary)`. No introducir librería de charts sin
  ADR; mantener `role="img"` y `aria-label`.
- **Shell y navegación:** sidebar `bg-sidebar` con marca, patrimonio neto en
  `bg-surface-raised`, período compartido y cuentas agrupadas; en mobile el
  mismo contenido va en `Sheet` lateral y el alta rápida usa FAB
  (`bg-primary`, `shadow-pop`, `aria-label`). No duplicar estado de período en
  pantallas: usar `useShell()`.

## 5. Cómo agregar o cambiar UI

1. Revisar este documento y los tokens de `globals.css`.
2. Si falta un primitivo, generarlo con shadcn y revisar que use tokens.
3. Crear wrappers de dominio en `src/components/<área>/` y mantener la lógica
   pura en `src/lib/local/*` con tests Vitest.
4. Verificar 360px, desktop, teclado y foco visible.
5. Correr `pnpm lint`, `pnpm typecheck` y `pnpm test`; para cambios visuales
   amplios, `pnpm build`.

## 6. Checklist de cierre UI

- [ ] Sin colores/radios/sombras hardcodeados fuera de tokens y excepciones.
- [ ] Sin lógica de negocio dentro de JSX; helpers puros testeados.
- [ ] Textos de UI en español; código/nombres/commits en inglés.
- [ ] Marca leída desde `src/config/brand.ts`.
- [ ] Montos con `formatAmount` y `tabular-nums`; fechas ISO al persistir.
- [ ] Funciona en 360px y desktop; foco visible, labels y contraste.
- [ ] `pnpm lint`, `pnpm typecheck` y tests relevantes en verde.
