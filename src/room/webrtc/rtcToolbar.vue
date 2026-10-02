<template>
  <div>
    <div  v-if="useJoinStore().connectionState.rtcConnected " class="topbar-brand">

<!--      <UButton v-if="us.perm.video" variant="ghost"  :color="rtcStore.activeLocalCamera ? 'primary' : 'neutral' "
               :style="(rtcStore.tmpDisableCamera ? 'pointer-events:none;' : 'pointer-events:all;') + 'padding: 0px' " @click="cameraClick">
&lt;!&ndash;        <icon-camera />&ndash;&gt;
        <UIcon name="solar:videocamera-record-bold-duotone" class="size-7" />
      </UButton>-->
      <UButton v-if="us.perm.video" variant="ghost"  :color="rtcStore.activeLocalCamera ? 'primary' : 'neutral' "
               :style="(rtcStore.tmpDisableCamera ? 'pointer-events:none;' : 'pointer-events:all;') + 'padding: 0px' " @click="cameraClick">
        <!--        <icon-camera />-->
        <UIcon name="solar:videocamera-add-bold-duotone" class="size-7" />
      </UButton>
<!--      <UButton v-if="us.perm.video" variant="ghost" :color="rtcStore.activeLocalCamera ? '' : 'secondary' " -->
<!--              style="padding: 4px"  icon="IconMicOff02"  @click="cameraClick"   >-->
<!--        <IconVideo02 style="color: #3b82f6;width: 24px;height: 24px" />-->
<!--      </UButton>-->

      <div  >
        <UDropdownMenu
            :modal="false"
            :items="menuItems"
            @update:open="onMenuOpen"
            :content="{ side: ls.topBarInBottom ? 'top' : 'bottom', align: 'start', sideOffset: 6 }"
            :ui="{ content: 'w-64 z-50 max-w-[95vw]' }"
        >
          <UButton variant="ghost" color="neutral" style="padding: 5px">
            <icon-arrow />
          </UButton>

          <template #content-bottom>
            <USeparator />
            <div style="display: flex; padding: 10px 10px;">
              <USwitch
                  v-model="rtcStore.hideAudioOnlyItem"
                  :checked-icon="CheckIcon"
                  :unchecked-icon="TimesIcon"
                  @change="hideAudioOnlyItemClick"
                  style="font-size: 12px"
              />
              <span style="padding-inline-start: 10px;margin-bottom: 10px" >Hide participants with no video</span>
            </div>
            <div v-if="appData.config.AllowWebrtcConfig" class="p-2">
              <UButton color="neutral"  variant="outline" :icon="piIcon('sliders-h')" @click="settingsClick" :label="t('settings')" class="!text-xs" />
            </div>
          </template>
        </UDropdownMenu>
      </div>

      <UButton v-if="us.perm.audio" variant="ghost" :color="rtcStore.activeLocalMic ? 'primary' : 'neutral' " @click="micClick" aria-haspopup="true" :style="(rtcStore.tmpDisableMic ? 'pointer-events:none;' : 'pointer-events:all;') + '' " class="!px-1.5">
<!--        <icon-mic/>-->
        <UIcon name="solar:microphone-2-bold-duotone" class="size-7" />
      </UButton>
<!--      <UButton v-if="us.perm.audio" variant="ghost" :color="rtcStore.activeLocalMic ? 'primary' : 'neutral' " @click="micClick" aria-haspopup="true" :style="(rtcStore.tmpDisableMic ? 'pointer-events:none;' : 'pointer-events:all;') + '' " class="!px-1.5">
        &lt;!&ndash;        <icon-mic/>&ndash;&gt;
        <UIcon name="solar:microphone-2-bold" class="size-7" />
      </UButton>-->

<!--      <UTooltip v-if="us.perm.screen && appData.screenShareSupport"
                :text="t('desktop_sharing')"><UButton variant="ghost" :color="rtcStore.screenSenderId==us.me.id ? 'primary' : 'neutral'
                " @click="screenShareClick" :style="(rtcStore.tmpDisableScreen ? 'pointer-events:none;' : 'pointer-events:all;')   ">
&lt;!&ndash;        <icon-screen/>&ndash;&gt;
        <UIcon name="solar:monitor-bold-duotone" class="size-7" />
      </UButton></UTooltip>
      <UTooltip v-if="us.perm.screen && appData.screenShareSupport"
                :text="t('desktop_sharing')"><UButton variant="ghost" :color="rtcStore.screenSenderId==us.me.id ? 'primary' : 'neutral'
                " @click="screenShareClick" :style="(rtcStore.tmpDisableScreen ? 'pointer-events:none;' : 'pointer-events:all;')   ">
        &lt;!&ndash;        <icon-screen/>&ndash;&gt;
        <UIcon name="solar:login-3-bold-duotone" class="size-7" style="rotate: -90deg" />
      </UButton></UTooltip>-->
      <UTooltip v-if="us.perm.screen && appData.screenShareSupport"
                :text="t('desktop_sharing')">
        <UButton variant="ghost" :color="rtcStore.screenSenderId==us.me.id ? 'primary' : 'neutral'
                " @click="screenShareClick" :style="(rtcStore.tmpDisableScreen ? 'pointer-events:none;' : 'pointer-events:all;') +'padding-bottom: 3px!important;' "  >
        <!--        <icon-screen/>-->
        <icon-screen3 />
      </UButton></UTooltip>

    </div>
    <div v-else>
      <UButton loading variant="ghost" color="error">
        {{ t('connecting') }}
      </UButton>
    </div>
  </div>

