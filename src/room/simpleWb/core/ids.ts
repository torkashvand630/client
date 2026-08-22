/** Small id / colour helpers shared across the app. */

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789'

export function uid(prefix = ''): string {
  const bytes = new Uint8Array(9)
  crypto.getRandomValues(bytes)
  let out = ''
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length]
  return prefix ? `${prefix}_${out}` : out
}

const PEER_COLORS = [
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#14b8a6',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899'
]

const ANIMALS = [
  'Otter',
  'Falcon',
  'Panda',
  'Lynx',
  'Heron',
  'Bison',
  'Koala',
  'Gecko',
  'Marten',
  'Ibex'
]

/** Deterministic colour/name derived from a peer id so every tab agrees. */
export function peerIdentity(id: string): { name: string; color: string } {
  let hash = 0
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0
  return {
    name: `${ANIMALS[hash % ANIMALS.length]} ${(hash % 90) + 10}`,
    color: PEER_COLORS[(hash >>> 3) % PEER_COLORS.length]
  }
}
