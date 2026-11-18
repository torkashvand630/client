/**
 * Central icon registry — Solar (`@iconify-json/solar`).
 *
 * The app previously rendered icons through `@hugeicons/vue` + raw HugeIcons
 * data, which meant every icon had to be imported as a JS symbol and wrapped in
 * a functional component before Nuxt UI could use it. Nuxt UI's `UIcon` (and
 * every component with an `icon` prop) natively accepts an Iconify *name*
 * string, so with a real Iconify collection installed the whole wrapper layer
 * disappears: an icon is just a string like `i-solar-user-linear`.
 *
 * `@nuxt/ui/vite` statically scans the source for `i-solar-*` names and inlines
 * only the used glyphs into the client bundle, so nothing is fetched at runtime
 * and the set stays tree-shaken.
 *
 * Solar ships several stylistic variants per glyph (`-linear`, `-outline`,
 * `-bold`, `-bold-duotone`, `-broken`, `-line-duotone`). `-linear` is the
 * stroked outline style, which matches the look the app had before.
 */

/** Iconify collection prefix, and the Solar style variant used app-wide. */
export const ICON_PREFIX = 'i-solar'
export const ICON_STYLE = 'linear'

/** Build a full Iconify name from a Solar glyph base name. */
export function solar(name: string, style: string = ICON_STYLE): string {
  return `${ICON_PREFIX}-${name}-${style}`
}

/**
 * Named icons used throughout the app.
 *
 * Keys are intent-based (what the icon *means* here) rather than Solar's own
 * naming, so a future icon-set swap only needs to touch this object. Values are
 * written out in full — literal `i-solar-*` strings are what the Nuxt UI icon
 * scanner looks for, so they must not be built dynamically.
 */