</template>

<script setup lang="ts">
import { piIcon } from "src/ui/icons";
import { legacyMenuItems } from "src/ui/menu";
import { useRtcStore } from 'src/room/webrtc/rtcStore';
import { useUsersStore } from 'src/room/users/usersStore';
import { useSettingsStore } from 'src/room/settings/settingsStore';
import {computed, onMounted, onUnmounted, ref} from 'vue';
import { useLocalStore } from 'src/stores/localStore';
import { useRtcToolbarStore } from 'src/room/webrtc/rtcToolbarStore.ts';
import { settings } from './settings.ts';
import { rtcRoom } from 'src/room/webrtc/rtcRoom';
import chatService from "src/room/chat/chatService.ts";
import appData from "src/plugins/appData.ts";

import IconScreen from "src/assets/icon/iconScreen.vue";
import IconCamera from "src/assets/icon/iconCamera.vue";
import IconArrow from "src/assets/icon/iconArrow.vue";
import IconMic from "src/assets/icon/iconMic.vue";

import {useJoinStore} from "src/room/join/joinStore.ts";
import {useLayoutStore} from "src/room/layout/layoutStore.ts";
import IconScreen2 from "@/assets/icon/iconScreen2.vue";
import IconScreen3 from "@/assets/icon/iconScreen3.vue";

const CheckIcon = piIcon('check', 12);
const TimesIcon = piIcon('times', 12);

const rtcStore = useRtcStore();
const t = useLocalStore().get;
const us = useUsersStore();
const rtcTool = useRtcToolbarStore();
const items = ref<any[]>([]);
const menuItems = computed(() => legacyMenuItems(items.value));
const ls=useLayoutStore()

function onMenuOpen(value: boolean) {
  if (value) void buildMenu();
}

async function buildMenu() {
  await settings.handleDevicesChanged().then();
  items.value=[]
  if(rtcTool.videoInputs.length>0){
    let m= {
      label:  t('camera'),
      items: []
    }
    rtcTool.videoInputs.forEach((a) => {
      let c ={
        label: a.label ,
        icon: rtcTool.videoInputSelected==a.deviceId ? 'pi pi-check' : '' ,
        // class: rtcTool.videoInputSelected==a.deviceId ? 'dddd' : '',
        command: () => {
          rtcTool.videoInputSelected=a.deviceId
          deviceInputSelected(a.kind, a.deviceId)
        }
      }
      // @ts-ignore
      m.items.push(c);
    })
    // @ts-ignore
    items.value.push(m)
    // @ts-ignore
    items.value.push({ separator: true  },)
  }
  if(rtcTool.audioInputs.length>0){
    let m= {
      label:  t('mic'),
      items: []
    }
    rtcTool.audioInputs.forEach((a) => {
      let c ={
        label: a.label ,
        icon: rtcTool.audioInputSelected==a.deviceId ? 'pi pi-check' : '' ,
        // class: rtcTool.videoInputSelected==a.deviceId ? 'dddd' : '',
        command: () => {
          rtcTool.audioInputSelected=a.deviceId
          deviceInputSelected(a.kind, a.deviceId)
        }
      }
      // @ts-ignore
      m.items.push(c);

    })

    // @ts-ignore
    items.value.push(m)
  }

}



function hideAudioOnlyItemClick(){
  rtcStore.getVideoSize
}

function micClick() {
  console.log('mic');
  rtcRoom.toggleAudio();
}

function cameraClick() {
  console.log('camera');
  rtcRoom.toggleVideo();
}

async function deviceInputSelected(kind: string, deviceId: string) {
  console.log('deviceInputSelected', deviceId);
  if (rtcRoom.room) {

    await rtcRoom.room.switchActiveDevice(kind as MediaDeviceKind, deviceId, true);
    //await rtcRoom.toggleVideo()
  }
}

function screenShareClick() {
  console.log('screen share');
  rtcRoom.shareScreen();
}

async function videoDropDownClick() {
  await settings.handleDevicesChanged();
  (async () => {

  })();
}

function settingsClick() {
  useSettingsStore().title = '';
  useSettingsStore().activeTab = 'rtcConfig';
  useSettingsStore().rDrawer = true;
  //settings.handleDevicesChanged();

  // appActions.handleDevicesSettingChanged()
}

onMounted(() => {


});
</script>

<style scoped>
</style>
