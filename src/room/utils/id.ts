let counter = 0

/** Small, dependency-free unique id generator (client side only). */
export function uid(prefix = 'id'): string {
  counter = (counter + 1) % 100000
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}${Math.random()
    .toString(36)
    .slice(2, 6)}`
}
