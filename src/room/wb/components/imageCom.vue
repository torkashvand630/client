<script setup lang="ts">
import {useImage} from "vue-konva";
import {useWhiteboardStore} from "@/room/wb/stores/whiteboard.ts";
import {useSimpleWbStore} from "src/room/wb/simpleWbStore.ts"
import {computed} from "vue";
import appData from "@/plugins/appData.ts";
import {wbService} from "@/room/wb/wbService.ts";
const store = useWhiteboardStore();
const wbStore = useSimpleWbStore();

const imagePath = computed(() => {
  const f = wbStore.activeFile
  console.log(wbStore.activeFile)
  let bgImage;
  let prefix = '';
  if (f.serverId !== '') prefix = '/fs/' + f.serverId;
  if (f.ext !== '.pdf') {
    bgImage = appData.host + prefix + '/upload/pdf/' + appData.meet.ID + '/' + f.pid + f.ext;
  } else {
    bgImage = appData.host + prefix + '/upload/pdf/' + appData.meet.ID + '/' + f.pid + '/' + f.prefix + wbStore.pageSelected + '.png';
  }
  console.log(bgImage);
  // [yodaImage] = useImage(bgImage,'anonymous');
  // return yodaImage;
  let mm = document.createElement("img");//new HTMLImageElement();
  mm.src = bgImage;
  mm.onload = () => {
    store.fitAllToScreen()
  }
  mm.crossOrigin = 'Anonymous';
  return mm;

  const imageObj = new Image();
  imageObj.onload = () => {
    store.fitAllToScreen()
    // const image = new Konva.Image({
    //   x: 50,
    //   y: 50,
    //   image: imageObj
    // });
    // layer.add(image);
  };
  imageObj.crossOrigin = 'Anonymous';
  imageObj.src = bgImage;

})
//let [yodaImage] = useImage(imagePath,'anonymous');
const [yodaImage] = useImage('https://konvajs.org/assets/yoda.jpg','anonymous');

</script>

<template>

  <v-layer
      v-if="wbStore.activeFile.ID > 0 && imagePath"

      :config="{
          x:  store.viewport.x,
          y: store.viewport.y,
          scaleX: store.viewport.scale,
          scaleY: store.viewport.scale
        }"

  >

    <v-image
        v-if="imagePath"
        ref="imageNode"

        style="z-index: 0"
        :config="{
          listening: false,
          x: 0,
          y: 0,
          image: imagePath,
          width: wbStore.activeFile.width,
          height: wbStore.activeFile.height,
          draggable: false,
          stroke: 'black',
          strokeWidth: 1,
        }"


    />
  </v-layer>
</template>

<style scoped>

</style>