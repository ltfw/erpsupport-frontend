import React, { useEffect, useMemo, useState } from 'react'
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table'
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ChevronsUpDown,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

/*
 * Report table on TanStack Table + shadcn Table.
 *
 * Takes the react-data-table-component API the pages were written for, so they keep working:
 *   columns: [{ name, selector(row, i), cell(row, i, column, id), format(row, i), sortable,
 *               width, right, center, wrap, ignoreRowClick }]
 *   props:   data, title, dense, striped, highlightOnHover, progressPending, noDataComponent,
 *            pagination, paginationServer, paginationTotalRows, paginationPerPage,
 *            paginationRowsPerPageOptions, paginationDefaultPage, onChangePage(page, total),
 *            onChangeRowsPerPage(perPage, page), expandableRows, expandableRowsComponent,
 *            expandOnRowClicked, onRowClicked(row, event)
 * Sorting is on the rows in hand (the current page with server pagination), as before.
 */

const ROWS_PER_PAGE_OPTIONS = [10, 15, 20, 25, 30]
const SKELETON_ROWS = 5

const toSortable = (value) => {
  if (value == null || value === '') return null
  if (typeof value === 'number') return value
  if (value instanceof Date) return value.getTime()
  if (React.isValidElement(value)) return null
  return String(value)
}

// Nulls last; numbers by value; text in natural order ("A2" before "A10")
const compareValues = (rowA, rowB, columnId) => {
  const a = toSortable(rowA.getValue(columnId))
  const b = toSortable(rowB.getValue(columnId))
  if (a === null || b === null) return a === b ? 0 : a === null ? 1 : -1
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return String(a).localeCompare(String(b), 'id', { numeric: true, sensitivity: 'base' })
}

const alignClass = (col) => (col.right ? 'text-right' : col.center ? 'text-center' : 'text-left')

const toColumnDefs = (columns) =>
  columns.map((col, index) => {
    const id = col.id != null ? String(col.id) : `col-${index}`
    return {
      id,
      header: col.name,
      accessorFn: col.selector ? (row, rowIndex) => col.selector(row, rowIndex) : undefined,
      enableSorting: Boolean(col.sortable && col.selector),
      sortingFn: compareValues,
      meta: { source: col },
    }
  })

// index is the row's place on screen (after sorting), as react-data-table-component passed it,
// so "No" columns built from it stay 1, 2, 3...
const renderCell = (col, row, index, id) => {
  if (col.cell) return col.cell(row, index, col, id)
  if (col.format) return col.format(row, index)
  return col.selector ? col.selector(row, index) : null
}

const sizeStyle = (col) =>
  col?.width ? { width: col.width, minWidth: col.minWidth || col.width } : undefined

const SortIcon = ({ sorted }) => {
  if (sorted === 'asc') return <ArrowUp aria-hidden="true" data-icon="inline-end" />
  if (sorted === 'desc') return <ArrowDown aria-hidden="true" data-icon="inline-end" />
  return <ChevronsUpDown aria-hidden="true" data-icon="inline-end" className="opacity-50" />
}

