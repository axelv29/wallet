# Design System — Mango

> Fuente de verdad visual de Mango (Wallet v2). Identidad “Mango editorial”:
> papel cálido, superficies marfil, tinta cacao y acento mango, con una UI
> más limpia y densa inspirada en la v1. Tokens canónicos: `src/app/globals.css`.
> Catálogo de componentes base: `src/components/ui`.

## 1. Identidad

- **Nombre:** `Mango` (leer siempre de `src/config/brand.ts`; nunca hardcodear).
- **Concepto:** interfaz formal y minimalista. Fondo papel cálido, superficies
  marfil sin bordes, texto tinta con jerarquía por grises cálidos y acento
  mango reservado para foco, selección, marca, gráficos y estados activos.
  Los botones primarios usan tinta cacao, no azul, para no robar protagonismo.
- **Tipografía dual** vía `next/font/google` en `src/app/layout.tsx`:
  - `Inter` (`--font-inter`) para UI, cuerpo, menús, tablas, formularios y montos.
  - `DM Sans` (`--font-dm-sans`, utilidad `font-heading`) para títulos, marca y
    números grandes de resumen.
  - Labels de sección/métrica en `text-[10px]`/`text-[11px]` uppercase con
    `tracking`, texto secundario en `text-muted-foreground`, terciario en
    `text-subtle-foreground`.
- **Montos:** siempre `tabular-nums`, formateados con `formatAmount` / `es-UY`.
- **Iconografía:** `lucide-react`, tamaños `size-3` a `size-5`, color heredado
  (`text-muted-foreground`/`text-subtle-foreground`); nunca emojis como iconos.
- **Densidad:** textos compactos (`13px` en filas/controles), sin párrafos
  explicativos largos dentro de cards o ajustes.

## 2. Tokens semánticos

Definidos en `src/app/globals.css` para `:root` (claro) y `.dark` (oscuro).
Los componentes consumen las utilidades que Tailwind deriva de estos tokens
(`bg-card`, `text-muted-foreground`, `border-border`, `text-success`, etc.).

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `--background` | `#f6f3ee` | `#141210` | Fondo de la app |
| `--foreground` | `#221f1b` | `#f4efe7` | Texto principal |
| `--card` / `--popover` | `#fffdf9` | `#1d1a17` / `#211d19` | Superficies |
| `--primary` | `#2b2722` | `#f0e7da` | Acción primaria (tinta cacao) |
| `--primary-foreground` | `#fffdf9` | `#1b1714` | Texto sobre acción primaria |
| `--secondary` / `--muted` | `#efeae2` / `#f0ebe3` | `#28231e` / `#25211c` | Superficie secundaria |
| `--muted-foreground` | `#6e685f` | `#b3aa9e` | Texto secundario |
| `--subtle-foreground` | `#a39c90` | `#7f766a` | Texto terciario / metadatos |
| `--scrollbar-thumb` | `#cdc4b6` | `#4b4238` | Pulgar de scrollbar visible |
| `--scrollbar-thumb-hover` | `#9d9486` | `#7e7468` | Pulgar de scrollbar al hover |
| `--accent` | `#f7e8dc` | `#3a2617` | Selección/hover activo cálido |
| `--accent-foreground` | `#8a4413` | `#f4b07a` | Texto/ícono activo mango |
| `--destructive` | `#b54437` | `#e07a6e` | Negativo, errores |
| `--destructive-soft` | `#f9e3df` | `#3d201d` | Fondo de alerta/negativo |
| `--success` | `#4b7f52` | `#8fb896` | Ingresos, confirmación |
| `--success-soft` | `#e4efe3` | `#1d2d20` | Fondo positivo |
| `--warning` | `#b07a1c` | `#dbbd73` | Avisos, cobertura parcial |
| `--warning-soft` | `#f8ecd4` | `#332912` | Fondo de aviso |
| `--border` | `#e7e1d7` | `#312b24` | Bordes y separadores |
| `--input` | `#d8d1c5` | `#3a332b` | Borde de controles |
| `--ring` | `#d9772b` | `#e58a42` | Foco visible y acento mango |
| `--surface-raised` | `#f1ece4` | `#25211c` | Superficie elevada |
| `--surface-sunken` | `#ebe5db` | `#2c2721` | Superficie hundida |
| `--chart-1..5` | mango `#d9772b`, salvia `#6f8b6b`, ciruela `#7c5a76`, té `#4f8a8b`, ocre `#c9a24b` | equivalentes suaves | Gráficos |
| `--sidebar-*` | marfil / tinta / acento mango | `#1d1a17` / texto perla / mango | Panel lateral acoplado |
| `--tag-a/b/c` + `-bg` | rosa / amarillo / azul suaves | equivalentes oscuros | Pills de etiquetas del sistema |

