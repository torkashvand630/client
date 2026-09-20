/**
 * Convert between generated protobuf messages (src/gen) and the app's
 * plain TypeScript domain types (src/types). Keeping the UI on string
 * unions means components don't need to know about proto enums.
 */
import {
  AttendeeStatus as PbAttendeeStatus,
  HandState as PbHandState,
  PollStatus as PbPollStatus,
  PollType as PbPollType,
  QuestionStatus as PbQuestionStatus,
  Role as PbRole,
  type Attendee as PbAttendee,
  type Note as PbNote,
  type Poll as PbPoll,
  type Question as PbQuestion,
  type Room as PbRoom,
  type WebLink as PbWebLink
} from '../gen/meetpods/v1/models_pb'
import type {
  Attendee,
  AttendeeStatus,
  HandState,
  Note,
  Poll,
  PollStatus,
  PollType,
  Question,
  QuestionStatus,
  Role,
  WebLink
} from '../types'

// ---------- enums ----------

const roleMap: Record<PbRole, Role> = {
  [PbRole.UNSPECIFIED]: 'participant',
  [PbRole.HOST]: 'host',
  [PbRole.PRESENTER]: 'presenter',
  [PbRole.PARTICIPANT]: 'participant'
}
export const roleToPb: Record<Role, PbRole> = { host: PbRole.HOST, presenter: PbRole.PRESENTER, participant: PbRole.PARTICIPANT }

const statusMap: Record<PbAttendeeStatus, AttendeeStatus> = {
  [PbAttendeeStatus.UNSPECIFIED]: 'active',
  [PbAttendeeStatus.ACTIVE]: 'active',
  [PbAttendeeStatus.AWAY]: 'away',
  [PbAttendeeStatus.STEPPED_OUT]: 'stepped-out'
}
export const statusToPb: Record<AttendeeStatus, PbAttendeeStatus> = {
  active: PbAttendeeStatus.ACTIVE,
  away: PbAttendeeStatus.AWAY,
  'stepped-out': PbAttendeeStatus.STEPPED_OUT
}

const handMap: Record<PbHandState, HandState> = {
  [PbHandState.UNSPECIFIED]: 'none',
  [PbHandState.NONE]: 'none',
  [PbHandState.RAISED]: 'raised',
  [PbHandState.AGREE]: 'agree',
  [PbHandState.DISAGREE]: 'disagree',
  [PbHandState.LAUGH]: 'laugh',
  [PbHandState.APPLAUSE]: 'applause',
  [PbHandState.SPEAK_LOUDER]: 'speak-louder',
  [PbHandState.SPEAK_SOFTER]: 'speak-softer',
  [PbHandState.SPEED_UP]: 'speed-up',
  [PbHandState.SLOW_DOWN]: 'slow-down'
}
export const handToPb: Record<HandState, PbHandState> = {
  none: PbHandState.NONE,
  raised: PbHandState.RAISED,
  agree: PbHandState.AGREE,
  disagree: PbHandState.DISAGREE,
  laugh: PbHandState.LAUGH,
  applause: PbHandState.APPLAUSE,
  'speak-louder': PbHandState.SPEAK_LOUDER,
  'speak-softer': PbHandState.SPEAK_SOFTER,
  'speed-up': PbHandState.SPEED_UP,
  'slow-down': PbHandState.SLOW_DOWN
}

const pollTypeMap: Record<PbPollType, PollType> = {
  [PbPollType.UNSPECIFIED]: 'single',
  [PbPollType.SINGLE]: 'single',
  [PbPollType.MULTIPLE]: 'multiple',
  [PbPollType.SHORT_ANSWER]: 'short-answer'
}
export const pollTypeToPb: Record<PollType, PbPollType> = {
  single: PbPollType.SINGLE,
  multiple: PbPollType.MULTIPLE,
  'short-answer': PbPollType.SHORT_ANSWER
}

const pollStatusMap: Record<PbPollStatus, PollStatus> = {
  [PbPollStatus.UNSPECIFIED]: 'draft',
  [PbPollStatus.DRAFT]: 'draft',
  [PbPollStatus.OPEN]: 'open',
  [PbPollStatus.CLOSED]: 'closed'
}

const qStatusMap: Record<PbQuestionStatus, QuestionStatus> = {
  [PbQuestionStatus.UNSPECIFIED]: 'open',
  [PbQuestionStatus.OPEN]: 'open',
  [PbQuestionStatus.ANSWERED]: 'answered',
  [PbQuestionStatus.DISMISSED]: 'dismissed'
}
export const qStatusToPb: Record<QuestionStatus, PbQuestionStatus> = {
  open: PbQuestionStatus.OPEN,
  answered: PbQuestionStatus.ANSWERED,
  dismissed: PbQuestionStatus.DISMISSED
}

// ---------- messages ----------

const n = (v: bigint | number) => Number(v)

export function attendeeFromPb(a: PbAttendee, selfId: string): Attendee {
  return {
    id: a.id,
    name: a.name,
    role: roleMap[a.role] ?? 'participant',
    status: statusMap[a.status] ?? 'active',
    hand: handMap[a.hand] ?? 'none',
    micOn: a.micOn,
    camOn: a.camOn,
    avatarColor: a.avatarColor || '#64748b',
    joinedAt: n(a.joinedAt),
    online: a.online,
    isSelf: a.id === selfId
  }
}

export function linkFromPb(l: PbWebLink): WebLink {
  return {
    id: l.id,
    title: l.title,
    url: l.url,
    description: l.description || undefined,
    addedBy: l.addedBy,
    addedAt: n(l.addedAt),
    clicks: l.clicks
  }
}

export function noteFromPb(x: PbNote): Note {
  return { id: x.id, title: x.title, content: x.content, updatedAt: n(x.updatedAt), updatedBy: x.updatedBy, pinned: x.pinned }
}

export function pollFromPb(p: PbPoll): Poll {
  return {
    id: p.id,
    question: p.question,
    type: pollTypeMap[p.type] ?? 'single',
    status: pollStatusMap[p.status] ?? 'draft',
    options: p.options.map((o) => ({ id: o.id, text: o.text })),
    votes: p.votes.map((v) => ({
      attendeeId: v.attendeeId,
      optionIds: [...v.optionIds],
      answer: v.answer || undefined,
      votedAt: n(v.votedAt)
    })),
    broadcastResults: p.broadcastResults,
    anonymous: p.anonymous,
    createdAt: n(p.createdAt),
    createdBy: p.createdBy
  }
}

export function questionFromPb(q: PbQuestion): Question {
  return {
    id: q.id,
    text: q.text,
    askedBy: q.askedBy,
    askedById: q.askedById,
    askedAt: n(q.askedAt),
    status: qStatusMap[q.status] ?? 'open',
    upvotes: [...q.upvotes],
    assignedTo: q.assignedTo || undefined,
    answers: q.answers.map((a) => ({
      id: a.id,
      text: a.text,
      answeredBy: a.answeredBy,
      answeredAt: n(a.answeredAt),
      privateToAsker: a.privateToAsker
    }))
  }
}

export interface RoomInfo {
  id: string
  name: string
  code: string
  startedAt: number
  isRecording: boolean
  broadcastedLinkId: string
}

export function roomFromPb(r: PbRoom): RoomInfo {
  return {
    id: r.id,
    name: r.name,
    code: r.code,
    startedAt: n(r.startedAt),
    isRecording: r.isRecording,
    broadcastedLinkId: r.broadcastedLinkId
  }
}
