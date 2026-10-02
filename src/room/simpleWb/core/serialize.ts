import { FabricObject, util } from 'fabric'
import type { SerializedObject } from '@/room/simpleWb/types'
import simpleWb from "@/room/simpleWb/simpleWb.ts";

/**
 * `uid` is our stable cross-tab identity for every object. Registering it as a
 * fabric custom property means `toObject()` includes it automatically and
 * `fromObject()` restores it, so serialization round-trips without extra work.
 */
FabricObject.customProperties = ['uid']

/** Anything with a uid — every object we put on the canvas. */
export type Tracked = FabricObject & { uid: string }

export function isTracked(obj: FabricObject | undefined | null): obj is Tracked {
  return !!obj && typeof (obj as Tracked).uid === 'string'
}

/**
 * Fabric's constructors don't know about our `uid` custom property, so a freshly
 * constructed shape is structurally a plain FabricObject even though we passed a
 * uid in. This narrows it back without losing the concrete subclass.
 */
export function asTracked<T extends FabricObject>(obj: T): T & Tracked {
  return obj as T & Tracked
}

export function serialize(obj: FabricObject): SerializedObject {
  return obj.toObject() as SerializedObject
}

export function serializeAll(objects: FabricObject[]): SerializedObject[] {
  return objects.map(serialize)
}

/**
 * Rebuild fabric objects from serialized data. Unknown/corrupt entries are
 * dropped rather than rejecting the whole batch, so a single bad object in an
 * imported file can never wipe out an import.
 */
export async function deserialize(objects: SerializedObject[]): Promise<Tracked[]> {
  if (!objects.length) return []
  const revived = await util.enlivenObjects<FabricObject>(objects, {
    reviver: (serialized, _instance, error) => {
      if (error) console.warn('[whiteboard] skipped malformed object', serialized, error)
    }
  })
  return revived.filter(isTracked)
}

/**
 * Properties we sync for a "modify" operation. Deliberately explicit: syncing
 * the whole serialized object on every drag frame would be wasteful, and syncing
 * derived/cache properties would fight fabric's internal state.
 */
export const SYNCED_PROPS = [
  'left',
  'top',
  'scaleX',
  'scaleY',
  'angle',
  'flipX',
  'flipY',
  'skewX',
  'skewY',
  'width',
  'height',
  'rx',
  'ry',
  'x1',
  'y1',
  'x2',
  'y2',
  'radius',
  'stroke',
  'strokeWidth',
  'strokeDashArray',
  'strokeLineCap',
  'strokeLineJoin',
  'fill',
  'opacity',
  'visible',
  'text',
  'fontSize',
  'fontFamily',
  'fontWeight',
  'fontStyle',
  'textAlign',
  'underline',
  'linethrough',
  'lineHeight',
  'charSpacing',
  'path'
] as const

/** Snapshot only the synced props of an object (used to diff before/after edits). */
export function snapshotProps(obj: FabricObject): Record<string, unknown> {
  const raw = obj.toObject() as Record<string, unknown>
  const out: Record<string, unknown> = {}
  for (const key of SYNCED_PROPS) {
    if (key in raw) out[key] = raw[key]
  }
  //ggggg
  const o = obj as any
  //console.error(o)
  if(o.group) {
    out['top'] = o.group.top + (obj.top *  o.group.scaleY)
    out['left'] = o.group.left + (obj.left *  o.group.scaleX)
    out['scaleX'] = o.group.scaleX * obj.scaleX
    out['scaleY'] = o.group.scaleY  * obj.scaleY
    //
    // if(o.group.angle!=0){
    //   simpleWb.wb.setTool('pan')
    //   console.log(o.group.angle ,  o.ry ,  o.rx)
    //   out['angle'] = o.group.angle
    //   out['top'] = o.group.top + obj.top  + o.ry
    //   out['left'] = o.group.left + obj.left  + o.rx
    // }
    // const  list = obj.group?._objects


  }
  console.log('snapshotProps: ' , out)
  return out
}

function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, i) => sameValue(v, b[i]))
  }
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    return JSON.stringify(a) === JSON.stringify(b)
  }
  return false
}

/** Return only the keys of `next` whose value differs from `prev`. */
export function diffProps(
  prev: Record<string, unknown>,
  next: Record<string, unknown>
): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const key of Object.keys(next)) {
    if (!sameValue(prev[key], next[key])) out[key] = next[key]
  }
  return out
}