Radios: `--radius: 0.5rem` → `rounded-sm` 4.8px, `rounded-md` 6.4px,
`rounded-lg` 8px (controles/cards), `rounded-xl` 12px (paneles flotantes y
modales), `rounded-full` solo para pills, avatares y dots.

Sombras (definidas con `--elevation-*` en `globals.css`):

- `shadow-card`: superficies en reposo, muy sutil.
- `shadow-raised`: hover/levantado de superficies clicables.
- `shadow-pop`: popovers, dropdowns, selects, sheets y paneles flotantes.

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
  `text-subtle-foreground`. Evitar que todo compita con el mismo peso.
- **Scrollbars:** minimalistas y ocultas por defecto en menús, cards, tablas,
  diálogos y scroll de página. Pista transparente, sin flechas, pulgar fino
  redondeado con tokens `--scrollbar-thumb` / `--scrollbar-thumb-hover`, oculto
  hasta scrollear (se desvanece a los ~900ms de inactividad) o hasta hacer hover
  en el borde derecho/inferior del contenedor (zona de 16px). La pista tiene un
  margen de 4px en ambos ejes para que el pulgar nunca toque los bordes de la
  card (también aplica a scrollbars horizontales).
  `ScrollbarVisibilityManager` (montado en `Providers`) escucha scroll y
  pointermove de forma delegada en `document`, marca el contenedor con
  `data-scrollbar-visible` y cubre también portales de Radix. El CSS vive en
  `globals.css`; en Firefox usa `scrollbar-width: thin` + `scrollbar-color`
  dentro de `@supports not selector(::-webkit-scrollbar)`. No agregar
  scrollbars nativas sin tokenizar ni reemplazar por `ScrollArea` salvo motivo
  funcional.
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
  usan listas, `Sheet`, topbar y FAB; en desktop (`lg+` para la tabla de
  movimientos) tabla y sidebar acoplado. No se achica una tabla desktop.
- **Sin abuso de cards:** no envolver cada métrica, fila o sección en una card.
  Agrupar métricas en una franja con divisores; reservar cards para piezas de
  contenido reales (gráfico, tabla, panel de cuentas). Nunca cards anidadas.

### Excepciones documentadas

| Archivo | Contenido | Motivo |
|---|---|---|
| `src/app/globals.css` | Hex de paleta en tokens | Única fuente de colores |
| `src/lib/design/palette.ts` | Hex de presets de etiquetas | Valores persistidos en datos de usuario |
| `src/app/login/login-form.tsx` | Logo de Google (4 hex de marca) | Marca de terceros, no se recolorea |
| `src/app/layout.tsx` | `viewport.themeColor` | Requiere color literal; valores del tema |
| `src/app/icon.svg` | Acento de marca mango | Asset estático, sin acceso a CSS |

`src/components/ui/*` ya está tokenizado (`card`, `popover`, `dropdown-menu`,
`select`, `sheet`, `button`, `badge`, `input`, `table`, etc.). No reemplazar
tokens por hex al actualizar primitivos.

## 4. Patrones de componentes

- **Página:** `PageHeader` (título `font-heading text-2xl font-semibold
  tracking-tight`, descripción corta opcional `text-[13px]
  text-muted-foreground`, acciones a la derecha con wrap). Contenedor fluido
  sin ancho máximo fijo: `flex w-full flex-col p-4 md:p-6 xl:p-8` (con
  `pb-24` en mobile si hay FAB). Movimientos en desktop usa
  `lg:h-dvh lg:min-h-0 lg:overflow-hidden` y la tabla ocupa el alto restante.
