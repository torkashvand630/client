import type { PodMeta, PodStoreApi, PodType } from '@/room/types/pod.ts';


import type {PodInstance} from "@/room/types/pod.ts";
import { piIcon } from '@/ui/icons.ts';

const User = piIcon('user');
const CloudUpload = piIcon('cloud-upload');
const Users = piIcon('users');
const CodeBranch = piIcon('code-branch');
const Video = piIcon('video');
const FileWord = piIcon('file-word');
const Comments = piIcon('comments');
const PenToSquare = piIcon('pen-to-square');
const Question = piIcon('question');
const ShareAlt = piIcon('share-alt');
const PlayCircle = piIcon('play-circle');
const NoteSticky = piIcon('note-sticky');
const ChartBar = piIcon('chart-bar');
const Link = piIcon('link');
const asApi = (store: unknown): PodStoreApi => store as PodStoreApi;


/** Every available pod type, linked to its own dedicated store file. */
export const podRegistry: Record<PodType, PodMeta> = {
  whiteboard: {
    type: 'whiteboard',
    label: 'Whiteboard',
    icon: PenToSquare,
    accent: 'text-amber-400',
    ring: 'ring-amber-400/30',
    preferredZone: 'stage'

  },
  video: {
    type: 'video',
    label: 'Video',
    icon: Video,
    accent: 'text-rose-400',
    ring: 'ring-rose-400/30',
    preferredZone: 'stage'
  },
  files: {
    type: 'files',
    label: 'Files',
    icon: CloudUpload,
    accent: 'text-emerald-400',
    ring: 'ring-emerald-400/30',
    preferredZone: 'side'
  },
  links: {
    type: 'links',
    label: 'Web Links',
    icon: Link,
    accent: 'text-cyan-400',
    ring: 'ring-cyan-400/30',
    preferredZone: 'side'
  },
  notes: {
    type: 'notes',
    label: 'Notes',
    icon: NoteSticky,
    accent: 'text-yellow-400',
    ring: 'ring-yellow-400/30',
    preferredZone: 'side'
  },
  poll: {
    type: 'poll',
    label: 'Poll',
    icon: ChartBar,
    accent: 'text-violet-400',
    ring: 'ring-violet-400/30',
    preferredZone: 'side'
  },
  qa: {
    type: 'qa',
    label: 'Q & A',
    icon: Question,
    accent: 'text-orange-400',
    ring: 'ring-orange-400/30',
    preferredZone: 'stage'
  },
  chat: {
    type: 'chat',
    label: 'Chat',
    icon: Comments,
    accent: 'text-sky-400',
    ring: 'ring-sky-400/30',
    preferredZone: 'side'
  },
  attendees: {
    type: 'attendees',
    label: 'Attendees',
    icon: Users,
    accent: 'text-primary-400',
    ring: 'ring-primary-400/30',
    preferredZone: 'side'
  },
  empty: {
    type: 'empty',
    label: 'empty',
    icon: Comments,
    accent: 'text-sky-400',
    ring: 'ring-sky-400/30',
    preferredZone: 'side'
  },
  officeLibre: {
    type: 'officeLibre',
    label: 'officeLibre',
    icon: FileWord,
    accent: 'text-sky-400',
    ring: 'ring-sky-400/30',
    preferredZone: 'side'
  },
  diagram: {
    type: 'diagram',
    label: 'diagram',
    icon: ShareAlt,
    accent: 'text-sky-400',
    ring: 'ring-sky-400/30',
    preferredZone: 'side'
  },
  officeOnly: {
    type: 'officeOnly',
    label: 'officeOnly',
    icon: FileWord,
    accent: 'text-sky-400',
    ring: 'ring-sky-400/30',
    preferredZone: 'side'
  },
  screen: {
    type: 'screen',
    label: 'screen',
    icon: Comments,
    accent: 'text-sky-400',
    ring: 'ring-sky-400/30',
    preferredZone: 'side'
  },
  player: {
    type: 'player',
    label: 'player',
    icon: PlayCircle,
    accent: 'text-sky-400',
    ring: 'ring-sky-400/30',
    preferredZone: 'side'
  },

};
export const AllPodRegistry = new Map<string, PodInstance>();
Object.values(podRegistry).forEach((p: PodMeta) => {

  const h ={
    id: p.type,
    title: p.label,
    size:30,
    type: p.type,
    icon: p.icon,

  } as PodInstance
  AllPodRegistry.set(h.id , h)

})
export const podTypes = Object.keys(podRegistry) as PodType[];

export function getPod(podType: PodType) : PodInstance {
  let  p = AllPodRegistry.get(podType)
  if(!p){
     p ={
      id: 'empty',
      title: 'empty',
      size:30,
      type: 'empty',
      icon: '',

    } as PodInstance
  }
  return p


}

export const getPodMeta = (type: PodType): PodMeta => podRegistry[type];
