import { CentrifugeTransport } from './centrifugeTransport'
import { SyncChannel } from './syncChannel'
import type { Transport } from './transport'
import { uid } from './ids'
import {useUsersStore} from "@/room/users/usersStore.ts";

/**
 * Chooses and creates the sync transport.
 *
 * The whiteboard must stay usable whether or not a backend is reachable, so this
 * is a *preference*, not a requirement: try the Go server, and if anything about
 * that fails, fall back to BroadcastChannel rather than presenting a broken app.
 */

/** Where the backend lives, and which room to join. */
export interface ConnectionConfig {
  /** Base URL of the Go server. Empty disables remote sync entirely. */
  serverUrl: string
  /** Room name; every client naming the same room shares a document. */
  room: string
}

/**
 * Resolve configuration from the URL then the build environment.
 *
 * Precedence is deliberate. `?server=` / `?room=` win so a single build can be
 * pointed at any backend for testing without a rebuild; `VITE_*` provides the
 * deployed default. A relative `VITE_SERVER_URL` (e.g. `/`) resolves against the
 * page origin, which is the single-binary setup where Go serves the frontend too.
 */
export function resolveConnectionConfig(): ConnectionConfig {
  const params = new URLSearchParams(window.location.search)

  const fromQuery = params.get('server')
  const fromEnv = import.meta.env.VITE_SERVER_URL as string | undefined
  const raw = (fromQuery ?? fromEnv ?? '').trim()

  const room = (params.get('room') ?? (import.meta.env.VITE_ROOM as string | undefined) ?? 'main').trim()

  return {
    serverUrl: raw ? normalizeServerUrl(raw) : '',
    room: room || 'main'
  }
}

/** Absolutise and tidy a configured server URL. */
function normalizeServerUrl(raw: string): string {
  try {
    // Resolving against the current origin makes relative values work and
    // validates absolute ones in one step.
    return new URL(raw, window.location.origin).toString().replace(/\/+$/, '')
  } catch {
    console.warn('[connection] ignoring unusable server URL:', raw)
    return ''
  }
}

export interface CreatedTransport {
  transport: Transport
  /** True when the remote backend was tried and rejected us. */
  fellBack: boolean
  /** Why the fallback happened, for the UI tooltip. */
  reason: string
}

/**
 * Create the best available transport.
 *
 * Never rejects: a failure to reach the backend is a downgrade, not an error, so
 * callers always receive a working transport.
 */
export async function createTransport(config: ConnectionConfig): Promise<CreatedTransport> {
  const myid= useUsersStore().me.id
  if (!config.serverUrl) {
    return {
      transport: new SyncChannel(myid),
      fellBack: false,
      reason: 'No server configured — syncing between tabs only'
    }
  }

  try {
    const transport = await CentrifugeTransport.connect({
      serverUrl: config.serverUrl,
      room: config.room
    })
    return { transport, fellBack: false, reason: '' }
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err)
    console.warn('[connection] server unreachable, using local sync:', reason)
    return {
      transport: new SyncChannel(uid('p')),
      fellBack: true,
      reason: `Server unreachable (${reason}) — syncing between tabs only`
    }
  }
}
