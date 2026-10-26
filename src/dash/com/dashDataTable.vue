<script setup lang="ts">
/**
 * Dashboard list table.
 *
 * Wraps Nuxt UI's `UTable` + `UPagination` to provide the behaviour the
 * dashboard used to get from PrimeVue's `DataTable` / `Column` / `Paginator`:
 * a title + CSV export header, server-side sortable column headers and a pager
 * with a page-size selector.
 *
 * Cell slots are forwarded straight through, so callers keep using
 * `#<columnId>-cell` exactly like they used PrimeVue's `<Column #body>`.
 */
import { computed, toRef } from 'vue'
import { piIcon } from 'src/ui/icons'
import { useLocalStore } from 'src/stores/localStore'
import { useDashTable, type DashColumn, type DashPagination } from 'src/dash/dashTable'

const props = withDefaults(
  defineProps<{
    rows: any[]
    cols: DashColumn[]
    /** Already-translated table title. */
    title?: string
    loading?: boolean
    /** Set to false for tables that load every row at once. */
    paginate?: boolean
    /** Server-side pagination + sorting state. */
    pagination?: DashPagination
    exportFileName?: string
  }>(),
  {
    title: '',
    loading: false,
    paginate: true,
    exportFileName: 'export',
  },
)

const emit = defineEmits<{ (e: 'fetch'): void }>()

const t = useLocalStore().get
const exportIcon = piIcon('external-link')

const rows = toRef(props, 'rows')
const cols = toRef(props, 'cols')
// Tables that load everything at once still need a state object for the shared
// helper, they simply never render the pager.
const pagination = computed(() => props.pagination ?? { sortBy: '', sortDir: -1, page: 0, rowsPerPage: rows.value.length || 10, rowsNumber: rows.value.length })

const {
  columns,
  currentPage,
  rowsPerPageOptions,
  exportCSV,
  setRowsPerPage,
  sortIcon,
  toggleSort,
} = useDashTable(rows, pagination as any, cols, () => emit('fetch'))

// Pre-compute the header slot name: dynamic slot names only accept simple
// expressions, so `col.id ?? col.field` cannot be inlined in the template.
const sortableCols = computed(() =>
  cols.value
    .filter(col => col.sortable && col.field)
    .map(col => ({
      key: col.id ?? col.field!,
      slotName: `${col.id ?? col.field}-header`,
      header: col.header,
      field: col.field!,
    })),
)
</script>

<template>
  <div style="padding: 10px">
    <div class="tablePageHeder pb-4">
      <div class="p-4 font-light text-lg">{{ title }}</div>
      <UButton size="sm" color="neutral" variant="subtle" :icon="exportIcon" label="Export" @click="exportCSV(exportFileName)" />
    </div>

    <UTable
        :data="rows"
        :columns="columns"
        :loading="loading"
        :ui="{ base: 'min-w-[50rem]' }"
    >
      <!-- Server-side sorting: the header is a button that refetches. -->
      <template v-for="col in sortableCols" :key="col.key" #[col.slotName]>
        <UButton
            color="neutral"
            variant="ghost"
            size="sm"
            :label="col.header"
            :trailing-icon="sortIcon(col.field)"
            class="-mx-2.5"
            @click="toggleSort(col.field)"
        />
      </template>

      <!-- Forward every cell slot the caller declared. -->
      <template v-for="(_, name) in $slots" :key="name" #[name]="slotProps">
        <slot :name="name" v-bind="slotProps ?? {}" />
      </template>
    </UTable>

    <div v-if="paginate && props.pagination" class="card flex flex-wrap items-center   gap-3 py-4">
      <UPagination
          v-model:page="currentPage"
          :items-per-page="props.pagination.rowsPerPage"
          :total="props.pagination.rowsNumber"
          :sibling-count="1"
          show-edges
      />
      <USelect
          :model-value="props.pagination.rowsPerPage"
          :items="rowsPerPageOptions"
          class="w-20"
          :aria-label="t('rowsPerPage') || 'rows per page'"
          @update:model-value="setRowsPerPage(Number($event))"
      />
    </div>
  </div>
</template>

<style >
td{
  overflow: hidden!important;
}
</style>
