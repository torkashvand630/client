class LayoutItem {
  id: number = 1;
  title: string = 'layout 1';
  leftPanel: boolean = true;
  rtcPos: number = 1;
  constructor(id: number, left: boolean, rtc: number) {
    this.id = id;
    this.leftPanel = left;
    this.rtcPos = rtc;
  }
}
export default LayoutItem;
