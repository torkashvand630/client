import { registerSW } from 'virtual:pwa-register'
export function registerCustomSW(){
    const updateSW = registerSW({
        onRegisteredSW(swUrl, r) {
            r && setInterval(async () => {
                console.log("onRegisteredSW interval 1" , swUrl)
                if (r.installing || !navigator)
                    return

                if (('connection' in navigator) && !navigator.onLine)
                    return

                const resp = await fetch(swUrl, {
                    cache: 'no-store',
                    headers: {
                        'cache': 'no-store',
                        'cache-control': 'no-cache',
                    },
                })

                if (resp?.status === 200)
                    await r.update()
            }, 2 * 60 * 1000)
        }
    })
}
