//import {date} from "quasar";

const timerService = {
    initTime: 0 as number,
    init() {
       if(1) return;
        this.initTime = Math.floor(Date.now() / 1000)
        //console.error(this.initTime)
        setInterval(this.showTime, 1000);
    },
    showTime() {
        let t = Math.floor(Date.now() / 1000)

        let duration = t - timerService.initTime

        //console.error(timerService.fancyTimeFormat(duration))
    },
    doDate() {

    },
    convertLocalTime(val: number | bigint , localName : string) {
        console.log('convertLocalTime',val , localName)

        if (!val || val == 0) return 0;
        const myNumber = Number(val);

        var d = new Date(0);
        d.setUTCSeconds(myNumber);

        if (localName == 'fa') return d.toLocaleDateString('fa-IR-u-nu-latn') + ' ' + d.getHours() + ':' + d.getMinutes();
        //if (localName == 'ar') return d.toLocaleDateString('ar-EG-u-nu-latn') + ' ' + d.getHours() + ':' + d.getMinutes();
        return d.toLocaleDateString('EN-u-nu-latn') + ' ' + d.getHours() + ':' + d.getMinutes();
    },
    fancyTimeFormat(duration: any) {
        // Hours, minutes and seconds
        const hrs = ~~(duration / 3600);
        const mins = ~~((duration % 3600) / 60);
        const secs = ~~duration % 60;

        // Output like "1:01" or "4:03:59" or "123:03:59"
        let ret = "";

        if (hrs > 0) {
            ret += "" + hrs + ":" + (mins < 10 ? "0" : "");
        }

        ret += "" + mins + ":" + (secs < 10 ? "0" : "");
        ret += "" + secs;

        return ret;
    }


}
export default timerService
