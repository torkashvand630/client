import { defineStore } from 'pinia';
import {type FileModel, type WbMessage} from '@/model/model_pb.ts';
import { useUsersStore } from '../users/usersStore.ts';
import type {ToolId} from "@/room/simpleWb/types";
import {ref} from "vue";
import WhiteboardCanvas from "@/room/konvaWb/components/WhiteboardCanvas.vue";
export const useWbStore = defineStore('wbStore', {
    state: () => {
        return {
            mounted: false,
            toolId: 'pan' as ToolId,
            bgImage: '',
            pageList: [1],
            pageSelected: 1,
            //activeFile: {} as FileModel,
            activeFile: {
                ID: 0,
                ext: 'pdf',
                name: 'default file',
                pageCount: 7,
                width: 1000,
                height: 800,
                d: null,
                meetID: 1,
                pid: '',
                serverId: '',
                prefix: ''
            } as unknown as FileModel,
            MousePointer: false,
            tmpDisable: false,
            boardWidth: 1000,
            boardHeight: 1000,
            manualEdit: false,
            loadError: false,
            doc: {
                docId: '00',
                docCount: 5,
                editMode: 'edgeless',
                fileId: 1,
            } as WbMessage,
            visibleReadOnlyBiSizeMessage: true,
            syncOtherViewportWithMe:true,
            syncMyViewportWithEditor: true,
            tmpDisableExportPng: false,
            //canvasRef: null as    typeof WhiteboardCanvas | null
            //canvasRef: ref<InstanceType<typeof WhiteboardCanvas> | null>(null)
        };
    },

    getters: {
        getPageList: state => {
            const r = [];
            for (let i = 0; i < state.activeFile.pageCount; i++) {
                r.push(i + 1);
            }
            return r;
        },
        getReadOnly: state => {
            let r = true;
            if (!state.tmpDisable && useUsersStore().me?.permission?.board && state.manualEdit) {
                r = false;
            }

            return r;
        },
    },

    actions: {
        increment() {},
    },
});