- **InfoHint:** `src/components/layout/info-hint.tsx` (`InfoHint label="..."
  >texto</InfoHint>`): ícono `Info` con Tooltip al hover/focus y Popover al
  click/touch. Usarlo para explicaciones técnicas o largas en lugar de
  párrafos permanentes; en ajustes va inline al lado del título de sección.
- **Card:** `Card` shadcn sin borde/ring, `rounded-lg`, `shadow-card`.
  Interactivas/clicables pueden sumar
  `transition-[transform,box-shadow] hover:-translate-y-0.5
  hover:shadow-raised`; formularios, tablas y estáticas no se levantan.
  Usar `gap-0 py-0` si el contenido va a sangre.
- **Resumen de métricas:** una sola franja
  `bg-border/60 grid gap-px overflow-hidden rounded-lg shadow-card` con celdas
  `bg-card`; labels `10px` uppercase muted, valor `font-heading` y
  `tabular-nums`. No hay `MetricCard` por métrica.
- **Badge/Pill:** `Badge` shadcn para estados; tags con color de usuario usan
  el color persistido con fondo suave (`color-mix` o `bg-{color}/15`).
- **Tabla ledger (desktop):** `Table` shadcn con `containerClassName` para el
  scroll interno (`min-h-0 flex-1 overflow-auto`), `TableHead` sticky con
  fondo `bg-card` opaco y sin blur, filas densas (`px-3 py-2 text-[13px]`),
  `tabular-nums`, selección por checkbox, acciones en `DropdownMenu`, footer
  sticky y `EmptyState` centrado. En mobile (<`lg`) se renderiza una lista
  compacta sin cards individuales por fila, con separadores `divide-y`.
  La edición inline usa `InlineEditCell` (doble clic o Enter/F2; Enter guarda,
  Escape cancela, blur guarda) y filtros por columna con operadores según tipo.
- **Selector de mes:** `MonthPicker` (`src/components/ui/month-picker.tsx`) reemplaza los `<input type="month">` nativos en Dashboard, calendario y filtros de Movimientos. Trigger `Button` outline con ancho según contenido (`Diciembre de 2026` completo, sin recortes), `Popover` con navegación de año, grilla de meses en español, mes actual indicado y acción `Mes actual`; helpers puros en `src/lib/ui/month-picker.ts`.
- **Dashboard:** grilla bento de 12 columnas desde `xl` (Evolución 7 / Distribución 5; Actividad 6 / Calendario 6; Cuentas debajo). Si una sección se oculta, la hermana ocupa el ancho completo; en `<xl` las cards se apilan. Las cards de una misma fila comparten altura (`h-full`).
- **Heatmap de calendario:** escala secuencial relativa al máximo diario del mes (`heatBucket` 0–5 en `src/lib/ui/heatmap.ts`) con `color-mix` de `var(--chart-1)` sobre `var(--card)` (tope 58%), celdas cuadradas que llenan la grilla, números legibles en claro/oscuro, ring de `hoy` y leyenda `Menos gastos / Más gastos`. No usar umbrales fijos por monto.
- **Filtros:** barra consistente (`Input` búsqueda + `Select`/`Popover` +
  chips/badge con cantidad de filtros activos). El panel de filtros de
  Movimientos arranca **cerrado por defecto**, incluso si llegan filtros por
  URL; los filtros de URL se aplican igual y se abren solo con el botón
  `Filtros`. El panel es una superficie liviana (`bg-card rounded-lg
  shadow-card`), no una card con borde.
- **Ajustes:** `SettingsSection` (`src/components/settings/settings-section.tsx`)
  con secciones planas separadas por `divide-y`/`border-b`, título
  `text-[15px] font-semibold`, descripción corta opcional, `InfoHint` inline y
  controles en filas sin cajas por ítem. Nada de cards por sección.
- **Demo data / cuenta de ejemplo:** `src/lib/local/demo-data.ts` genera la
  cuenta de ejemplo (`createDemoWalletData`). El modo ejemplo es un sandbox en
  memoria del `WalletProvider`: no escribe en IndexedDB, al salir (`exitDemoMode`)
  se descartan los cambios y se restauran los datos reales; al cargar se limpia
  cualquier registro demo persistido por versiones previas (`stripDemoData`).
  No autoseedear datos demo en el almacenamiento real. El botón está solo en
  Ajustes → Datos y respaldo; el banner de modo demo tiene acción para salir.