export const icons = {
  // ── Navigation / chevrons ────────────────────────────────────────────────
  arrowUp: 'i-solar-alt-arrow-up-linear',
  arrowDown: 'i-solar-alt-arrow-down-linear',
  arrowLeft: 'i-solar-alt-arrow-left-linear',
  arrowRight: 'i-solar-alt-arrow-right-linear',
  arrowUpLine: 'i-solar-arrow-up-linear',
  arrowDownLine: 'i-solar-arrow-down-linear',
  sortAsc: 'i-solar-sort-from-bottom-to-top-linear',
  sortDesc: 'i-solar-sort-from-top-to-bottom-linear',
  sortNone: 'i-solar-sort-vertical-linear',
  chevronsUpDown: 'i-solar-sort-vertical-linear',
  back: 'i-solar-arrow-left-linear',
  reply: 'i-solar-arrow-to-down-left-linear',

  // ── Actions ──────────────────────────────────────────────────────────────
  add: 'i-solar-add-circle-linear',
  plus: 'i-solar-add-square-linear',
  plusSquare: 'i-solar-add-square-linear',
  minus: 'i-solar-minus-circle-linear',
  close: 'i-solar-close-circle-linear',
  check: 'i-solar-check-read-linear',
  checkDouble: 'i-solar-check-read-linear',
  copy: 'i-solar-copy-linear',
  clipboardCopy: 'i-solar-clipboard-linear',
  clipboardCheck: 'i-solar-clipboard-check-linear',
  trash: 'i-solar-trash-bin-trash-linear',
  refresh: 'i-solar-refresh-linear',
  undo: 'i-solar-undo-left-round-linear',
  redo: 'i-solar-undo-right-round-linear',
  search: 'i-solar-magnifer-linear',
  filter: 'i-solar-filter-linear',
  send: 'i-solar-plain-2-linear',
  download: 'i-solar-download-minimalistic-linear',
  upload: 'i-solar-upload-minimalistic-linear',
  cloudUpload: 'i-solar-cloud-upload-linear',
  share: 'i-solar-share-linear',
  link: 'i-solar-link-linear',
  externalLink: 'i-solar-arrow-right-up-linear',
  qrCode: 'i-solar-qr-code-linear',
  ban: 'i-solar-forbidden-circle-linear',
  spinner: 'i-solar-refresh-linear',

  // ── Editing ──────────────────────────────────────────────────────────────
  pencil: 'i-solar-pen-linear',
  pencilEdit: 'i-solar-pen-new-square-linear',
  eraser: 'i-solar-eraser-linear',
  text: 'i-solar-text-linear',
  palette: 'i-solar-palette-linear',
  colors: 'i-solar-palette-round-linear',
  brush: 'i-solar-pen-2-linear',
  cursor: 'i-solar-cursor-linear',
  hand: 'i-solar-hand-stars-linear',
  line: 'i-solar-slash-square-linear',
  square: 'i-solar-stop-linear',
  circle: 'i-solar-record-circle-linear',
  circleDot: 'i-solar-record-linear',

  // ── Layers / layout ──────────────────────────────────────────────────────
  layers: 'i-solar-layers-linear',
  layout: 'i-solar-widget-linear',
  layoutGrid: 'i-solar-widget-4-linear',
  layoutColumns: 'i-solar-sidebar-minimalistic-linear',
  layoutRows: 'i-solar-widget-2-linear',
  panelRight: 'i-solar-sidebar-minimalistic-linear',
  bringToFront: 'i-solar-layers-minimalistic-linear',
  bringForward: 'i-solar-layers-linear',
  sendBackward: 'i-solar-layers-linear',
  sendToBack: 'i-solar-layers-minimalistic-linear',
  fullScreen: 'i-solar-full-screen-linear',
  minimize: 'i-solar-quit-full-screen-linear',
  fitScreen: 'i-solar-scale-linear',
  zoomIn: 'i-solar-magnifer-zoom-in-linear',
  zoomOut: 'i-solar-magnifer-zoom-out-linear',
  menu: 'i-solar-hamburger-menu-linear',
  moreHorizontal: 'i-solar-menu-dots-linear',
  moreVertical: 'i-solar-menu-dots-linear',
  moreHorizontalCircle: 'i-solar-menu-dots-circle-linear',
  slidersHorizontal: 'i-solar-tuning-2-linear',
  listView: 'i-solar-list-linear',
  listSetting: 'i-solar-list-check-linear',

  // ── Media / conferencing ─────────────────────────────────────────────────
  mic: 'i-solar-microphone-3-linear',
  micOff: 'i-solar-muted-linear',
  video: 'i-solar-videocamera-linear',
  videoOff: 'i-solar-video-frame-cut-linear',
  volumeHigh: 'i-solar-volume-loud-linear',
  volumeLow: 'i-solar-volume-small-linear',
  volumeOff: 'i-solar-volume-cross-linear',
  play: 'i-solar-play-linear',
  playCircle: 'i-solar-play-circle-linear',
  playSquare: 'i-solar-video-frame-play-horizontal-linear',
  stopCircle: 'i-solar-stop-circle-linear',
  record: 'i-solar-record-circle-linear',
  forward: 'i-solar-rewind-forward-linear',
  backward: 'i-solar-rewind-back-linear',
  screenShare: 'i-solar-monitor-smartphone-linear',
  desktop: 'i-solar-monitor-linear',
  computerUser: 'i-solar-monitor-smartphone-linear',
  phone: 'i-solar-smartphone-linear',
  whiteboard: 'i-solar-notebook-linear',
  presentation: 'i-solar-presentation-graph-linear',
  board: 'i-solar-clipboard-linear',
  diagram: 'i-solar-branching-paths-up-linear',
  scale3d: 'i-solar-scale-linear',
  radioTower: 'i-solar-wi-fi-router-linear',

  // ── Signal / connectivity ────────────────────────────────────────────────
  signalFull: 'i-solar-wi-fi-router-linear',
  signalMedium: 'i-solar-wi-fi-router-minimalistic-linear',
  signalLow: 'i-solar-wi-fi-router-round-linear',
  wifi: 'i-solar-wi-fi-router-linear',

  // ── Users ────────────────────────────────────────────────────────────────
  user: 'i-solar-user-linear',
  users: 'i-solar-users-group-rounded-linear',
  userAdd: 'i-solar-user-plus-linear',
  userMinus: 'i-solar-user-minus-linear',
  userRemove: 'i-solar-user-cross-linear',
  userSettings: 'i-solar-user-id-linear',
  accountSetting: 'i-solar-user-id-linear',
  crown: 'i-solar-crown-linear',
  shieldCheck: 'i-solar-shield-check-linear',
  shieldUser: 'i-solar-shield-user-linear',

  // ── Messaging ────────────────────────────────────────────────────────────
  comment: 'i-solar-chat-round-linear',
  comments: 'i-solar-chat-round-dots-linear',
  message: 'i-solar-chat-square-linear',
  messageMultiple: 'i-solar-chat-round-dots-linear',
  messageNotification: 'i-solar-chat-round-unread-linear',
  messageCancel: 'i-solar-chat-square-code-linear',
  messageQuestion: 'i-solar-chat-square-arrow-linear',
  mailReply: 'i-solar-arrow-to-down-left-linear',
  inbox: 'i-solar-inbox-linear',
  bellRing: 'i-solar-bell-bing-linear',

  // ── Files ────────────────────────────────────────────────────────────────
  file: 'i-solar-file-linear',
  files: 'i-solar-folder-with-files-linear',
  fileCheck: 'i-solar-file-check-linear',
  fileEdit: 'i-solar-file-text-linear',
  fileText: 'i-solar-document-text-linear',
  fileExport: 'i-solar-file-download-linear',
  image: 'i-solar-gallery-linear',
  stickyNote: 'i-solar-notes-linear',
  book: 'i-solar-book-linear',
  bookmark: 'i-solar-bookmark-linear',
  pin: 'i-solar-pin-linear',
  pinOff: 'i-solar-pin-circle-linear',

  // ── Security ─────────────────────────────────────────────────────────────
  lock: 'i-solar-lock-linear',
  lockKey: 'i-solar-lock-keyhole-linear',
  unlock: 'i-solar-lock-unlocked-linear',
  eye: 'i-solar-eye-linear',
  eyeOff: 'i-solar-eye-closed-linear',

  // ── System / settings ────────────────────────────────────────────────────
  settings: 'i-solar-settings-linear',
  settingsAlt: 'i-solar-settings-minimalistic-linear',
  info: 'i-solar-info-circle-linear',
  question: 'i-solar-question-circle-linear',
  helpSquare: 'i-solar-question-square-linear',
  quiz: 'i-solar-notebook-minimalistic-linear',
  clock: 'i-solar-clock-circle-linear',
  calendarClock: 'i-solar-calendar-linear',
  chart: 'i-solar-chart-linear',
  creditCard: 'i-solar-card-linear',
  global: 'i-solar-global-linear',
  translate: 'i-solar-chat-square-like-linear',
  powerOff: 'i-solar-power-linear',
  logIn: 'i-solar-login-3-linear',
  logOut: 'i-solar-logout-3-linear',
  logout: 'i-solar-logout-2-linear',
  door: 'i-solar-exit-linear',
  sun: 'i-solar-sun-linear',
  sunAlt: 'i-solar-sun-2-linear',
  moon: 'i-solar-moon-linear',
  codeBranch: 'i-solar-branching-paths-up-linear',
  github: 'i-solar-code-square-linear',
  twitter: 'i-solar-hashtag-square-linear',
  youtube: 'i-solar-video-frame-play-horizontal-linear',
  dashboardSquare: 'i-solar-widget-4-linear',

  // ── Reactions ────────────────────────────────────────────────────────────
  smile: 'i-solar-smile-circle-linear',
  smilePlus: 'i-solar-sticker-smile-circle-2-linear',
  laugh: 'i-solar-sticker-smile-circle-linear',
  sad: 'i-solar-sad-circle-linear',
  surprise: 'i-solar-confounded-circle-linear',
  heart: 'i-solar-heart-linear',
  favourite: 'i-solar-heart-linear',
  thumbsUp: 'i-solar-like-linear',
  thumbsDown: 'i-solar-dislike-linear',
  touch: 'i-solar-hand-shake-linear',
  tulip: 'i-solar-leaf-linear',
  target: 'i-solar-target-linear',
  coffee: 'i-solar-cup-hot-linear',
  party: 'i-solar-confetti-linear',
} as const

