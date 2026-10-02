import {defineStore} from 'pinia';
import {AllPodRegistry, getPod, getPodMeta, podRegistry, podTypes} from './podRegistry.ts';
import type {PlacedPod, PodInstance, PodType, PodZone, SplitpanesPaneSize} from '@/room/types/pod.ts';
import {ref, computed} from 'vue';
import {useLayoutStore} from "@/room/layout/layoutStore.ts";
import layout from "@/room/layout/layout.ts";
import {useRtcStore} from "@/room/webrtc/rtcStore.ts";

let sequence = 0;
const nextId = (type: PodType): string => `${type}-${++sequence}`;

function normalizeSizes(pods: PodInstance[], zone: PodZone): void {

    console.log('normalizeSizes', zone, pods.length)
    //if (!pods.length) return;
    let total = 100;
    if (zone == 'stage') {
        total = 35
    }
    if (pods.length === 1) {
        pods[0].size = total
        //return;
    }
    let size = total / pods.length;
    console.log('size', size, pods.length);
    // pods.forEach((pod) => {
    //   if(pod.type === 'whiteboard') {
    //     pod.size = 50
    //     size = 50 / (pods.length-1)
    //   }
    // });
    pods.forEach((pod) => {
        //if(pod.type !== 'whiteboard')
        pod.size = size;
    });
    console.log('size', size, pods.length);
}

function calColCount(n: number , w : number , h: number): number {
    if(n<2) return n;
    const  nh = n * h
    const nw = n * w
    const minF = 0.8
    const maxF = 1.2
    // if( w > 0.8 * nh) return n;
    // if( h > 0.8 * nw) return 1;
    //
    // if ( w < maxF * h && w > minF * h) {
    //    return  Math.round(Math.sqrt(n));
    // }
    let max = 0;
    let bestRow = 1;
    for (let i = 1; i <= n; i++) {
        const row = Math.ceil(n / i);
        const h1 = Math.floor(w / i);
        const w1 = Math.floor(h / row);
        // var s=Math.max(h1,w1)-Math.min(h1,w1)
        const min = Math.min(h1, w1);
        if (min > max) {
            bestRow = row;
            // hh = i
            max = min;
        }
    }
    return Math.ceil(n/bestRow) ;


}

export interface LayoutState {
    meetingName: string;
    stagePods: PodInstance[];
    sidePods: PodInstance[];
    activePodId: string | null;
    maximizedPodId: string | null;
    sideVisible: boolean;
    stageSize: number;
    sideSize: number;
    stageHorizontal: boolean;
    compact: boolean;
    maxPodsPerZone: number;
    towColumn: boolean;
    mobilePod: PodInstance | null;
    drawer: boolean;
    mainPod: PodInstance;
    webrtcHiddenRef: HTMLElement | null;
}

/**
 * Layout store — placement & chrome only.
 * Pod content state lives in `stores/pods/<pod>.store.ts`.
 */
