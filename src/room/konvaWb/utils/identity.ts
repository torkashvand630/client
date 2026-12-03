const ADJECTIVES = [
  'Swift', 'Cosmic', 'Nimble', 'Bright', 'Clever', 'Vivid', 'Bold', 'Stellar',
  'Radiant', 'Agile', 'Lively', 'Daring', 'Zesty', 'Breezy', 'Crisp', 'Witty',
  'Mellow', 'Pixel', 'Neon', 'Velvet', 'Solar', 'Lunar', 'Amber', 'Indigo'
]

const ANIMALS = [
  'Fox', 'Otter', 'Falcon', 'Panda', 'Dolphin', 'Koala', 'Lynx', 'Heron',
  'Badger', 'Owl', 'Tiger', 'Finch', 'Penguin', 'Gecko', 'Manta', 'Lemur',
  'Crane', 'Toucan', 'Puma', 'Seal', 'Quokka', 'Raven', 'Bison', 'Koi'
]

export const USER_COLORS = [
  '#4f46e5', // Indigo
  '#e11d48', // Rose
  '#059669', // Emerald
  '#d97706', // Amber
  '#0284c7', // Sky
  '#7c3aed', // Violet
  '#db2777', // Pink
  '#0d9488', // Teal
  '#ea580c', // Orange
  '#2563eb'  // Blue
]

export function generateId(prefix = 'el'): string {
  const rand = Math.random().toString(36).slice(2, 9)
  return `${prefix}_${Date.now().toString(36)}_${rand}`
}

export function generateRandomIdentity() {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)]
  const animal = ANIMALS[Math.floor(Math.random() * ANIMALS.length)]
  const color = USER_COLORS[Math.floor(Math.random() * USER_COLORS.length)]
  return {
    id: generateId('usr'),
    name: `${adj} ${animal}`,
    color
  }
}

export function deepClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val))
}
