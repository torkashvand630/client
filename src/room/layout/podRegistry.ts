import type {PodMeta, PodStoreApi, PodType} from '@/room/types/pod.ts';


import type {PodInstance} from "@/room/types/pod.ts";
import {piIcon} from '@/ui/icons.ts';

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
        label: 'whiteboard',
        icon: PenToSquare,
        accent: 'text-amber-400',
        ring: 'ring-amber-400/30',
        preferredZone: 'stage',
        inSide: false,
        inStage: false,
        inDrawer: false,
        inMainStage: true,
        enable: true,
        showInMenu: true,

    },
    video: {
        type: 'video',
        label: 'videoConference',
        icon: Video,
        accent: 'text-rose-400',
        ring: 'ring-rose-400/30',
        preferredZone: 'stage',
        inSide: true,
        inStage: true,
        inDrawer: false,
        inMainStage: true,
        enable: true,
        showInMenu: true,
    },
    files: {
        type: 'files',
        label: 'files',
        icon: CloudUpload,
        accent: 'text-emerald-400',
        ring: 'ring-emerald-400/30',
        preferredZone: 'side',
        inSide: true,
        inStage: true,
        inDrawer: true,
        inMainStage: true,
        enable: true,
        showInMenu: true,
    },
    links: {
        type: 'links',
        label: 'Web Links',
        icon: Link,
        accent: 'text-cyan-400',
        ring: 'ring-cyan-400/30',
        preferredZone: 'side',
        inSide: true,
        inStage: true,
        inDrawer: true,
        inMainStage: true,
        enable: true,
        showInMenu: false,
    },
    notes: {
        type: 'notes',
        label: 'notes',
        icon: NoteSticky,
        accent: 'text-yellow-400',
        ring: 'ring-yellow-400/30',
        preferredZone: 'side',
        inSide: true,
        inStage: true,
        inDrawer: true,
        inMainStage: true,
        enable: true,
        showInMenu: true,
    },
    poll: {
        type: 'poll',
        label: 'poll',
        icon: ChartBar,
        accent: 'text-violet-400',
        ring: 'ring-violet-400/30',
        preferredZone: 'side',
        inSide: true,
        inStage: true,
        inDrawer: true,
        inMainStage: true,
        enable: true,
        showInMenu: true,
    },
    qa: {
        type: 'qa',
        label: 'Q & A',
        icon: Question,
        accent: 'text-orange-400',
        ring: 'ring-orange-400/30',
        preferredZone: 'stage',
        inSide: true,
        inStage: true,
        inDrawer: true,
        inMainStage: true,
        enable: true,
        showInMenu: false,
    },
    chat: {
        type: 'chat',
        label: 'chat',
        icon: Comments,
        accent: 'text-sky-400',
        ring: 'ring-sky-400/30',
        preferredZone: 'side',
        inSide: true,
        inStage: true,
        inDrawer: true,
        inMainStage: true,
        enable: true,
        showInMenu: true,
    },
    attendees: {
        type: 'attendees',
        label: 'users',
        icon: Users,
        accent: 'text-primary-400',
        ring: 'ring-primary-400/30',
        preferredZone: 'side',
        inSide: true,
        inStage: true,
        inDrawer: true,
        inMainStage: true,
        enable: true,
        showInMenu: true,
    },
    empty: {
        type: 'empty',
        label: 'empty',
        icon: Comments,
        accent: 'text-sky-400',
        ring: 'ring-sky-400/30',
        preferredZone: 'side',
        inSide: true,
        inStage: true,
        inDrawer: true,
        inMainStage: true,
        enable: true,
        showInMenu: false,
    },
    office: {
        type: 'office',
        label: 'office',
        icon: FileWord,
        accent: 'text-sky-400',
        ring: 'ring-sky-400/30',
        preferredZone: 'side',
        inSide: false,
        inStage: false,
        inDrawer: false,
        inMainStage: true,
        enable: true,
        showInMenu: false,
    },
    officeFile: {
        type: 'officeFile',
        label: 'officeFiles',
        icon: FileWord,
        accent: 'text-sky-400',
        ring: 'ring-sky-400/30',
        preferredZone: 'side',
        inSide: true,
        inStage: true,
        inDrawer: true,
        inMainStage: true,
        enable: true,
        showInMenu: true,
    },
    diagram: {
        type: 'diagram',
        label: 'diagram',
        icon: ShareAlt,
        accent: 'text-sky-400',
        ring: 'ring-sky-400/30',
        preferredZone: 'side',
        inSide: false,
        inStage: false,
        inDrawer: false,
        inMainStage: true,
        enable: true,
        showInMenu: true,
    },
    screen: {
        type: 'screen',
        label: 'screenSharing',
        icon: 'lucide:monitor-down',
        accent: 'text-sky-400',
        ring: 'ring-sky-400/30',
        preferredZone: 'side',
        inSide: false,
        inStage: true,
        inDrawer: false,
        inMainStage: true,
        enable: true,
        showInMenu: true,
    },
    player: {
        type: 'player',
        label: 'player',
        icon: PlayCircle,
        accent: 'text-sky-400',
        ring: 'ring-sky-400/30',
        preferredZone: 'side',
        inSide: false,
        inStage: false,
        inDrawer: false,
        inMainStage: true,
        enable: true,
        showInMenu: false,
    },
    playerFile: {
        type: 'playerFile',
        label: 'playerFile',
        icon: PlayCircle,
        accent: 'text-sky-400',
        ring: 'ring-sky-400/30',
        preferredZone: 'side',
        inSide: true,
        inStage: true,
        inDrawer: true,
        inMainStage: true,
        enable: true,
        showInMenu: true,
    },
    desktopStream: {
        type: 'desktopStream',
        label: 'desktopStream',
        icon: PlayCircle,
        accent: 'text-sky-400',
        ring: 'ring-sky-400/30',
        preferredZone: 'side',
        inSide: false,
        inStage: false,
        inDrawer: false,
        inMainStage: true,
        enable: false,
        showInMenu: false,
    },
};
export const AllPodRegistry = new Map<string, PodInstance>();
Object.values(podRegistry).forEach((p: PodMeta) => {

    const h = {
        id: p.type,
        title: p.label,
        size: 30,
        type: p.type,
        icon: p.icon,
        inSide: p.inSide,
        inStage: p.inStage,
        inDrawer: p.inDrawer,
        inMainStage: p.inMainStage,
        enable: p.enable,
        showInMenu: p.showInMenu,

    } as PodInstance
    AllPodRegistry.set(h.id, h)

})
export const podTypes = Object.keys(podRegistry) as PodType[];

export function getPod(podType: PodType): PodInstance {
    let p = AllPodRegistry.get(podType)
    if (!p) {
        p = {
            id: 'empty',
            title: 'empty',
            size: 30,
            type: 'empty',
            icon: '',

        } as PodInstance
    }
    return p


}

export const getPodMeta = (type: PodType): PodMeta => podRegistry[type];
