/**
 * Room orchestrator — the only place where the four pod stores are wired
 * together, so no store has to know about its siblings beyond its own domain.
 */
import type { Role } from '@/room/types'


import { useLayoutMStore } from '@/room/layout/layout.store.ts'
import { clearState } from '@/room/utils/storage.ts'
import {useUsersStore} from "@/room/users/usersStore.ts";

export interface JoinPayload {
  name: string
  role: Role
  micOn: boolean
  cameraOn: boolean
}

export function useRoom() {


  const layout = useLayoutMStore()
  const us=useUsersStore()









  return { us,  layout }
}
