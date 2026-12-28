# Design System — Mango

> Fuente de verdad visual de Mango (Wallet v2). Estética neutral, limpia y
> formal inspirada en shadcn/ui (`dashboard-01` como referencia de dashboard)
> y su tema neutral: superficies blanco/negro/gris, sin identidad cromática.
> Tokens canónicos: `src/app/globals.css`. Componentes base:
> `src/components/ui`.

## 1. Identidad

- **Nombre:** `Mango` (siempre desde `src/config/brand.ts`; nunca hardcodear).
- **Concepto:** interfaz formal con tokens neutrales de shadcn. El único color
  semántico que conserva croma es `--destructive` (rojo estándar de shadcn)
  para errores, acciones destructivas y montos negativos. `--success` y
  `--warning` existen como alias semánticos pero su valor es neutro.
- **Logo:** componente `BrandMark` (`src/components/layout/brand-mark.tsx`):
  tile cuadrado redondeado con el ícono Lucide `Wallet` y colores
  `sidebar-primary` / `sidebar-primary-foreground`. Se usa en sidebar, topbar
  mobile y login. `src/app/icon.svg` replica el mismo concepto en SVG estático.
- **Tipografía única:** `Geist` vía `next/font/google` (`--font-geist-sans` en
  `src/app/layout.tsx`). Se usa para todo: títulos, subtítulos, cuerpo, tablas,
  controles, montos, tooltips y diálogos. No hay segunda fuente ni utilidad
  `font-heading`.
- **Números:** siempre `tabular-nums`, formateados con `formatAmount` / `es-UY`.
  Usan la misma Geist que el resto de la UI.
- **Iconografía:** `lucide-react`, tamaños `size-3` a `size-5`, color heredado
  (`text-muted-foreground` / `text-subtle-foreground`); nunca emojis como iconos.
- **Densidad:** `text-sm` como base de cuerpo/controles/tablas y `text-xs` para
  metadatos, ayudas y labels de sección. Sin tamaños arbitrarios
  (`text-[13px]`, `text-[10px]`, etc.) ni mayúsculas forzadas con tracking.

### Escala tipográfica (roles fijos)

| Rol | Clases |
|---|---|
| Título de página | `text-2xl font-semibold tracking-tight` |
| Título de card / diálogo / sección | `text-base font-semibold` (card `size=sm`: `text-sm`) |
| Métrica KPI | `text-2xl font-semibold tracking-tight tabular-nums` (`@[250px]/card:text-3xl` en cards resumen) |
| Cuerpo, controles, tabla, items | `text-sm` |
| Descripción / subtítulo | `text-sm text-muted-foreground` |
| Label de formulario | `text-sm font-medium` |
| Metadato / ayuda / label de sección | `text-xs text-muted-foreground` |
| Tabla: header / celda | `text-xs font-medium text-muted-foreground` / `text-sm` |
| Tooltip | `text-xs leading-relaxed` sobre `bg-foreground text-background` |
| Error / alerta | `text-sm text-destructive` (o `text-xs` en banners compactos) |

## 2. Tokens semánticos

Definidos en `src/app/globals.css` en OKLCH para `:root` (claro) y `.dark`.
Los componentes consumen las utilidades derivadas (`bg-card`,
`text-muted-foreground`, `border-border`, `text-destructive`, etc.).

- **Claro:** `--background` / `--card` / `--popover` blanco puro; `--foreground`
  `oklch(0.145 0 0)`; `--primary` `oklch(0.205 0 0)`; `--secondary` / `--muted`
  / `--accent` `oklch(0.97 0 0)`; `--muted-foreground` `oklch(0.556 0 0)`;
  `--border` e `--input` `oklch(0.922 0 0)`; `--ring` `oklch(0.708 0 0)`;
  `--sidebar` `oklch(0.97 0 0)` (lienzo del shell; `--sidebar-accent`
  `oklch(0.93 0 0)` para ítem activo).
- **Oscuro:** `--background` `oklch(0.145 0 0)`; `--foreground`
  `oklch(0.985 0 0)`; `--card` / `--popover` / `--sidebar` `oklch(0.205 0 0)`;
  `--primary` `oklch(0.922 0 0)`; `--secondary` / `--muted` / `--accent`
  `oklch(0.269 0 0)`; `--muted-foreground` `oklch(0.708 0 0)`; `--border`
  `oklch(1 0 0 / 10%)`; `--input` `oklch(1 0 0 / 15%)`.
