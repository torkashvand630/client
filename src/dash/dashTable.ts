/**
 * Helpers shared by every dashboard list view.
 *
 * The dashboard tables used to be built with PrimeVue's `DataTable` / `Column`
 * / `Paginator` trio, which provided three things out of the box that Nuxt UI's
 * `UTable` + `UPagination` do not:
 *
 *  1. `sortable` column headers that emit a `@sort` event with
 *     `{ sortField, sortOrder }` — the dashboard sorts *server side*, so the
 *     click must be translated into a request, not into a client-side reorder.
 *  2. `exportCSV()` on the table instance.
 *  3. A `rowsPerPageOptions` dropdown next to the pager.
 *
 * This module re-implements those three pieces once so the individual list
 * components stay as small as they were before the migration.
 */
import { computed, ref, type Ref } from 'vue'
import type { TableColumn } from '@nuxt/ui'
import { icons } from 'src/ui/icons'

/** Server-side pagination + sorting state, mirroring the legacy shape. */
export interface DashPagination {
  sortBy: string
  /** `1` ascending, `-1` descending — same convention PrimeVue used. */
  sortDir: number
  /** Zero based, like PrimeVue's paginator page. */
  page: number
  rowsPerPage: number
  rowsNumber: number
}

export function createPagination(sortBy = '', rowsPerPage = 10): DashPagination {
  return {
    sortBy,
    sortDir: -1,
    page: 0,
    rowsPerPage,
    rowsNumber: 1,
  }
}

/** Column descriptor used by `useDashTable`, close to the old `<Column>` props. */
export interface DashColumn {
  /** Row property to read; omit for action-only columns. */
  field?: string
  /** Slot / column id — defaults to `field`. */
  id?: string
  /** Already translated header text. */
  header: string
  sortable?: boolean
  /** Extra classes for the `<td>` cells. */
  cellClass?: string
  /** Extra classes for the `<th>` cell. */
  headerClass?: string
}

const sortAscIcon = icons.sortAsc
const sortDescIcon = icons.sortDesc
const sortNoneIcon = icons.sortNone

/** Page-size choices rendered next to the pager (was `rowsPerPageOptions`). */
export const rowsPerPageOptions = [3, 7, 10, 15, 20, 30]

/**
 * Build everything a dashboard list view needs to render a `UTable` with
 * server-side sorting plus a `UPagination` footer.
 *
 * @param rows        the currently loaded page of rows
 * @param pagination  reactive pagination/sorting state (mutated on interaction)
 * @param cols        column descriptors
 * @param fetch       called after any sort/page/page-size change
 */
export function useDashTable(
  rows: Ref<any[]>,
  pagination: Ref<DashPagination>,
  cols: Ref<DashColumn[]> | (() => DashColumn[]),
  fetch: () => void,
) {
  const columnList = computed(() => (typeof cols === 'function' ? cols() : cols.value))

  /**
   * Sorting is delegated to the server, so the header is a plain button that
   * flips `sortBy` / `sortDir` and refetches from page 1.
   */
  function toggleSort(field?: string) {
    if (!field) return
    const p = pagination.value
    if (p.sortBy === field) {
      p.sortDir = p.sortDir > 0 ? -1 : 1
    } else {
      p.sortBy = field
      p.sortDir = -1
    }
    p.page = 0
    fetch()
  }

  function sortIcon(field?: string) {
    if (!field) return undefined
    if (pagination.value.sortBy !== field) return sortNoneIcon
    return pagination.value.sortDir > 0 ? sortAscIcon : sortDescIcon
  }

  const columns = computed<TableColumn<any>[]>(() =>
    columnList.value.map((col) => {
      const column: TableColumn<any> = {
        id: col.id ?? col.field,
        header: col.header,
      }
      if (col.field) column.accessorKey = col.field
      if (col.cellClass || col.headerClass) {
        column.meta = {
          class: {
            ...(col.cellClass ? { td: col.cellClass } : {}),
            ...(col.headerClass ? { th: col.headerClass } : {}),
          },
        }
      }
      return column
    }),
  )

  /** `1`-based page for `UPagination`, which counts from one. */
  const currentPage = computed({
    get: () => pagination.value.page + 1,
    set: (value: number) => {
      pagination.value.page = Math.max(0, value - 1)
      fetch()
    },
  })

  function setRowsPerPage(value: number) {
    pagination.value.rowsPerPage = Number(value)
    pagination.value.page = 0
    fetch()
  }

  /** Client-side CSV export, replacing `DataTable.exportCSV()`. */
  function exportCSV(fileName = 'export') {
    const exportable = columnList.value.filter(col => !!col.field)
    const escape = (value: any) => {
      const text = value === null || value === undefined ? '' : String(value)
      return `"${text.replace(/"/g, '""')}"`
    }
    const lines = [
      exportable.map(col => escape(col.header)).join(','),
      ...rows.value.map(row => exportable.map(col => escape(row?.[col.field!])).join(',')),
    ]
    const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${fileName}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return {
    columns,
    columnList,
    currentPage,
    rowsPerPageOptions,
    exportCSV,
    setRowsPerPage,
    sortIcon,
    toggleSort,
  }
}