export type IconKey = keyof typeof icons

/** Resolve a registry key to its Iconify name. */
export function icon(key: IconKey): string {
  return icons[key]
}

/**
 * Legacy PrimeIcons class name → Solar Iconify name.
 *
 * A large part of the app still describes icons with PrimeIcons-era strings
 * (`'pi pi-user'`, `'pi-user'`), mostly inside menu-item arrays. Mapping them
 * here means those call sites keep working while rendering Solar glyphs.
 */
const piMap: Record<string, string> = {
  'angle-down': icons.arrowDown,
  'angle-left': icons.arrowLeft,
  'angle-right': icons.arrowRight,
  'angle-up': icons.arrowUp,
  'arrow-up': icons.arrowUpLine,
  ban: icons.ban,
  bars: icons.menu,
  blank: icons.circle,
  bookmark: icons.bookmark,
  'chart-bar': icons.chart,
  check: icons.check,
  'chevron-down': icons.arrowDown,
  'chevron-left': icons.arrowLeft,
  'chevron-right': icons.arrowRight,
  'chevron-up': icons.arrowUp,
  'circle-fill': icons.circle,
  clone: icons.copy,
  close: icons.close,
  'cloud-upload': icons.cloudUpload,
  cog: icons.settings,
  comment: icons.comment,
  comments: icons.comments,
  'code-branch': icons.codeBranch,
  copy: icons.copy,
  'credit-card': icons.creditCard,
  desktop: icons.desktop,
  download: icons.download,
  'ellipsis-h': icons.moreHorizontal,
  'ellipsis-v': icons.moreVertical,
  'external-link': icons.externalLink,
  eye: icons.eye,
  'eye-slash': icons.eyeOff,
  'face-smile': icons.smile,
  'file-check': icons.fileCheck,
  'file-edit': icons.fileEdit,
  'file-word': icons.fileText,
  github: icons.github,
  globe: icons.global,
  heart: icons.heart,
  inbox: icons.inbox,
  language: icons.translate,
  link: icons.link,
  list: icons.listView,
  lock: icons.lock,
  'lock-open': icons.unlock,
  microphone: icons.mic,
  microsoft: icons.dashboardSquare,
  minus: icons.minus,
  'note-sticky': icons.stickyNote,
  palette: icons.colors,
  'pen-to-square': icons.pencilEdit,
  pencil: icons.pencil,
  phone: icons.phone,
  'play-circle': icons.playCircle,
  plus: icons.plus,
  'power-off': icons.powerOff,
  qrcode: icons.qrCode,
  question: icons.question,
  refresh: icons.refresh,
  reply: icons.mailReply,
  search: icons.search,
  send: icons.send,
  'share-alt': icons.share,
  'sign-out': icons.logout,
  'sliders-h': icons.slidersHorizontal,
  spinner: icons.spinner,
  'spinner-dotted': icons.spinner,
  'th-large': icons.layoutGrid,
  thumbtack: icons.pin,
  times: icons.close,
  trash: icons.trash,
  twitter: icons.twitter,
  unlock: icons.unlock,
  upload: icons.upload,
  user: icons.user,
  'user-plus': icons.userAdd,
  users: icons.users,
  video: icons.video,
  'volume-off': icons.volumeOff,
  'volume-up': icons.volumeHigh,
  wifi: icons.wifi,
  youtube: icons.youtube,
}