- **Semánticos extra:** `--destructive` rojo shadcn (claro
  `oklch(0.577 0.245 27.325)` / oscuro `oklch(0.704 0.191 22.216)`);
  `--destructive-soft`; `--success` y `--warning` (con `-foreground`/`-soft`)
  en grises; `--surface-raised` / `--surface-sunken`; `--subtle-foreground`;
  `--scrollbar-thumb` / `--scrollbar-thumb-hover`; `--tag-a/b/c` y `-bg`.
- **Gráficos:** `--chart-1..5` son una escala de grises (en claro de
  `oklch(0.205 0 0)` a `oklch(0.87 0 0)`; en oscuro invertida en luminosidad).
  Los gráficos del dashboard usan shadcn charts (`src/components/ui/chart.tsx`
  sobre Recharts) con estos tokens y `color-mix` con `--card` para matices. El
  heatmap y `SavingsRing` siguen siendo SVG propio tokenizado.
- **Forma:** `--radius: 0.625rem` (escala shadcn). Cards, modales, sheets,
  popovers y mini-cards usan `rounded-xl`; controles y elementos internos
  `rounded-lg`/`rounded-md`; pills/avatares `rounded-full`.
- **Sombras:** `shadow-card` (`--elevation-card`, reposo de cards y paneles),
  `shadow-raised` (hover de superficies clicables), `shadow-pop`
  (`--elevation-pop`, popovers, dropdowns, sheets, FAB).
- **Etiquetas de usuario:** `src/lib/design/palette.ts` conserva los valores
  hex persistidos en `LocalTag.color`; los presets y el default ahora son
  grises neutros. La UI pinta las etiquetas con tokens neutrales
  (`Badge variant="outline"`, `bg-muted-foreground` para el punto) y ya no
  ofrece selector de color ni aplica el color guardado en badges/pills.

## 3. Reglas de uso

- **Solo tokens.** Prohibido usar escalas crudas de Tailwind
  (`text-emerald-600`, `bg-red-500`, `border-gray-200`, etc.) o hex/rgb en
  componentes. Usar `text-success`, `text-destructive`, `bg-muted`,
  `border-border`, `text-muted-foreground`, `text-subtle-foreground`.
- **Primitivos primero.** Usar `src/components/ui/*` (shadcn/ui + Radix) y
  wrappers de dominio. No agregar librerías UI alternativas ni CSS ad-hoc por
  pantalla.
- **Jerarquía de texto:** títulos y montos en `text-foreground`; subtítulos,
  ayudas y metadatos en `text-muted-foreground`; datos poco relevantes en
  `text-subtle-foreground`.
- **Scrollbars:** se conserva el sistema minimalista existente: pista
  transparente, pulgar fino redondeado con tokens, oculto por defecto y visible
  con `[data-scrollbar-visible]` (gestionado por `ScrollbarVisibilityManager`),
  margen de 4px en ambos ejes, fallback Firefox en `@supports not`.
- **Ingresos vs gastos:** montos negativos/errores en `text-destructive`;
  ingresos y valores positivos usan `text-success`, que en el tema neutral se ve
  como primer plano; el resto en `text-foreground` / `text-muted-foreground`.
- **Colores dinámicos:** `style` inline solo con variables CSS/tokens o datos de
  gráficos (`var(--chart-n)`, `color-mix`). Nunca un hex nuevo en un componente.
- **Mobile-first real:** 360px es el ancho mínimo de referencia. En mobile se
  usan listas, `Sheet`, topbar y FAB; en desktop (`lg+` para la tabla de
  movimientos) tabla y sidebar con layout inset.
- **Cards:** `Card` tiene borde `border` y sombra `shadow-card` (sin sombras
  ad-hoc). No anidar cards. Las cards clicables pueden sumar `hover:shadow-raised`
  y translate sutil; las estáticas/formularios no se levantan.
