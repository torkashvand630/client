/**
 * Shared domain types for the meeting room.
 * The whole app is client-side only: every entity lives in a Pinia store and is
 * mirrored into localStorage, no backend is involved.
 */

/* ------------------------------------------------------------------ roles */

export type Role = 'host' | 'presenter' | 'participant'

export const ROLE_ORDER: Record<Role, number> = {
  host: 0,
  presenter: 1,
  participant: 2
}

export const ROLE_META: Record<Role, { label: string; plural: string; icon: string; color: 'primary' | 'warning' | 'neutral' }> = {
  host: { label: 'Host', plural: 'Hosts', icon: 'i-solar-crown-linear', color: 'warning' },
  presenter: { label: 'Presenter', plural: 'Presenters', icon: 'i-solar-presentation-graph-linear', color: 'primary' },
  participant: { label: 'Participant', plural: 'Participants', icon: 'i-solar-user-linear', color: 'neutral' }
}

/* --------------------------------------------------------------- attendee */

export type AttendeeStatus =
  | 'none'
  | 'raise-hand'
  | 'agree'
  | 'disagree'
  | 'stepped-away'
  | 'speak-louder'
  | 'speak-softer'
  | 'speed-up'
  | 'slow-down'
  | 'laughter'
  | 'applause'

export interface StatusMeta {
  value: AttendeeStatus
  label: string
  icon: string
  /** shown next to the attendee name */
  emoji?: string
  /** transient statuses auto-clear after a few seconds (like Adobe Connect) */
  transient: boolean
}

export const STATUS_LIST: StatusMeta[] = [
  { value: 'raise-hand', label: 'Raise Hand', icon: 'i-solar-hand-stars-linear', emoji: '✋', transient: false },
  { value: 'agree', label: 'Agree', icon: 'i-solar-like-linear', emoji: '👍', transient: false },
  { value: 'disagree', label: 'Disagree', icon: 'i-solar-dislike-linear', emoji: '👎', transient: false },
  { value: 'stepped-away', label: 'Stepped Away', icon: 'i-solar-exit-linear', emoji: '🚪', transient: false },
  { value: 'speak-louder', label: 'Speak Louder', icon: 'i-solar-volume-loud-linear', emoji: '🔊', transient: true },
  { value: 'speak-softer', label: 'Speak Softer', icon: 'i-solar-volume-small-linear', emoji: '🔉', transient: true },
  { value: 'speed-up', label: 'Speed Up', icon: 'i-solar-rewind-forward-linear', emoji: '⏩', transient: true },
  { value: 'slow-down', label: 'Slow Down', icon: 'i-solar-rewind-back-linear', emoji: '⏪', transient: true },
  { value: 'laughter', label: 'Laughter', icon: 'i-solar-sticker-smile-circle-linear', emoji: '😂', transient: true },
  { value: 'applause', label: 'Applause', icon: 'i-solar-confetti-linear', emoji: '👏', transient: true }
]

export const STATUS_MAP: Record<string, StatusMeta> = Object.fromEntries(
  STATUS_LIST.map(s => [s.value, s])
)

export type Connection = 'good' | 'fair' | 'poor'

export interface Attendee {
  id: string
  name: string
  role: Role
  status: AttendeeStatus
  /** ms epoch when the current status was set (used to sort the raised-hand queue) */
  statusAt: number | null
  micOn: boolean
  cameraOn: boolean
  /** host can revoke the microphone of a participant */
  micBlocked: boolean
  speaking: boolean
  connection: Connection
  joinedAt: number
  isSelf: boolean
  /** simulated remote attendee — driven by the activity simulator */
  isBot: boolean
  color: string
  initials: string
}

/* ------------------------------------------------------------------- chat */

export interface Reaction {
  emoji: string
  /** attendee ids that reacted with this emoji */
  by: string[]
}

export type MessageKind = 'message' | 'system'

export interface ChatMessage {
  id: string
  channelId: string
  authorId: string
  authorName: string
  body: string
  kind: MessageKind
  createdAt: number
  editedAt: number | null
  deletedAt: number | null
  pinnedAt: number | null
  pinnedBy: string | null
  reactions: Reaction[]
  /** id of the message this one answers */
  replyToId: string | null
}

export interface ChatChannel {
  id: string
  /** everyone = public room chat, private = 1:1 conversation */
  kind: 'everyone' | 'private'
  label: string
  /** attendee id for private conversations */
  withAttendeeId: string | null
  createdAt: number
  closable: boolean
}

export const REACTION_PALETTE = ['👍', '❤️', '😂', '🎉', '👏', '🤔', '👀', '🔥'] as const

/* ----------------------------------------------------------------- layout */

/** Only the pods required by this build. */
export type PodType = 'attendee' | 'chat' | 'meeting'

export interface PodMeta {
  type: PodType
  title: string
  icon: string
  /** default size in % of the canvas */
  defaults: { w: number; h: number }
  min: { w: number; h: number }
  description: string
}

export const POD_CATALOG: Record<PodType, PodMeta> = {
  attendee: {
    type: 'attendee',
    title: 'Attendees',
    icon: 'i-solar-users-group-rounded-linear',
    defaults: { w: 26, h: 60 },
    min: { w: 16, h: 22 },
    description: 'Roster, roles, statuses and host controls.'
  },
  chat: {
    type: 'chat',
    title: 'Chat',
    icon: 'i-solar-chat-square-linear',
    defaults: { w: 34, h: 60 },
    min: { w: 20, h: 25 },
    description: 'Public and private chat with reactions, edits and pins.'
  },
  meeting: {
    type: 'meeting',
    title: 'Meeting',
    icon: 'i-solar-calendar-linear',
    defaults: { w: 40, h: 60 },
    min: { w: 22, h: 25 },
    description: 'Meeting details, agenda, room options and activity log.'
  }
}

/** Geometry is stored in percentages so layouts scale with the browser size. */
export interface PodInstance {
  id: string
  type: PodType
  /** custom pod title (falls back to the catalog title) */
  title?: string
  x: number
  y: number
  w: number
  h: number
  z: number
  collapsed: boolean
  /** order used by the stacked (small screen) renderer */
  order: number
}

export interface RoomLayout {
  id: string
  name: string
  icon: string
  builtIn: boolean
  pods: PodInstance[]
}

/* ---------------------------------------------------------------- meeting */

export type MeetingPhase = 'prejoin' | 'live' | 'ended'

export interface AgendaItem {
  id: string
  title: string
  minutes: number
  done: boolean
}

export type ActivityLevel = 'info' | 'success' | 'warning' | 'error'

export interface ActivityEntry {
  id: string
  at: number
  message: string
  level: ActivityLevel
  icon: string
}

export interface RoomOptions {
  /** participants may post in the public chat */
  chatEnabled: boolean
  /** participants may open private conversations */
  privateChatEnabled: boolean
  /** participants may change their status / raise hand */
  statusEnabled: boolean
  /** new attendees must be admitted by a host */
  lobbyEnabled: boolean
  /** participants may reorganise their own pods */
  allowLayoutEditing: boolean
  /** fake remote activity (messages, statuses, joins) */
  simulateActivity: boolean
}
