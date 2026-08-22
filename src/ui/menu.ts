/**
 * Helpers that adapt the *legacy* menu model that used to be fed to PrimeVue's
 * `Menu` / `TieredMenu` components to the item shape expected by Nuxt UI's
 * `UDropdownMenu`.
 *
 * Legacy item shape:
 *   { label, icon: 'pi pi-user', command: () => {}, items: [...], separator: true, badge, disabled }
 *
 * Nuxt UI item shape:
 *   { label, icon, onSelect: () => {}, children: [...], type: 'label' | 'separator', ... }
 */
import type { DropdownMenuItem } from '@nuxt/ui'
import { piIcon } from 'src/ui/icons'

export interface LegacyMenuItem {
  label?: string
  icon?: any
  command?: (event?: any) => void
  items?: LegacyMenuItem[]
  separator?: boolean
  badge?: string | number
  disabled?: boolean
  visible?: boolean
  class?: string
  key?: string
  [key: string]: any
}

function resolveIcon(icon: any) {
  if (!icon) return undefined
  if (typeof icon === 'string') return piIcon(icon) ?? icon
  return icon
}

function mapOne(item: LegacyMenuItem): DropdownMenuItem {
  const mapped: Record<string, any> = { ...item }
  delete mapped.command
  delete mapped.items
  delete mapped.separator
  delete mapped.visible

  mapped.icon = resolveIcon(item.icon)
  if (item.command) {
    mapped.onSelect = (event: Event) => item.command?.(event)
  }
  if (item.items?.length) {
    mapped.children = item.items.filter(i => i.visible !== false).map(mapOne)
  }
  return mapped as DropdownMenuItem
}

/**
 * Convert a legacy `Menu` model (flat list, where nested `items` used to be
 * rendered as *groups* with a heading) into grouped Nuxt UI items.
 */
export function legacyMenuItems(model?: LegacyMenuItem[] | null): DropdownMenuItem[][] {
  if (!model?.length) return []
  const groups: DropdownMenuItem[][] = []
  let current: DropdownMenuItem[] = []

  for (const item of model) {
    if (!item || item.visible === false) continue
    if (item.separator) {
      if (current.length) {
        groups.push(current)
        current = []
      }
      continue
    }
    if (item.items?.length) {
      if (current.length) {
        groups.push(current)
        current = []
      }
      const group: DropdownMenuItem[] = []
      if (item.label) {
        group.push({ label: item.label, type: 'label' } as DropdownMenuItem)
      }
      group.push(...item.items.filter(i => i.visible !== false).map(mapOne))
      groups.push(group)
      continue
    }
    current.push(mapOne(item))
  }
  if (current.length) groups.push(current)
  return groups
}

/**
 * Convert a legacy `TieredMenu` model, where nested `items` are real submenus.
 */
export function legacyTieredItems(model?: LegacyMenuItem[] | null): DropdownMenuItem[][] {
  if (!model?.length) return []
  const groups: DropdownMenuItem[][] = []
  let current: DropdownMenuItem[] = []
  for (const item of model) {
    if (!item || item.visible === false) continue
    if (item.separator) {
      if (current.length) {
        groups.push(current)
        current = []
      }
      continue
    }
    current.push(mapOne(item))
  }
  if (current.length) groups.push(current)
  return groups
}