/**
 * Resolve a legacy PrimeIcons name (`'pi pi-user'`, `'pi-user'` or `'user'`)
 * to a Solar Iconify name.
 *
 * The trailing `size` argument is accepted (and ignored) for source
 * compatibility: sizing is a CSS concern now that icons are rendered by
 * `UIcon`, so callers style them with classes instead.
 */
export function piIcon(name?: string, _size?: number): string | undefined {
  if (!name) return undefined
  const key = name.replace(/(^|\s)pi(\s|-)/g, ' ').trim().replace(/^pi-/, '')
  return piMap[key]
}

/** Alias kept so existing imports of `piIconData` keep resolving. */
export const piIconData = piIcon

/**
 * Legacy Lucide name (`'i-lucide-mic-off'`) → Solar Iconify name.
 *
 * Nothing in the app renders Lucide any more, but a handful of shared option
 * objects were authored with Lucide names; this keeps them resolvable.
 */
const lucideMap: Record<string, string> = {
  'arrow-down': icons.arrowDown,
  'arrow-down-a-z': icons.sortDesc,
  'bell-ring': icons.bellRing,
  'book-open': icons.book,
  'calendar-clock': icons.calendarClock,
  check: icons.check,
  'chevron-down': icons.arrowDown,
  'chevron-up': icons.arrowUp,
  'chevrons-up-down': icons.chevronsUpDown,
  circle: icons.circle,
  'circle-dot': icons.circleDot,
  'circle-stop': icons.stopCircle,
  'clipboard-check': icons.clipboardCheck,
  'clipboard-copy': icons.clipboardCopy,
  clock: icons.clock,
  'columns-2': icons.layoutColumns,
  copy: icons.copy,
  'credit-card': icons.creditCard,
  crown: icons.crown,
  'door-open': icons.door,
  ellipsis: icons.moreHorizontal,
  'ellipsis-vertical': icons.moreVertical,
  eraser: icons.eraser,
  'fast-forward': icons.forward,
  filter: icons.filter,
  hand: icons.hand,
  info: icons.info,
  laugh: icons.laugh,
  layers: icons.layers,
  'layout-template': icons.layout,
  'list-plus': icons.listSetting,
  lock: icons.lock,
  'log-in': icons.logIn,
  'log-out': icons.logOut,
  menu: icons.menu,
  'message-square': icons.message,
  'message-square-dashed': icons.messageQuestion,
  'message-square-dot': icons.messageNotification,
  'message-square-off': icons.messageCancel,
  mic: icons.mic,
  'mic-off': icons.micOff,
  'minimize-2': icons.minimize,
  moon: icons.moon,
  palette: icons.palette,
  'panel-right': icons.panelRight,
  'panel-right-open': icons.panelRight,
  'party-popper': icons.party,
  pencil: icons.pencilEdit,
  pin: icons.pin,
  'pin-off': icons.pinOff,
  play: icons.play,
  plus: icons.plus,
  presentation: icons.presentation,
  'radio-tower': icons.radioTower,
  reply: icons.reply,
  rewind: icons.backward,
  'rotate-ccw': icons.refresh,
  'rows-2': icons.layoutRows,
  search: icons.search,
  send: icons.send,
  settings: icons.settings,
  'settings-2': icons.settingsAlt,
  'shield-check': icons.shieldCheck,
  signal: icons.signalFull,
  'signal-low': icons.signalLow,
  'signal-medium': icons.signalMedium,
  'sliders-horizontal': icons.slidersHorizontal,
  smile: icons.smile,
  'smile-plus': icons.smilePlus,
  square: icons.square,
  'square-plus': icons.plusSquare,
  sun: icons.sun,
  'sun-moon': icons.sunAlt,
  'thumbs-down': icons.thumbsDown,
  'thumbs-up': icons.thumbsUp,
  'trash-2': icons.trash,
  unlock: icons.unlock,
  user: icons.user,
  'user-minus': icons.userMinus,
  'user-plus': icons.userAdd,
  'user-x': icons.userRemove,
  users: icons.users,
  video: icons.video,
  'video-off': icons.videoOff,
  'volume-1': icons.volumeLow,
  'volume-2': icons.volumeHigh,
  x: icons.close,
}

