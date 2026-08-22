import { useJoinStore } from 'src/room/join/joinStore';
import { useSettingsStore } from 'src/room/settings/settingsStore';

const blockMeet = {
  set() {
    if (useJoinStore().param.userPID == '') {
      const meetID = useSettingsStore().meetID;
      const blockMeets = localStorage.getItem('blockMeets');
      if (blockMeets) {
        const json = JSON.parse(blockMeets);
        json[meetID] = 1;
        localStorage.setItem('blockMeets', JSON.stringify(json));
      } else {
        //let json= {useSettingsStore().meetID:1}
        // json[useSettingsStore().meetID]=2
        // localStorage.setItem('blockMeets',JSON.stringify(json))
        const myMap = new Map<number, number>();
        myMap.set(useSettingsStore().meetID, 1);
        console.log(myMap);
        const s = JSON.stringify(Object.fromEntries(myMap));
        localStorage.setItem('blockMeets', s);
      }
    }
  },
  isBlock(meetID: number) {
    let res = false;
    const blockMeets = localStorage.getItem('blockMeets');
    if (blockMeets) {
      const json = JSON.parse(blockMeets);
      if (json[meetID]) res = true;
    }
    return res;
  },
};
export default blockMeet;
