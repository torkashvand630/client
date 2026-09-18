import {defineStore} from 'pinia';
import {computed, ref, type ShallowRef, watch} from "vue";
import {type Chat, NoteMessageType, type NoteMsg} from "@/model/model_pb.ts";
import signalHelper from "@/room/plugins/signalHelper.ts";
import {useUsersStore} from "@/room/users/usersStore.ts";
import type {PlacedPod} from "@/room/types/pod.ts";
import type {Editor} from '@tiptap/core'
import {useSimpleNoteStore} from "@/room/note/simpleNpteStore.ts";

export const useNoteStore = defineStore('note', () => {
    // State


    const enable = ref<boolean>(false);
    const render = ref<boolean>(true);
    const manualEdit= ref<boolean>(false);
   // let editorRef= ref<any | undefined>({});
    const editorRef = ref<{  editor: Editor | undefined } | null>(null);

    const editable = computed((): boolean=> {
        let b = false;
        const perm = useUsersStore().perm.notes
        if(perm && manualEdit.value) b = true;
        //editorRef.value?.editor?.setEditable(b)
        render.value = false
        setTimeout(()=>{
            render.value = true
        }, 500)
       //  const  b =  editorId.value == useUsersStore().me.id
        console.log('note editable :' , b );
        return b;
    });
    const changPerm = (oldVal : boolean , newVal : boolean): void => {
        useSimpleNoteStore().changPerm(oldVal, newVal);
        if(newVal == oldVal) return;
        if(!newVal) manualEdit.value = false;

    }
    //watch(data, (u) => SendData(u), { deep: true })
    watch(manualEdit, (u) => {
        editorRef.value?.editor?.setEditable(manualEdit.value)
        if(editorRef.value){
            console.log('editorRef :', editorRef.value)
        }
        render.value = false
        setTimeout(()=>{
            render.value = true
        }, 500)
    }, { deep: true })
    const manualEditBtnClick=()=>{
        manualEdit.value = !manualEdit.value;

        //console.log('editorRef :', editorRef.value)

    }


    return {
        enable,
        render,
        editable,
        manualEdit,
        editorRef,
        changPerm,
        manualEditBtnClick,

    }
})