- **Cards de métrica:** el resumen del dashboard usa 4 cards individuales estilo
  `dashboard-01` (grid 1/2/4 columnas; `CardDescription` con label + ícono,
  `CardAction` con `Badge` de variación, `CardTitle` KPI grande y `CardFooter`
  en tono levemente más oscuro (`bg-muted/40` con borde superior) para la
  tendencia y descripción; sin degradados en la card.
  Los resúmenes de Cuentas y Movimientos también son grids de cards con borde y
  `shadow-card`; las métricas secundarias del dashboard van en una card-tira
  compacta con divisores.

### Excepciones documentadas

| Archivo | Contenido | Motivo |
|---|---|---|
| `src/app/globals.css` | Valores OKLCH y rgba de elevaciones en tokens | Única fuente de colores/sombras |
| `src/lib/design/palette.ts` | Hex grises de presets de etiquetas | Valores persistidos en datos de usuario |
| `src/app/login/login-form.tsx` | Logo de Google (4 hex de marca) | Marca de terceros, no se recolorea |
| `src/app/layout.tsx` | `viewport.themeColor` (`#ffffff` / `#0a0a0a`) | Requiere color literal; valores neutros del tema |
| `src/app/icon.svg` | Fondo `#171717` + trazo `#fafafa` | Asset estático neutral sin acceso a CSS |

`src/components/ui/*` está tokenizado (`card`, `popover`, `dropdown-menu`,
`select`, `sheet`, `button`, `badge`, `input`, `table`, `tooltip`, etc.).

## 4. Patrones de componentes

- **Shell inset (desktop):** `AppShell` pinta el fondo exterior con
  `bg-sidebar`; el sidebar es un panel lateral sobre ese lienzo (sin borde
  derecho) y el contenido principal es una tarjeta inset separada:
  `bg-background md:m-2 md:ml-0 md:rounded-xl md:border md:shadow-card`
  (con `md:ml-2` cuando el sidebar está colapsado). En mobile se conserva topbar
  fija, `Sheet` lateral y FAB. Toda la máquina de estados del sidebar se
  mantiene: preferencia en `localStorage` (`mango:sidebar-expanded`), hover/rueda
  en el borde de 12px, pin/colapso con `PanelLeftClose`/`PanelLeftOpen`, cierre
  con delay, `Escape`, `inert`/`aria-hidden` y foco accesible. La navegación
  (`Este mes`/`Movimientos`) se separa de la lista de cuentas con un espacio en
  blanco amplio (`mt-10`, sin línea divisoria); cada grupo de cuentas se pliega con chevron (abierto por defecto,
  `aria-expanded`/`aria-controls`) y ya no tiene alta rápida `+`: queda el botón
  general `Nueva cuenta`. El footer ordena `Nuevo movimiento` arriba de la fila
  `Ajustes` + tema/salir; los íconos de tema y salir comparten el tono atenuado
  de la navegación.
- **Página:** `PageHeader` (título `text-2xl font-semibold tracking-tight`,
  descripción `text-sm text-muted-foreground`, acciones con wrap). Contenedor
  fluido sin `max-w` fijo: `flex w-full flex-col p-4 md:p-6 xl:p-8` (con
  `pb-24` en mobile si hay FAB). Movimientos en desktop usa
  `lg:h-[calc(100dvh-1rem)] lg:min-h-0 lg:overflow-hidden` (descuenta el inset
  del shell) y la tabla ocupa el alto restante.
- **InfoHint:** `src/components/layout/info-hint.tsx` (`InfoHint label="..."
  >texto</InfoHint>`): ícono `Info` con Tooltip al hover/focus y Popover al
  click/touch. Usarlo para explicaciones técnicas o largas en lugar de párrafos
  permanentes; en ajustes va inline al lado del título de sección.
- **Card:** `Card` shadcn con `rounded-xl border bg-card shadow-card`.
  Interactivas/clicables pueden sumar `hover:shadow-raised
  hover:-translate-y-0.5`; formularios, tablas y estáticas no se levantan. Usar
  `gap-0 py-0` si el contenido va a sangre.
- **Badge/Pill:** `Badge` shadcn (`text-xs`) para estados, variaciones y
  etiquetas; tonos neutrales (`secondary`/`outline`) y `destructive` solo para
  alertas/atrasos.
- **Tabla ledger (desktop):** `Table` shadcn con `containerClassName` para el
  scroll interno (`min-h-0 flex-1 overflow-auto`), `TableHead` sticky con fondo
  `bg-card` opaco y `text-xs`, filas `text-sm`, `tabular-nums`, selección por
  checkbox, acciones en `DropdownMenu`, footer sticky y `EmptyState` centrado.
  En mobile (`<lg`) se renderiza una lista compacta en card (`rounded-xl border
  shadow-card`), sin cards individuales por fila. La edición inline usa
  `InlineEditCell` (doble clic o Enter/F2; Enter guarda, Escape cancela, blur
  guarda) y filtros por columna con operadores según tipo.
- **Selector de mes:** `MonthPicker` (`src/components/ui/month-picker.tsx`)
  reemplaza los `<input type="month">` nativos en Dashboard, calendario,
  evolución y filtros de Movimientos; helpers puros en
  `src/lib/ui/month-picker.ts`.
- **Dashboard:** grilla de 12 columnas desde `xl`. Evolución mensual ocupa todo
  el ancho (`xl:col-span-12`) con el gráfico de área a la izquierda y el panel
  `Ahorro del período` a la derecha; Distribución y Actividad comparten fila
  6/6 (si una se oculta, la hermana ocupa el ancho completo); Calendario va
  full width con tres columnas (heatmap, radar semanal e insights); Cuentas
  queda debajo. En `<xl` las cards se apilan y las cards de una misma fila
  comparten altura (`h-full`).
- **Gráficos del dashboard (shadcn charts):**
  - **Evolución mensual:** `AreaChart` con `ChartContainer`, `ChartConfig`,
    gradientes, `CartesianGrid`, `XAxis`, `ChartTooltip` +
    `ChartTooltipContent` (montos formateados y mes completo) y `ChartLegend` +
    `ChartLegendContent`; series Ingresos/Gastos/Ahorro superpuestas (sin
    `stackId`).
  - **Distribución:** donut `PieChart` con tooltip por categoría (monto y `%`),
    total centrado, leyenda compacta con puntos y detalle de las **5 mayores
    categorías**; el resto se agrupa en “Otras categorías” (`buildCategoryBreakdown`
    en `src/lib/ui/dashboard-charts.ts`). Los helpers de top 5/Otros tienen
    tests.
  - **Calendario:** heatmap + `RadarChart` (`PolarGrid`, `PolarAngleAxis`,
    `Radar`, `ChartTooltipContent`) para el patrón semanal + panel de insights.
  - **Actividad:** listas limitadas a 5 filas (`Actividad reciente` y `Mayores
    gastos/ingresos`) para equilibrar la fila.
  - Tooltips y leyendas usan `text-xs`, tokens semánticos y `shadow-pop`; no
    usar librerías de charts fuera de `recharts`/shadcn chart.
- **Heatmap de calendario:** escala secuencial gris relativa al máximo diario
  del mes (`heatBucket` 0–5 en `src/lib/ui/heatmap.ts`) con `color-mix` de
  `var(--chart-1)` sobre `var(--card)` (tope 58%), celdas cuadradas, ring de
  `hoy` y leyenda `Menos gastos / Más gastos`. No usar umbrales fijos por monto.
- **Filtros:** barra consistente (`Input` búsqueda + `Select`/`Popover` +
  chips/badge con cantidad de filtros activos). El panel de filtros de
  Movimientos arranca cerrado por defecto, incluso si llegan filtros por URL;
  los filtros de URL se aplican igual y se abren solo con el botón `Filtros`.
  El panel es una superficie (`bg-card rounded-xl border shadow-card`).
- **Ajustes:** `SettingsSection` con secciones planas separadas por
  `border-b`, título `text-base font-semibold`, descripción
  `text-sm text-muted-foreground`, `InfoHint` inline y controles en filas sin
  cajas por ítem.
- **Demo data / cuenta de ejemplo:** sandbox en memoria del `WalletProvider`
  (`createDemoWalletData`, `stripDemoData`), sin escribir en IndexedDB; al
  salir restaura los datos reales. Botón solo en Ajustes → Datos y respaldo; el
  banner de modo demo tiene acción para salir.
- **Importación CSV/XLS:** `ImportStatementDialog` en Movimientos: archivo
  CSV/TSV/XLS/XLSX → mapeo de columnas con `Select` → vista previa → confirmación
  con dedupe por hash; usa tokens (`bg-muted/40`, `border`, `text-warning`).
- **Edición inline:** sugerencias de beneficiario/categoría con
  `Popover`/`PopoverContent` tokenizados (`bg-popover`, `shadow-pop`,
  `ring-border`), nunca `<datalist>` nativo.
- **Formularios:** label visible y asociado (`text-sm font-medium`), error debajo
  del campo, `Input`/`Select`/`Textarea`/`Switch`/`Checkbox` shadcn, dialog con
  título corto, acción primaria clara y cancelar accesible; en mobile acciones
  sticky/full-width. Labels de sección en `text-xs text-muted-foreground`, sin
  mayúsculas ni tracking.
- **Diálogos/Sheet:** `Dialog` para edición/confirmación; `Sheet` para
  navegación o alta rápida en mobile. Título `text-base font-semibold`; usar
  `shadow-pop` en superficies flotantes y limitar `max-w`/`max-h` al viewport.
  Overlays con fade `bg-black/20` sin `backdrop-blur`; evitar `backdrop-filter`
  en superficies grandes o sticky.
- **Estados:** `Skeleton` en carga, `EmptyState` (icono, título, descripción,
  acción opcional) para vacíos, `toast` de `sonner` sin `richColors` para
  feedback.
- **Gráficos:** shadcn charts (`src/components/ui/chart.tsx`, `ChartContainer`,
  `ChartConfig`, `ChartTooltip`/`ChartTooltipContent`,
  `ChartLegend`/`ChartLegendContent`) sobre Recharts, con `var(--chart-n)` y
  `color-mix` sobre `--card`; tooltips y leyendas en `text-xs`. No introducir
  otra librería de charts sin ADR. El heatmap y `SavingsRing` permanecen en SVG
  propio tokenizado con `role="img"` y `aria-label`.

## 5. Cómo agregar o cambiar UI

1. Revisar este documento y los tokens de `globals.css`.
2. Si falta un primitivo, generarlo con shadcn y revisar que use tokens.
3. Crear wrappers de dominio en `src/components/<área>/` y mantener la lógica
   pura en `src/lib/local/*` con tests Vitest.
4. Verificar 360px, desktop, teclado y foco visible; si hay explicación larga,
   moverla a `InfoHint`.
5. Correr `pnpm lint`, `pnpm typecheck` y `pnpm test`; para cambios visuales
   amplios, `pnpm build`.

## 6. Checklist de cierre UI

- [ ] Sin colores/radios/sombras hardcodeados fuera de tokens y excepciones.
- [ ] Sin `font-heading`, `text-[Npx]` ni mayúsculas/tracking ad-hoc.
- [ ] Sin lógica de negocio dentro de JSX; helpers puros testeados.
- [ ] Textos de UI en español; código/nombres/commits en inglés.
- [ ] Marca leída desde `src/config/brand.ts`; logo con `BrandMark` (Lucide `Wallet`).
- [ ] Montos con `formatAmount` y `tabular-nums`; fechas ISO al persistir.
- [ ] Jerarquía de texto: títulos/montos fuertes; secundarios en grises.
- [ ] Cards con `rounded-xl border shadow-card`; KPI del dashboard como cards
      individuales; lift solo en superficies clicables; sin cards anidadas.
- [ ] Layout inset: sidebar sobre lienzo `bg-sidebar` y contenido en panel
      `bg-background` separado con margen/radio/borde/sombra en desktop.
- [ ] Layout fluido sin `max-w` fijo; tabla de Movimientos llena el alto útil en
      desktop (`lg:h-[calc(100dvh-1rem)]`).
- [ ] Filtros de Movimientos cerrados por defecto; filtros de URL igual aplican.
- [ ] Explicaciones largas en `InfoHint`, no como texto permanente.
- [ ] Sidebar accesible: abierto por defecto y persistido, toggle fija/colapsa,
      hover/rueda/foco en el borde, `Escape`, `inert` oculto.
- [ ] Funciona en 360px y desktop; foco visible, labels y contraste.
- [ ] `pnpm lint`, `pnpm typecheck` y tests relevantes en verde.