const Pagination = ({ id, page, pageCount, perPage, total, options, onPage, onPerPage }) => {
  const from = total === 0 ? 0 : (page - 1) * perPage + 1
  const to = Math.min(page * perPage, total)
  const fmt = (n) => n.toLocaleString('id-ID')
  const first = page <= 1
  const last = page >= pageCount
  const nav = [
    { label: 'Halaman pertama', icon: ChevronsLeft, target: 1, disabled: first },
    { label: 'Halaman sebelumnya', icon: ChevronLeft, target: page - 1, disabled: first },
    { label: 'Halaman berikutnya', icon: ChevronRight, target: page + 1, disabled: last },
    { label: 'Halaman terakhir', icon: ChevronsRight, target: pageCount, disabled: last },
  ]

  return (
    <>
      <Separator />
      <div className="flex flex-wrap items-center justify-end gap-x-6 gap-y-2 px-3 py-2.5 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <span id={`${id}-per-page`}>Baris per halaman</span>
          <Select value={String(perPage)} onValueChange={(value) => onPerPage(Number(value))}>
            <SelectTrigger size="sm" className="w-[4.5rem]" aria-labelledby={`${id}-per-page`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              <SelectGroup>
                {options.map((option) => (
                  <SelectItem key={option} value={String(option)}>
                    {option}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
        <span aria-live="polite" className="tabular-nums">
          {fmt(from)}–{fmt(to)} dari {fmt(total)}
        </span>
        <div className="flex items-center gap-1">
          {nav.map(({ label, icon: Icon, target, disabled }) => (
            <Button
              key={label}
              variant="outline"
              size="icon-sm"
              aria-label={label}
              title={label}
              disabled={disabled}
              onClick={() => onPage(target)}
            >
              <Icon aria-hidden="true" />
            </Button>
          ))}
        </div>
      </div>
    </>
  )
}

function DataTableBase({
  columns = [],
  column,
  data = [],
  title,
  dense = false,
  striped = false,
  highlightOnHover = true,
  progressPending = false,
  noDataComponent = 'Tidak ada data untuk ditampilkan.',
  pagination = true,
  paginationServer = false,
  paginationTotalRows,
  paginationPerPage = 10,
  paginationRowsPerPageOptions = ROWS_PER_PAGE_OPTIONS,
  paginationDefaultPage = 1,
  onChangePage,
  onChangeRowsPerPage,
  expandableRows = false,
  expandableRowsComponent: ExpandedComponent,
  expandOnRowClicked = false,
  onRowClicked,
  className,
}) {
  const id = React.useId()
  // Older pages pass `column`, as the previous wrapper took it
  const sourceColumns = column || columns
  const columnDefs = useMemo(() => toColumnDefs(sourceColumns), [sourceColumns])

  const [sorting, setSorting] = useState([])
  const [expanded, setExpanded] = useState({})
  const [page, setPage] = useState(paginationDefaultPage)
  const [perPage, setPerPage] = useState(paginationPerPage)

  const rows = Array.isArray(data) ? data : []
  const total = paginationServer ? paginationTotalRows || 0 : rows.length
  const pageCount = Math.max(1, Math.ceil(total / perPage))

  // Fewer rows than before (new filter or search): stay on a page that exists
  useEffect(() => {
    if (page > pageCount) setPage(pageCount)
  }, [page, pageCount])

  // New rows from the server: close rows opened on the previous set
  useEffect(() => {
    setExpanded({})
  }, [data])

  const clientPaging = pagination && !paginationServer
  const table = useReactTable({
    data: rows,
    columns: columnDefs,
    state: {
      sorting,
      ...(clientPaging && { pagination: { pageIndex: page - 1, pageSize: perPage } }),
    },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    ...(clientPaging && { getPaginationRowModel: getPaginationRowModel() }),
    manualPagination: !clientPaging,
    autoResetPageIndex: false,
  })

  const changePage = (next) => {
    const target = Math.min(Math.max(1, next), pageCount)
    if (target === page) return
    setPage(target)
    onChangePage?.(target, total)
  }

  const changePerPage = (next) => {
    const target = Math.min(page, Math.max(1, Math.ceil(total / next)))
    setPerPage(next)
    setPage(target)
    onChangeRowsPerPage?.(next, target)
  }

  const toggleExpanded = (rowId) => setExpanded((prev) => ({ ...prev, [rowId]: !prev[rowId] }))

  const visibleRows = table.getRowModel().rows
  const colSpan = columnDefs.length + (expandableRows ? 1 : 0)
  const cellPad = dense ? 'px-3 py-1.5' : 'px-3 py-2.5'
  const hasRows = visibleRows.length > 0
  const clickable = (expandableRows && expandOnRowClicked) || Boolean(onRowClicked)

  return (
    <div data-slot="data-table" className={cn('flex flex-col gap-3', className)}>
      {title && <h3 className="text-base font-semibold text-foreground">{title}</h3>}
      <div
        className="relative overflow-hidden rounded-lg border bg-card text-card-foreground"
        aria-busy={progressPending || undefined}
      >
        <Table>
          <TableHeader className="bg-muted/60">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="hover:bg-transparent">
                {expandableRows && (
                  <TableHead className="w-10 px-2">
                    <span className="sr-only">Rincian</span>
                  </TableHead>
                )}
                {headerGroup.headers.map((header) => {
                  const col = header.column.columnDef.meta.source
                  const sorted = header.column.getIsSorted()
                  const label = flexRender(header.column.columnDef.header, header.getContext())
                  return (
                    <TableHead
                      key={header.id}
                      style={sizeStyle(col)}
                      aria-sort={
                        sorted === 'asc'
                          ? 'ascending'
                          : sorted === 'desc'
                            ? 'descending'
                            : undefined
                      }
                      className={cn(
                        'h-10 px-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase',
                        alignClass(col),
                      )}
                    >
                      {header.column.getCanSort() ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={header.column.getToggleSortingHandler()}
                          className={cn(
                            '-mx-2.5 h-8 text-xs font-semibold tracking-wide uppercase',
                            col.right && 'flex-row-reverse',
                            !sorted && 'text-muted-foreground',
                          )}
                        >
                          {label}
                          <SortIcon sorted={sorted} />
                        </Button>
                      ) : (
                        label
                      )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody className={cn(progressPending && hasRows && 'opacity-50')}>
            {progressPending &&
              !hasRows &&
              Array.from({ length: SKELETON_ROWS }, (_, i) => (
                <TableRow key={`skeleton-${i}`} className="hover:bg-transparent">
                  <TableCell colSpan={colSpan} className={cellPad}>
                    <Skeleton className="h-5 w-full" />
                  </TableCell>
                </TableRow>
              ))}
            {!progressPending && !hasRows && (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={colSpan} className="whitespace-normal">
                  {typeof noDataComponent === 'string' ? (
                    <Empty className="border-0 p-6">
                      <EmptyHeader>
                        <EmptyTitle>{noDataComponent}</EmptyTitle>
                      </EmptyHeader>
                    </Empty>
                  ) : (
                    noDataComponent
                  )}
                </TableCell>
              </TableRow>
            )}
            {visibleRows.map((row, rowIndex) => {
              const isOpen = Boolean(expanded[row.id])
              return (
                <React.Fragment key={row.id}>
                  <TableRow
                    data-state={isOpen ? 'open' : undefined}
                    onClick={
                      clickable
                        ? (event) => {
                            if (event.target.closest('[data-ignore-row-click]')) return
                            if (expandableRows && expandOnRowClicked) toggleExpanded(row.id)
                            onRowClicked?.(row.original, event)
                          }
                        : undefined
                    }
                    className={cn(
                      !highlightOnHover && 'hover:bg-transparent',
                      striped && rowIndex % 2 === 1 && 'bg-muted/40',
                      clickable && 'cursor-pointer',
                    )}
                  >
                    {expandableRows && (
                      <TableCell className="w-10 px-2 py-1" data-ignore-row-click="">
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          aria-expanded={isOpen}
                          aria-label={isOpen ? 'Tutup rincian' : 'Lihat rincian'}
                          onClick={() => toggleExpanded(row.id)}
                        >
                          <ChevronRight
                            aria-hidden="true"
                            className={cn(
                              'transition-transform motion-reduce:transition-none',
                              isOpen && 'rotate-90',
                            )}
                          />
                        </Button>
                      </TableCell>
                    )}
                    {row.getVisibleCells().map((cell) => {
                      const col = cell.column.columnDef.meta.source
                      return (
                        <TableCell
                          key={cell.id}
                          style={sizeStyle(col)}
                          data-ignore-row-click={col.ignoreRowClick ? '' : undefined}
                          className={cn(
                            cellPad,
                            alignClass(col),
                            col.right && 'tabular-nums',
                            col.wrap ? 'whitespace-normal break-words' : 'whitespace-nowrap',
                          )}
                        >
                          {col.wrap && !col.width ? (
                            // One line up to 16rem, then wrap: short values don't get squeezed
                            <div className="w-max max-w-64">
                              {renderCell(col, row.original, rowIndex, cell.column.id)}
                            </div>
                          ) : (
                            renderCell(col, row.original, rowIndex, cell.column.id)
                          )}
                        </TableCell>
                      )
                    })}
                  </TableRow>
                  {expandableRows && isOpen && ExpandedComponent && (
                    <TableRow className="bg-muted/30 hover:bg-muted/30">
                      <TableCell colSpan={colSpan} className="px-4 py-3 whitespace-normal">
                        <ExpandedComponent data={row.original} />
                      </TableCell>
                    </TableRow>
                  )}
                </React.Fragment>
              )
            })}
          </TableBody>
        </Table>
        {progressPending && hasRows && (
          <div className="absolute inset-0 flex items-center justify-center">
            <Badge variant="outline" className="bg-background shadow-sm">
              <Spinner data-icon="inline-start" />
              Memuat data…
            </Badge>
          </div>
        )}
        {progressPending && !hasRows && <span className="sr-only">Memuat data…</span>}
        {pagination && (
          <Pagination
            id={id}
            page={page}
            pageCount={pageCount}
            perPage={perPage}
            total={total}
            options={paginationRowsPerPageOptions}
            onPage={changePage}
            onPerPage={changePerPage}
          />
        )}
      </div>
    </div>
  )
}

export default DataTableBase
