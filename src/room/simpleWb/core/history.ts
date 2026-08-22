import type { DocOp, HistoryEntry } from '@/room/simpleWb/types'
import { uid } from './ids'

/**
 * A shared, linear undo stack.
 *
 * Every tab keeps an identical copy of the stack. A local undo/redo mutates the
 * stack *and* broadcasts the resulting ops, so peers apply the same document
 * change and advance their own pointer in lockstep. This keeps undo/redo global
 * (Miro-style "undo the last thing that happened on the board") rather than
 * per-tab, which is what "sync undo/redo" implies.
 */
export class History {
  private entries: HistoryEntry[] = []
  /** Index of the next entry to redo; everything below it has been applied. */
  private cursor = 0
  private limit: number
  private listeners = new Set<() => void>()

  constructor(limit = 200) {
    this.limit = limit
  }

  get canUndo(): boolean {
    return this.cursor > 0
  }

  get canRedo(): boolean {
    return this.cursor < this.entries.length
  }

  get undoLabel(): string | null {
    return this.canUndo ? this.entries[this.cursor - 1].label : null
  }

  get redoLabel(): string | null {
    return this.canRedo ? this.entries[this.cursor].label : null
  }

  get depth(): number {
    return this.entries.length
  }

  onChange(fn: () => void): () => void {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  private emit(): void {
    for (const fn of this.listeners) fn()
  }

  /** Build (but do not push) an entry. */
  static entry(
    label: string,
    author: string,
    redo: DocOp[],
    undo: DocOp[]
  ): HistoryEntry {
    return { id: uid('h'), label, author, redo, undo }
  }

  /**
   * Push a committed entry, discarding any redo branch. Used both for local
   * commits and for entries received from peers, so all tabs converge on the
   * same stack in message order.
   */
  push(entry: HistoryEntry): void {
    if (this.cursor < this.entries.length) this.entries.length = this.cursor
    this.entries.push(entry)
    if (this.entries.length > this.limit) this.entries.shift()
    this.cursor = this.entries.length
    this.emit()
  }

  /** Step back locally, returning the ops to apply and the entry that moved. */
  undo(): { entry: HistoryEntry; ops: DocOp[] } | null {
    if (!this.canUndo) return null
    const entry = this.entries[--this.cursor]
    this.emit()
    return { entry, ops: entry.undo }
  }

  redo(): { entry: HistoryEntry; ops: DocOp[] } | null {
    if (!this.canRedo) return null
    const entry = this.entries[this.cursor++]
    this.emit()
    return { entry, ops: entry.redo }
  }

  /**
   * Move the cursor in response to a peer's undo/redo. We locate the entry by
   * id instead of blindly stepping so that a dropped/reordered message can't
   * desynchronise the pointer.
   */
  acknowledgeRemote(direction: 'undo' | 'redo', entryId: string): void {
    const index = this.entries.findIndex((e) => e.id === entryId)
    if (index === -1) return
    this.cursor = direction === 'undo' ? index : index + 1
    this.emit()
  }

  /** Wipe history (import / clear board). */
  reset(): void {
    this.entries = []
    this.cursor = 0
    this.emit()
  }
}
