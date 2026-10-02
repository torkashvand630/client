import type {SyncBody} from "@/room/simpleWb/types";

const wbMinify={
    baseObj : {
        "uid": "o_r4wb7mhu9",
        "type": "Path1",
        "version": "7.4.0",
        "originX": "center",
        "originY": "center",
        "left": 0,
        "top": 0,
        "width": 0,
        "height": 0,
        "fill": null,
        "stroke": "#2563eb",
        "strokeWidth": 3,
        "strokeDashArray": null,
        "strokeLineCap": "round",
        "strokeDashOffset": 0,
        "strokeLineJoin": "round",
        "strokeUniform": false,
        "strokeMiterLimit": 10,
        "scaleX": 1,
        "scaleY": 1,
        "angle": 0,
        "flipX": false,
        "flipY": false,
        "opacity": 1,
        "shadow": null,
        "visible": true,
        "backgroundColor": "",
        "fillRule": "nonzero",
        "paintFirst": "fill",
        "globalCompositeOperation": "source-over",
        "skewX": 0,
        "skewY": 0

    },

    minify( entry: any){
        return null
        //console.log(entry)
        const t = entry.redo[0].t
        if(t != 'add') return null
        const  m = entry.redo[0].objects[0]
        //console.log(m)
        if(!m) return null
        let n = {} as any
        Object.entries(m).forEach(([key, value]) => {
            let r = this.baseObj[key]
            if(r===undefined || r != value){
                //console.log(key , r)
                n[key] = value
            }

        })
        //console.log(n)
        return n
    },
    maxify( entry: any){
        return null
        //console.log(entry)
        const t = entry.redo[0].t
        if(t != 'add') return null
        const  m = entry.redo[0].objects[0]
        //console.log(m)
        if(!m) return null
        let n = {} as any

        Object.entries(this.baseObj).forEach(([key, value]) => {
            n[key] = value
        })
        Object.entries(m).forEach(([key, value]) => {
            n[key] = value
        })
       // console.log(n)
        return n
    },
    maxify22( m: any){
        return null
        //console.log(m)

        if(!m) return null
        let n = {} as any

        Object.entries(this.baseObj).forEach(([key, value]) => {
            n[key] = value
        })
        Object.entries(m).forEach(([key, value]) => {
            n[key] = value
        })
        //console.log(n)
        return n
    }
}
export default wbMinify