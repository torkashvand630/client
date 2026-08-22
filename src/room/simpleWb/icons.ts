/**
 * Whiteboard icon names (Solar, via `@iconify-json/solar`).
 *
 * These used to be raw HugeIcons data objects imported one entry point at a
 * time to keep the bundle small. With an Iconify collection an icon is just a
 * name string, and `@nuxt/ui/vite` inlines only the glyphs it finds referenced
 * in the source — so tree-shaking is handled by the scanner instead.
 *
 * The names must stay written out as literals: the scanner matches `i-solar-*`
 * text statically and cannot follow values built at runtime.
 */

/** An Iconify icon name, as accepted by `UIcon` / Nuxt UI `icon` props. */
export type IconName = string

// ── Tools ──────────────────────────────────────────────────────────────────
export const CursorIcon = 'i-solar-cursor-linear'
export const HandIcon = 'i-solar-hand-shake-linear'
export const PencilIcon = 'i-solar-pen-linear'
export const BrushIcon = 'i-solar-pen-2-linear'
export const LineIcon = 'i-solar-slash-square-linear'
export const RectangleIcon = 'i-solar-stop-linear'
export const EllipseIcon = 'i-solar-record-circle-linear'
export const TextIcon = 'i-solar-text-linear'
export const EraserIcon = 'i-solar-eraser-linear'

// ── History / object actions ───────────────────────────────────────────────
export const UndoIcon = 'i-solar-undo-left-round-linear'
export const RedoIcon = 'i-solar-undo-right-round-linear'
export const DeleteIcon = 'i-solar-trash-bin-trash-linear'
export const DuplicateIcon = 'i-solar-copy-linear'

// ── Viewport ───────────────────────────────────────────────────────────────
export const ZoomInIcon = 'i-solar-magnifer-zoom-in-linear'
export const ZoomOutIcon = 'i-solar-magnifer-zoom-out-linear'
export const FitScreenIcon = 'i-solar-scale-linear'

// ── Theme ──────────────────────────────────────────────────────────────────
export const SunIcon = 'i-solar-sun-linear'
export const MoonIcon = 'i-solar-moon-linear'

// ── Import / export ────────────────────────────────────────────────────────
export const ExportImageIcon = 'i-solar-gallery-linear'
export const ExportJsonIcon = 'i-solar-file-download-linear'
export const ImportIcon = 'i-solar-upload-minimalistic-linear'

// ── Z-order ────────────────────────────────────────────────────────────────
export const BringToFrontIcon = 'i-solar-layers-minimalistic-linear'
export const BringForwardIcon = 'i-solar-layers-linear'
export const SendBackwardIcon = 'i-solar-layers-linear'
export const SendToBackIcon = 'i-solar-layers-minimalistic-linear'

// ── Panels ─────────────────────────────────────────────────────────────────
export const PaletteIcon = 'i-solar-palette-linear'
export const StyleIcon = 'i-solar-tuning-2-linear'
export const PeersIcon = 'i-solar-users-group-rounded-linear'
export const LayersIcon = 'i-solar-layers-linear'
export const MenuIcon = 'i-solar-hamburger-menu-linear'
export const CloseIcon = 'i-solar-close-circle-linear'
