import { onBeforeUnmount, onMounted } from 'vue'
import type { ToolId } from '@/room/simpleWb/types'
import type { Whiteboard } from '@/room/simpleWb/core/whiteboard'
import {useSimpleWbStore} from "@/room/simpleWb/simpleWbStore.ts";

const TOOL_KEYS: Record<string, ToolId> = {
  v: 'select',
  h: 'pan',
  p: 'freehand',
  b: 'brush',
  l: 'line',
  r: 'rect',
  o: 'ellipse',
  t: 'text',
  e: 'eraser'
}

/** Bracket keys in both their unshifted and shifted forms. */
const BRACKET_KEYS: Record<string, 'up' | 'down'> = {
  ']': 'up',
  '}': 'up',
  '[': 'down',
  '{': 'down'
}

export interface KeyboardActions {
  setTool: (tool: ToolId) => void
  toggleTheme: () => void
}

/**
 * Global shortcuts. Deliberately inert while the user is typing — both in a
 * fabric text object and in any DOM input — so single-letter tool keys can't
 * hijack text entry.
 */
export function useKeyboard(getBoard: () => Whiteboard | null, actions: KeyboardActions) {
  /** True when a space-drag pan override is active. */
  let spaceHeld = false
  let toolBeforeSpace: ToolId | null = null

  function isTyping(board: Whiteboard | null): boolean {
    const el = document.activeElement
    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return true
    if (el instanceof HTMLElement && el.isContentEditable) return true
    // Fabric's IText editing happens on a hidden textarea, but check explicitly
    // in case focus has not landed there yet.
    const active = board?.canvas.getActiveObject()
    return !!active && 'isEditing' in active && !!(active as { isEditing?: boolean }).isEditing
  }

  function onKeyDown(e: KeyboardEvent): void {
    if(useSimpleWbStore().getReadOnly){
      console.log('onKeyDown')
      return;
    }
    const board = getBoard()
    if (!board || isTyping(board)) return

    const mod = e.ctrlKey || e.metaKey
    const key = e.key.toLowerCase()

    if (mod && key === 'z') {
      e.preventDefault()
      void (e.shiftKey ? board.redo() : board.undo())
      return
    }
    if (mod && key === 'y') {
      e.preventDefault()
      void board.redo()
      return
    }
    if (mod && key === 'a') {
      e.preventDefault()
      board.selectAll()
      return
    }
    if (mod && key === 'd') {
      e.preventDefault()
      void board.duplicateSelection()
      return
    }
    if (mod && (key === '=' || key === '+')) {
      e.preventDefault()
      board.zoomBy(1.2)
      return
    }
    if (mod && key === '-') {
      e.preventDefault()
      board.zoomBy(1 / 1.2)
      return
    }
    if (mod && key === '0') {
      e.preventDefault()
      board.resetViewport()
      return
    }
    // Layer order, matching the bracket convention used by design tools.
    // Shift rewrites the printed character on most layouts ("]" -> "}"), so both
    // forms are accepted rather than reading e.code, which is layout-dependent
    // in the other direction.
    if (mod && BRACKET_KEYS[key]) {
      e.preventDefault()
      const forward = BRACKET_KEYS[key] === 'up'
      void board.moveSelection(
        e.shiftKey ? (forward ? 'front' : 'back') : forward ? 'forward' : 'backward'
      )
      return
    }
    if (mod) return

    if (key === 'delete' || key === 'backspace') {
      e.preventDefault()
      void board.deleteSelection()
      return
    }
    if (key === 'escape') {
      board.abortGesture()
      board.canvas.discardActiveObject()
      board.canvas.requestRenderAll()
      return
    }
    if (key === ' ' && !spaceHeld) {
      // Hold space to pan, like every other canvas app.
      spaceHeld = true
      toolBeforeSpace = board.tool
      actions.setTool('pan')
      e.preventDefault()
      return
    }
    if (key === 'd' && e.shiftKey) {
      actions.toggleTheme()
      return
    }
    const tool = TOOL_KEYS[key]
    if (tool) {
      e.preventDefault()
      actions.setTool(tool)
    }
  }

  function onKeyUp(e: KeyboardEvent): void {
    if (e.key !== ' ' || !spaceHeld) return
    spaceHeld = false
    if (toolBeforeSpace) actions.setTool(toolBeforeSpace)
    toolBeforeSpace = null
  }

  /** Releasing space outside the window would otherwise leave us stuck panning. */
  function onBlur(): void {
    if (!spaceHeld) return
    spaceHeld = false
    if (toolBeforeSpace) actions.setTool(toolBeforeSpace)
    toolBeforeSpace = null
  }

  onMounted(() => {
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('keydown', onKeyDown)
    window.removeEventListener('keyup', onKeyUp)
    window.removeEventListener('blur', onBlur)
  })
}
