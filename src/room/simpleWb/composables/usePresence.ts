import { reactive, ref } from 'vue'
import type { PeerPresence, SyncMessage } from '@/room/simpleWb/types'
import { peerIdentity } from '@/room/simpleWb/core/ids'
import type { Whiteboard } from '@/room/simpleWb/core/whiteboard'
import type { TransportState } from '@/room/simpleWb/core/transport'
import {useUsersStore} from "@/room/users/usersStore.ts";

const HEARTBEAT_MS = 2000
const STALE_MS = 6000

export let wbPeers = reactive(new Map<string, PeerPresence>())
/**
 * Tracks which other tabs are live and where their pointers are.
 *
 * Presence is intentionally soft state: it is rebuilt from traffic rather than
 * persisted, and any peer that stops sending heartbeats is expired. That way a
 * tab that is force-closed (no `bye`) cannot leave a phantom cursor behind.
 *
 * This is called once the board exists (i.e. from a `ready` callback, outside
 * setup scope), so it cannot register lifecycle hooks itself — the caller owns
 * teardown through the returned `stop()`.
 *
 */
export function usePresence(board: Whiteboard) {
  const peers = reactive(new Map<string, PeerPresence>())
  const self = {name: useUsersStore().me.name , color:'#22c55e'} //peerIdentity(board.peerId)
  const supported = ref(board.channel.supported)
  /**
   * Live transport state, so the header can show whether edits are actually
   * reaching anyone. `onState` fires immediately with the current value, so this
   * is correct from the first render rather than only after a transition.
   */
  const connection = ref<TransportState>(board.channel.state())
  const stopState = board.channel.onState((next) => {
    connection.value = next
  })

  function touch(id: string): PeerPresence {
    let peer = peers.get(id)
    if (!peer) {
      let name = "noName"
      const user= useUsersStore().users.get(id)
     if(user) name = user.name
      const identity = {name: name , color:'#22c55e'}// peerIdentity(id)
      peer = {
        id,
        name: identity.name,
        color: identity.color,
        x: 0,
        y: 0,
        tool: 'select',
        lastSeen: Date.now(),
        visible: false,
        selection: []
      }

      peers.set(id, peer)
     // wbPeers=peers

    }
    peer.lastSeen = Date.now()
   // console.error(peers)
    return peer
  }

  // const clearPeers = () => {
  //   console.warn(`clearPeers()` , wbPeers)
  //   wbPeers.forEach((peer) => {
  //     console.warn(peer)
  //     board.dropPeerInk(peer.id)
  //     board.dropPeerInk(peer.name)
  //   })
  //   wbPeers.clear()
  //   //peers.clear()
  // }

  const stopListening = board.on('peer', (msg: SyncMessage) => {
    //peers.clear()
    if (msg.type === 'bye') {
      peers.delete(msg.peer)
      board.dropPeerInk(msg.peer)
      return
    }


    const peer = touch(msg.peer)
    // peers.forEach((p) => {
    //   if(p.id != peer.id) {
    //     peers.delete(p.id)
    //     board.dropPeerInk(p.id)
    //   }
    // })
    if (msg.type === 'cursor') {
      peer.x = msg.x
      peer.y = msg.y
      peer.tool = msg.tool
      peer.visible = true
    } else if (msg.type === 'selection') {
      peer.selection = msg.uids
    }
  })

  // const heartbeat = window.setInterval(() => {
  //   board.channel.post({ type: 'ping' })
  //   const cutoff = Date.now() - STALE_MS
  //   for (const [id, peer] of peers) {
  //     if (peer.lastSeen < cutoff) {
  //       peers.delete(id)
  //       board.dropPeerInk(id)
  //     }
  //   }
  // }, HEARTBEAT_MS)

  function stop(): void {
    //window.clearInterval(heartbeat)
    stopListening()
    stopState()
  }

  return { peers, self, supported, connection, stop  }
}