/** Every legacy Lucide name this registry knows how to render. */
export function lucideIconNames(): string[] {
  return Object.keys(lucideMap)
}

/** Resolve an `'i-lucide-x'` / `'lucide-x'` / `'x'` name to a Solar name. */
export function lucideIcon(name?: string, _size?: number): string | undefined {
  if (!name) return undefined
  return lucideMap[name.replace(/^i-/, '').replace(/^lucide-/, '')]
}

/** Alias kept so existing imports of `lucideIconData` keep resolving. */
export const lucideIconData = lucideIcon

/**
 * Resolve any icon reference used anywhere in the app to an Iconify name:
 * an already-valid `i-solar-*` / `i-*` name, a legacy Lucide name, or a legacy
 * PrimeIcons name. Returns `undefined` when nothing matches so callers can
 * fall back.
 */
export function anyIcon(icon?: unknown, _size?: number): string | undefined {
  if (!icon || typeof icon !== 'string') return undefined
  // Already a fully-qualified Iconify name from an installed collection.
  if (icon.startsWith(`${ICON_PREFIX}-`)) return icon
  return lucideIcon(icon) ?? piIcon(icon)
}

/**
 * Reaction id (1-10) → Solar Iconify name.
 *
 * Chat reactions and the raise-hand palette are driven by the same numeric ids
 * coming from the protocol, and previously repeated the same `v-if` ladder in
 * four components. Keeping the list here lets those components iterate instead.
 */
export const reactionIcons: Record<number, string> = {
  1: 'lucide:heart',
  2: 'lucide:hand',
  3: 'lucide:skull',
  4: 'lucide:thumbs-up',
  5: 'lucide:thumbs-down',
  6: icons.target,
  7: 'lucide:face-grinning',
  8: 'lucide:face-slightly-frowning',
  9: 'lucide:circle-question-mark',
  10: 'lucide:coffee',
  11: 'emojione-v1:squinting-face-with-tongue',
  12:'emojione-v1:grinning-face',
  13:'emojione-v1:beaming-face-with-smiling-eyes',
  14:'emojione-v1:growing-heart',
  15:'emojione-v1:reverse-victory-hand',
  16:'emojione-v1:question-mark',

}

/** Ordered reaction ids, for rendering the reaction pickers. */
export const reactionIds: number[] = Object.keys(reactionIcons)
  .map(Number)
  .sort((a, b) => a - b)

/** Resolve a reaction id to its Iconify name. */
export function reactionIcon(reaction?: number): string | undefined {
  return reaction ? reactionIcons[reaction] : undefined
}
