import {ref} from "vue";
import WhiteboardCanvas from "@/room/konvaWb/components/WhiteboardCanvas.vue";

const wb = {
    gg: null as InstanceType<typeof WhiteboardCanvas> | null,
}
export default wb