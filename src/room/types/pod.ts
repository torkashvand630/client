


import type {StageType} from "@/model/messaging_pb.ts";

//export type PodType = StageType
export type PodType =
    | 'empty'
    | 'whiteboard'
    | 'video'
    | 'files'
    | 'links'
    | 'notes'
    | 'poll'
    | 'qa'
    | 'chat'
    | 'attendees'
    | 'diagram'
    | 'screen'
    | 'player'
    | 'officeFile'
    | 'office'
    | 'playerFile'
    | 'desktopStream'


export function convertStageTypeToPodType(a : StageType): PodType {
    const podType =  a as unknown as PodType;

    return podType;
}

export type PodZone = 'stage' | 'side' | 'drawer' | 'main';

/** Placement record owned by the layout store. */
export interface PodInstance {
    id: string;
    type: PodType;
    title: string;
    size: number;
    icon: any;
    inSide: boolean;
    inStage: boolean;
    inDrawer: boolean;
    inMainStage: boolean;
    enable:boolean;
    showInMenu: boolean;
}

export interface PlacedPod extends PodInstance {
    zone: PodZone;
}

/** Base state every pod instance keeps inside its own pod store. */
export interface PodInstanceState {
    id: string;
    type: PodType;
    createdAt: number;
    status: 'idle' | 'ready' | 'error';
}

/** Minimal contract the layout store / registry needs from a pod store. */
export interface PodStoreApi {
    readonly count: number;

    byId(id: string): PodInstanceState | null;

    ensure(id: string): PodInstanceState;

    destroy(id: string): void;

    reset(): void;
}

export interface PodMeta {
    type: PodType;
    label: string;
    icon: any;
    accent: string;
    ring: string;
    preferredZone: PodZone;
    inSide: boolean;
    inStage: boolean;
    inDrawer: boolean;
    inMainStage: boolean;
    enable:boolean;
    showInMenu: boolean;
}

export interface SplitpanesPaneSize {
    min: number;
    max: number;
    size: number;
}
