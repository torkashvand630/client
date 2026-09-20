/**
 * Shared domain types for the MeetPods application.
 */

// ---------- Room / Users ----------
export type Role = 'host' | 'presenter' | 'participant'

export type AttendeeStatus = 'active' | 'away' | 'stepped-out'

export type HandState = 'none' | 'raised' | 'agree' | 'disagree' | 'laugh' | 'applause' | 'speak-louder' | 'speak-softer' | 'speed-up' | 'slow-down'

export interface Attendee {
  id: string
  name: string
  role: Role
  status: AttendeeStatus
  hand: HandState
  micOn: boolean
  camOn: boolean
  avatarColor: string
  joinedAt: number
  /** Has a live WebSocket connection (sample bots are always "online") */
  online: boolean
  isSelf?: boolean
}

// ---------- Pods ----------
export type PodType =
  | 'attendees'
  | 'links'
  | 'notes'
  | 'poll'
  | 'qa'
  | 'chat'
  | 'video'
  | 'whiteboard'
  | 'files'
  | 'share'

export interface PodMeta {
  type: PodType
  label: string
  icon: string
  description: string
  implemented: boolean
}

// ---------- Layout ----------
export type LayoutId = 'sharing' | 'discussion' | 'collaboration'

export interface LayoutPreset {
  id: LayoutId
  label: string
  icon: string
  /** Pod types laid out in desktop grid order */
  pods: PodType[]
  /** CSS grid-template-areas for desktop */
  areas: string
  columns: string
  rows: string
}

// ---------- Links pod ----------
export interface WebLink {
  id: string
  title: string
  url: string
  description?: string
  addedBy: string
  addedAt: number
  clicks: number
}

// ---------- Notes pod ----------
export interface Note {
  id: string
  title: string
  content: string
  updatedAt: number
  updatedBy: string
  pinned: boolean
}

// ---------- Poll pod ----------
export type PollType = 'single' | 'multiple' | 'short-answer'
export type PollStatus = 'draft' | 'open' | 'closed'

export interface PollOption {
  id: string
  text: string
}

export interface PollVote {
  attendeeId: string
  optionIds: string[]
  answer?: string
  votedAt: number
}

export interface Poll {
  id: string
  question: string
  type: PollType
  status: PollStatus
  options: PollOption[]
  votes: PollVote[]
  broadcastResults: boolean
  anonymous: boolean
  createdAt: number
  createdBy: string
}

// ---------- Q&A pod ----------
export type QuestionStatus = 'open' | 'answered' | 'dismissed'

export interface QaAnswer {
  id: string
  text: string
  answeredBy: string
  answeredAt: number
  privateToAsker: boolean
}

export interface Question {
  id: string
  text: string
  askedBy: string
  askedById: string
  askedAt: number
  status: QuestionStatus
  upvotes: string[]
  assignedTo?: string
  answers: QaAnswer[]
}