- **Importación CSV/XLS:** `ImportStatementDialog` en Movimientos: archivo CSV/TSV/XLS/XLSX → mapeo de columnas con `Select` shadcn → vista previa (fechas ISO, montos formateados, tags/cuotas/notas) → confirmación con dedupe por hash. Usa tokens (`bg-muted/40`, `border`, `text-warning`) y no depende de IA.
- **Edición inline:** las sugerencias de beneficiario/categoría usan
  `Popover`/`PopoverContent` tokenizados (`bg-popover`, `shadow-pop`,
  `ring-border`), nunca `<datalist>` nativo ni estilos del sistema.
- **Formularios:** label visible y asociado, error debajo del campo,
  `Input`/`Select`/`Textarea`/`Switch`/`Checkbox` shadcn, dialog con título
  corto, acción primaria clara y cancelar accesible; en mobile acciones
  sticky/full-width.
- **Diálogos/Sheet:** `Dialog` para edición/confirmación; `Sheet` para
  navegación o alta rápida en mobile. Usar `shadow-pop` en superficies
  flotantes y limitar `max-w`/`max-h` al viewport. Los overlays usan fade con
  `bg-black/20` **sin `backdrop-blur`** (el blur de overlays y sticky headers
  provoca frames perdidos al abrir diálogos/menús y al scrollear); evitar
  `backdrop-filter` en superficies grandes o sticky.
- **Estados:** `Skeleton` en carga, `EmptyState` (icono obligatorio, título,
  descripción, acción opcional) para vacíos, `toast` de `sonner` para feedback.
- **Gráficos:** SVG puro con `var(--chart-n)`, `var(--success)`,
  `var(--destructive)`, `var(--primary)`. No introducir librería de charts sin
  ADR; mantener `role="img"` y `aria-label`.
- **Shell y navegación:** en desktop el sidebar es un panel acoplado a la
  izquierda (`md:sticky md:top-0 h-dvh w-64 shrink-0 border-r
  border-sidebar-border bg-sidebar`), abierto por defecto y recordado en
  `localStorage` (`mango:sidebar-expanded`); al colapsar anima su ancho a `0`,
  empuja el contenido con flex (sin overlay ni flotante) y usa
  `inert`/`aria-hidden` cuando está oculto. El borde izquierdo de 12px actúa
  como zona de hover/rueda para asomarlo temporalmente (se cierra al salir con
  delay breve o con `Escape`); el botón `PanelLeftClose`/`PanelLeftOpen` del
  header lo fija abierto o lo colapsa y persiste la preferencia. Jerarquía
  discreta: marca + toggle, patrimonio neto compacto + selector de período
  fantasma, navegación silenciosa, cuentas agrupadas sin íconos de categoría
  con separadores sutiles `bg-border/60` y acción `+ Nueva cuenta` fantasma, y
  footer plano con Ajustes/tema y un botón discreto `+ Nuevo movimiento` al
  final (sin CTA primario arriba). En mobile el mismo contenido va en `Sheet`
  lateral, con topbar y FAB (`bg-primary`, `shadow-pop`, `aria-label`). No
  duplicar estado de período en pantallas: usar `useShell()`.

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
- [ ] Sin lógica de negocio dentro de JSX; helpers puros testeados.
- [ ] Textos de UI en español; código/nombres/commits en inglés.
- [ ] Marca leída desde `src/config/brand.ts`.
- [ ] Montos con `formatAmount` y `tabular-nums`; fechas ISO al persistir.
- [ ] Jerarquía de texto: títulos/montos fuertes; secundarios en grises.
- [ ] Sin cards por métrica, sección o fila; lift solo en superficies clicables.
- [ ] Layout fluido sin `max-w` fijo; tabla de Movimientos llena el alto útil en desktop.
- [ ] Filtros de Movimientos cerrados por defecto; filtros de URL igual se aplican.
- [ ] Explicaciones largas en `InfoHint`, no como texto permanente.
- [ ] Sidebar acoplado accesible: abierto por defecto y persistido, toggle fija/colapsa, hover/rueda/foco en el borde, `Escape`, `inert` oculto.
- [ ] Funciona en 360px y desktop; foco visible, labels y contraste.
- [ ] `pnpm lint`, `pnpm typecheck` y tests relevantes en verde.