export const useLayoutMStore = defineStore('layoutm', () => {
    // State
    const meetingName = ref<string>('Product Design Review');
    const stagePods = ref<PodInstance[]>([]);
    const sidePods = ref<PodInstance[]>([]);
    const activePodId = ref<string | null>(null);
    const maximizedPodId = ref<string | null>(null);
    const sideVisible = ref<boolean>(true);
    const stageSize = ref<number>(74);
    const sideSize = ref<number>(26);
    const stageHorizontal = ref<boolean>(false);
    const compact = ref<boolean>(false);
    const maxPodsPerZone = ref<number>(8);
    const towColumn = ref<boolean>(true);
    const mobilePod = ref<PodInstance | null>(null);
    const drawer = ref<boolean>(false);
    // const mainPod = ref<PodInstance>({
    //   id:'mainPod',
    //   size:50,
    //   type:'whiteboard',
    //   title: 'whiteboard Review',
    // });
    const mainPod = ref<PodInstance>(getPod('whiteboard'));
    const webrtcHiddenRef = ref<HTMLElement | undefined>(undefined);
    const rtcRef = ref<HTMLElement | undefined>(undefined);
    const width = ref<number>(500);
    const height = ref<number>(500);
    const panelSide = ref<{ w: number, h: number, }>({w: 300, h: 300,});
    const panelStage = ref<{ w: number, h: number, }>({w: 300, h: 300,});
    // const panelSideSet = ref<PodInstance[][]>([]);
    // Getters
    const calPanelSet = computed((): PodInstance[][] => {
        const pods: PodInstance[] = sidePods.value
        if(!pods.length)  return [];
        const list = []
        const c = calColCount(pods.length , panelSide.value.w , panelSide.value.h  )// panelSide.value.cols
       // console.log("cc :: " , c)

        for (let i = 0; i < c; i++) {
            const k: PodInstance[] = []
            list.push(k);
        }
        let j = 0
        for (let i = 0; i < pods.length; i++) {
            list[j].push(pods[i]);
            j++
            if (j == c) j = 0
        }
        const list2 = []
        for (let i = 0; i < c; i++) {
            if (list[i].length) list2.push(list[i]) //list.splice(i, 1);
        }

        // panelSideSet.value=list
        return list2
        //console.log(list)
    });
    const calStagePanelSet = computed((): PodInstance[][] => {
        const pods: PodInstance[] = stagePods.value
        if(!pods.length)  return [];
        const list = []
        const c = calColCount(pods.length , panelStage.value.w , panelStage.value.h  )// panelSide.value.cols
        console.error("cccc :: " , c)

        for (let i = 0; i < c; i++) {
            const k: PodInstance[] = []
            list.push(k);
        }
        let j = 0
        for (let i = 0; i < pods.length; i++) {
            list[j].push(pods[i]);
            j++
            if (j == c) j = 0
        }
        const list2 = []
        for (let i = 0; i < c; i++) {
            if (list[i].length) list2.push(list[i]) //list.splice(i, 1);
        }

        // panelSideSet.value=list
        return list2
        //console.log(list)
    });
    const videoVisible = computed((): boolean => {
        let visible = false;

        stagePods.value.map((a) => {
            if (a.type == 'video')
                visible = true;
        })
        if (sideVisible.value)
            sidePods.value.map((a) => {
                if (a.type == 'video')
                    visible = true;
            })
        if (mainPod.value.type == 'video') visible = true;
        if (mobilePod.value?.type == 'video') visible = true;
        if (!visible && webrtcHiddenRef.value && rtcRef.value) {
            webrtcHiddenRef.value.appendChild(rtcRef.value);
        }
        //console.error("visible", visible);
        return visible;

    });
    const allPods = computed((): PlacedPod[] => [
        ...stagePods.value.map((pod) => ({...pod, zone: 'stage' as PodZone})),
        ...sidePods.value.map((pod) => ({...pod, zone: 'side' as PodZone}))
    ]);

    const podCount = computed((): number => stagePods.value.length + sidePods.value.length);

    const maximizedPod = computed((): PlacedPod | null => {
        return allPods.value.find((pod) => pod.id === maximizedPodId.value) ?? null;
    });

    const zoneOf = computed(() => (id: string): PodZone | null => {
        if (stagePods.value.some((pod) => pod.id === id)) return 'stage';
        if (sidePods.value.some((pod) => pod.id === id)) return 'side';
        if (mainPod.value.id == id) return 'main'
        if (mobilePod.value?.id == id) return 'drawer'
        return null;
    });

    const isStageFull = computed((): boolean => stagePods.value.length >= maxPodsPerZone.value);
    const isSideFull = computed((): boolean => sidePods.value.length >= maxPodsPerZone.value);

    const typeUsage = computed((): Partial<Record<PodType, number>> => {
        const usage: Partial<Record<PodType, number>> = {};
        [...stagePods.value, ...sidePods.value].forEach((pod) => {
            usage[pod.type] = (usage[pod.type] ?? 0) + 1;
        });
        return usage;
    });

    const getStagePods = computed((): PodInstance[] => {
        return [...stagePods.value, mainPod.value]
    });

    const showSide = computed((): boolean => {
        return sidePods.value.length > 0 && sideVisible.value
    });

    // Actions

    const addMobilePodByType = (type: PodType) => {
        mobilePod.value = getPod(type);
    };
    const addMobilePod = (pod: PodInstance) => {
        if (pod.type == 'chat') {
            // closePod(pod.id )
        }

        mobilePod.value = pod
        drawer.value = true
    };
    const list = (zone: PodZone): PodInstance[] => {
        return zone === 'side' ? sidePods.value : stagePods.value;
    };

    const normalizeStageSizes = () => {
        let pods = stagePods.value;
        let m = mainPod.value
        if (pods.length === 0) {
            m.size = m.size == 100 ? 99.99 : 100
            return;
        }

        if (pods.length === 1) {
            m.size = m.size == 65 ? 64.99 : 65
            pods[0].size = 35
            return;
        }

        m.size = m.size == 50 ? 49.55 : 50
        let size = 50 / pods.length;
        console.log('size', size, pods.length);
        pods.forEach((pod) => {
            pod.size = size;
        });
    };

    const setMainPod = (pod: PodInstance) => {
        const m = mainPod.value
        console.log('mainPod', m)
        console.log(pod)

        closePod(pod.type)
        mainPod.value = pod
        if(m.type=='video' && pod.type !== 'video'){
            //console.error('add video pod to stage')
            addPod('video' , 'stage');
        }
        if(m.type=='screen' && pod.type !== 'screen'){
            if(useRtcStore().screenVideoTrack)
            addPod('screen' , 'stage');
        }
        //normalizeStageSizes()
    }

    const addPod = (type: PodType, zone: PodZone = 'stage'): PodInstance | null => {
        const meta = getPodMeta(type);
        if (!meta) return null;

        if (mainPod.value.type == type) return null;

        const otherZone: PodZone = zone === 'stage' ? 'side' : "stage"
        const otherList = list(otherZone)
        const index = otherList.findIndex((pod) => pod.type === type);
        if (index != -1) {
            otherList.splice(index, 1);
            if (otherZone == 'stage')
                setTimeout(() => {
                    normalizeStageSizes()
                }, 0)
        }


        // if (otherList.some((pod) => pod.type === type)) {
        //
        // }

        const listVal = list(zone);
        if (listVal.length >= maxPodsPerZone.value) return null;
        if (listVal.some((pod) => pod.type === type)) return null;


        //const count = (typeUsage.value[type] ?? 0) + 1;
        // const pod: PodInstance = {
        //   id: nextId(type),
        //   type,
        //   title: count > 1 ? `${meta.label} ${count}` : meta.label,
        //   size: zone=='stage' ? 50 / (listVal.length + 1) :  100 / (listVal.length + 1)
        // };
        const pod = AllPodRegistry.get(type)
        if (!pod) return null;
        pod.size = zone == 'stage' ? 50 / (listVal.length + 1) : 100 / (listVal.length + 1)


        listVal.push(pod);
        setTimeout(() => {
            // if(zone === 'stage') mainPod.value.size=mainPod.value.size == 65 ? 64.99 : 65
            if (zone == 'stage') normalizeStageSizes()
            //else normalizeSizes(listVal , zone);

        }, 0)
        // if(zone=='side') setPanelSideSet()
        //normalizeSizes(listVal);
        //if(zone=='stage') this.normalizeStageSizes()


        activePodId.value = pod.id;
        if (zone === 'side') sideVisible.value = true;
        return pod;
    };

    const closePod = (id: string): void => {
        const zone = zoneOf.value(id);
        if (!zone) return;

        const listVal = list(zone);
        const index = listVal.findIndex((pod) => pod.id === id);
        if (index === -1) return;

        const [pod] = listVal.splice(index, 1);
        setTimeout(() => {
            //if(zone === 'stage') if(zone === 'stage') mainPod.value.size=mainPod.value.size == 65 ? 64.99 : 65
            if (zone == 'stage') normalizeStageSizes()
        }, 200)



        if (activePodId.value === id) activePodId.value = listVal[index]?.id ?? listVal[index - 1]?.id ?? null;
        if (maximizedPodId.value === id) maximizedPodId.value = null;
    };

    // const moveToSide = (pod : PodInstance): void => {
    //   closePod(pod.id)
    //   ad
    // };

    const movePod = (id: string, targetZone: PodZone): void => {
        const zone = zoneOf.value(id);
        if (!zone || zone === targetZone) return;

        const target = list(targetZone);
        if (target.length >= maxPodsPerZone.value) return;

        const source = list(zone);
        const index = source.findIndex((pod) => pod.id === id);
        const [pod] = source.splice(index, 1);
        if (!pod) return;

        target.push(pod);
        normalizeSizes(source, zone);
        normalizeSizes(target, targetZone);

        if (targetZone === 'side') sideVisible.value = true;
        activePodId.value = id;
        maximizedPodId.value = null;
    };

    const togglePodZone = (id: string): void => {
        movePod(id, zoneOf.value(id) === 'stage' ? 'side' : 'stage');
    };

    const setActivePod = (id: string): void => {
        activePodId.value = id;
        if (zoneOf.value(id) === 'side') sideVisible.value = true;
    };

    const toggleMaximize = (id: string): void => {
        maximizedPodId.value = maximizedPodId.value === id ? null : id;
        if (maximizedPodId.value) activePodId.value = id;
    };

    const toggleSide = (): void => {
        sideVisible.value = !sideVisible.value;
        if (sideVisible.value) {
            setTimeout(() => {
                stageSize.value = 76;
                sideSize.value = 24;
            }, 200)

        }
    };

    const toggleStageDirection = (): void => {
        stageHorizontal.value = !stageHorizontal.value;
    };

    const setCompact = (value: boolean): void => {
        compact.value = value;
    };

    /** splitpanes @resized handlers (in-memory only, no persistence). */
    const applyZoneSizes = (zone: PodZone, sizes: SplitpanesPaneSize[]): void => {
        console.log(sizes)
        return;
        const listVal = list(zone);
        if (zone === 'stage') {
            mainPod.value.size = sizes[0].size;
            sizes.forEach((entry, index) => {
                if (index > 0) {
                    // console.log(entry, index)
                    const pod = listVal[index];
                    if (pod) pod.size = entry.size;
                }
            });
            return;
        }

        sizes.forEach((entry, index) => {
            console.log(entry, index)
            const pod = listVal[index];
            if (pod) pod.size = entry.size;
        });
    };

    const applyRootSizes = (sizes: SplitpanesPaneSize[]): void => {
        if (sizes[0]) stageSize.value = sizes[0].size;
        if (sizes[1]) sideSize.value = sizes[1].size;
    };

    const resetLayout = (): void => {
      //  Object.values(podRegistry).forEach((meta) => meta.useStore().reset());
        stagePods.value = [];
        sidePods.value = [];
        activePodId.value = null;
        maximizedPodId.value = null;
        sideVisible.value = true;
        stageSize.value = 74;
        sideSize.value = 26;
        stageHorizontal.value = false;
        bootstrapDefaultLayout();
    };
    const getZoneOf = (id: string): PodZone | null => {
        if (stagePods.value.some((pod) => pod.id === id)) return 'stage';
        if (sidePods.value.some((pod) => pod.id === id)) return 'side';
        if (mainPod.value.id == id) return 'main'
        if (mobilePod.value?.id == id) return 'drawer'
        return null;
    };
    const resize = (): void => {
        let id = layout.bestLayoutID()
        let videoZone = getZoneOf('video')
        //console.error('resize', id)
        if (id < 4) {
            addPod('attendees', 'side');
            addPod('chat', 'side');
            sideVisible.value = true
        } else {
            sideVisible.value = false
            if (videoZone == "side") {
                closePod('video')
                addPod('video', 'stage')
            }

        }
        switch (id) {
            case 1:
                break
            case 2:
                break;
            case 3:

                break;
            case 4:
                break;
            case 5:

                break;
        }
    };
    const bootstrapDefaultLayout = (): void => {
        sidePods.value = [];
        stagePods.value = [];
        let id = layout.bestLayoutID()
        switch (id) {
            case 1:
                addPod('video', 'side');
                addPod('attendees', 'side');
                addPod('chat', 'side');
                stageHorizontal.value = false;
                break
            case 2:
                addPod('video', 'stage');
                addPod('attendees', 'side');
                addPod('chat', 'side');
                stageHorizontal.value = false;
                break;
            case 3:
                addPod('video', 'stage');
                addPod('attendees', 'side');
                addPod('chat', 'side');
                stageHorizontal.value = true;
                break;
            case 4:
                addPod('video', 'stage');
                stageHorizontal.value = true;
                break;
            case 5:
                addPod('video', 'stage');
                stageHorizontal.value = false;
                break;
        }
        // addPod('video', 'stage');
        // addPod('whiteboard', 'stage');
        // addPod('attendees', 'side');
        // addPod('chat', 'side');
        activePodId.value = stagePods.value[0]?.id ?? null;
    };

    return {
        // State
        panelStage,
        panelSide,
        width,
        height,
        webrtcHiddenRef,
        rtcRef,
        meetingName,
        stagePods,
        sidePods,
        activePodId,
        maximizedPodId,
        sideVisible,
        stageSize,
        sideSize,
        stageHorizontal,
        compact,
        maxPodsPerZone,
        towColumn,
        mobilePod,
        drawer,
        mainPod,
        // Getters
        calStagePanelSet,
        calPanelSet,
        videoVisible,
        allPods,
        podCount,
        maximizedPod,
        zoneOf,
        isStageFull,
        isSideFull,
        typeUsage,
        getStagePods,
        showSide,
        // Actions
        setMainPod,
        resize,
        addMobilePod,
        addMobilePodByType,
        list,
        normalizeStageSizes,
        addPod,
        closePod,
        movePod,
        togglePodZone,
        setActivePod,
        toggleMaximize,
        toggleSide,
        toggleStageDirection,
        setCompact,
        applyZoneSizes,
        applyRootSizes,
        resetLayout,
        bootstrapDefaultLayout
    };
});