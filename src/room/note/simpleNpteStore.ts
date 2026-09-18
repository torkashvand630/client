import {defineStore} from 'pinia';
import {computed, ref, type ShallowRef, watch} from "vue";
import {type Chat, NoteMessageType, type NoteMsg} from "@/model/model_pb.ts";
import signalHelper from "@/room/plugins/signalHelper.ts";
import {useUsersStore} from "@/room/users/usersStore.ts";
import type {PlacedPod} from "@/room/types/pod.ts";
import type {Editor} from '@tiptap/core'

export const useSimpleNoteStore = defineStore('simpleNote', () => {
    // State
    const data = ref<string>('Product Design Review');
    const editorId = ref<string>('');
    const render = ref<boolean>(true);

    // let editorRef= ref<any | undefined>({});
    //const editorRef = ref<{  editor: Editor | undefined } | null>(null);

    const editable = computed((): boolean=> {

          const  b =  editorId.value == useUsersStore().me.id
        console.log('note editable :' , b );
        return b;
    });
    const changPerm = (oldVal : boolean , newVal : boolean): void => {
        if(newVal == oldVal) return;
        if(!newVal) {
             if(editorId.value == useUsersStore().me.id) {
                 editorId.value=""
                 render.value = false
                 setTimeout(()=>{
                     render.value = true
                 }, 500)
             }
        }

    }
    //watch(data, (u) => SendData(u), { deep: true })



    const SendData = (u : string): void => {
        if(editorId.value !== useUsersStore().me.id)  return

        // console.log(u)
        const cm = {} as  NoteMsg
        cm.type = NoteMessageType.setData;
        cm.data = u
        cm.userId = useUsersStore().me.id;
        // console.log(cm)
        signalHelper.sendMessage('NoteMsg', cm)


    }
    const  sendMeAsEditor=()=>{
        const cm = {} as  NoteMsg
        cm.type = NoteMessageType.setEditor;
        cm.data = ""
        cm.userId = useUsersStore().me.id;
        console.log(cm)
        signalHelper.sendMessage('NoteMsg', cm)
    }

    const initData = (m : NoteMsg): void => {
        data.value = JSON.parse(m.data)
        editorId.value=m.userId
    }

    const parse = (m : NoteMsg): void => {
        console.log(m)
        const t = m.type
        switch (m.type) {
            case NoteMessageType.setData:
                setData(m)
                break;
            case NoteMessageType.setEditor:
                setEditor(m)


        }
    }
    const setData = (m : NoteMsg): void => {
        if(m.userId == useUsersStore().me.id) {
            console.log("my note data")
            return
        }
        data.value =JSON.parse(m.data)

    }
    const setEditor = (m : NoteMsg): void => {
        let needRender = false
        const id = useUsersStore().me.id
        if (editorId.value == id || m.userId == id) needRender = true
        editorId.value=m.userId
        if(needRender) {
            render.value = false
            setTimeout(()=>{
                render.value = true
            }, 500)
        }

    }
    return {
        data,
        editorId,
        render,
        editable,
        changPerm,
        SendData,
        sendMeAsEditor,
        initData,
        parse,
        setData,
        setEditor,
    }
})

