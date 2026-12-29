import React, { useEffect, useId, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, CircleAlert, Search } from 'lucide-react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'

/*
 * Picker button + dialog for choosing several codes from a paged, searchable server list.
 * Used by CabangSelector, SupplierSelector and BarangSelector; each supplies its own fetch.
 *
 *   noun          'Cabang' -> "Pilih Cabang", "3 Cabang dipilih"
 *   columns       [{ key, label }]; the first one is the code shown in bold
 *   rowKey        field holding the code that onSelect receives
 *   fetchPage     async ({ page, perPage, search }) => { items, totalPages }
 *   onSelect      called with the chosen codes when the user presses "Pilih"
 *   initialSelected, fullWidth, className
 */

const PER_PAGE_OPTIONS = [
  { value: '10', label: '10' },
  { value: '20', label: '20' },
  { value: '50', label: '50' },
  { value: '10000', label: 'Semua' },
]

// Typing waits this long before asking the server
const SEARCH_DELAY_MS = 300

const MultiSelectDialog = ({
  noun,
  columns,
  rowKey,
  fetchPage,
  onSelect,
  initialSelected = [],
  fullWidth = false,
  className,
}) => {
  const id = useId()
  const [open, setOpen] = useState(false)
  // confirmed: what the page has; draft: ticks in the open dialog, applied on "Pilih"
  const [confirmed, setConfirmed] = useState(initialSelected)
  const [draft, setDraft] = useState(initialSelected)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [items, setItems] = useState([])
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput)
      setPage(1)
    }, SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    if (!open) return undefined
    let cancelled = false
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const result = await fetchPage({ page, perPage, search })
        if (cancelled) return
        setItems(result.items || [])
        setTotalPages(Math.max(1, result.totalPages || 1))
      } catch (err) {
        if (cancelled) return
        console.error(`Gagal memuat daftar ${noun}`, err)
        setError(`Daftar ${noun.toLowerCase()} gagal dimuat. Coba lagi.`)
        setItems([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
    // fetchPage is recreated by the wrappers on every render; the inputs below are what matter
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, page, perPage, search])

  const openDialog = () => {
    setDraft(confirmed)
    setOpen(true)
  }

  const pageCodes = items.map((item) => item[rowKey])
  const selectedOnPage = pageCodes.filter((code) => draft.includes(code)).length
  const allOnPage = pageCodes.length > 0 && selectedOnPage === pageCodes.length
  const headerState = allOnPage ? true : selectedOnPage > 0 ? 'indeterminate' : false

  const togglePage = () => {
    if (allOnPage) setDraft(draft.filter((code) => !pageCodes.includes(code)))
    else setDraft([...draft, ...pageCodes.filter((code) => !draft.includes(code))])
  }

  const toggleItem = (code) =>
    setDraft(draft.includes(code) ? draft.filter((c) => c !== code) : [...draft, code])

  const apply = () => {
    setConfirmed(draft)
    onSelect?.(draft)
    setOpen(false)
  }

  // Short on the button ("Cabang (3)") so it fits narrow filter columns; full for screen readers
  const label = confirmed.length > 0 ? `${noun} (${confirmed.length})` : `Pilih ${noun}`
  const fullLabel =
    confirmed.length > 0 ? `${confirmed.length} ${noun.toLowerCase()} dipilih` : `Pilih ${noun}`

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={openDialog}
        aria-label={fullLabel}
        title={fullLabel}
        className={cn('justify-between', fullWidth ? 'w-full' : 'min-w-40', className)}
      >
        <span className="truncate">{label}</span>
        <ChevronDown aria-hidden="true" data-icon="inline-end" />
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="gap-4 sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Pilih {noun}</DialogTitle>
            <DialogDescription>
              Centang satu atau beberapa {noun.toLowerCase()}, lalu tekan Pilih.
            </DialogDescription>
          </DialogHeader>

          <div className="flex gap-2">
            <InputGroup className="flex-1">
              <InputGroupAddon>
                <Search aria-hidden="true" />
              </InputGroupAddon>
              <InputGroupInput
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={`Cari ${noun.toLowerCase()}…`}
                aria-label={`Cari ${noun.toLowerCase()}`}
              />
            </InputGroup>
            <Select
              value={String(perPage)}
              onValueChange={(value) => {
                setPage(1)
                setPerPage(Number(value))
              }}
            >
              <SelectTrigger className="w-28" aria-label="Jumlah per halaman">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {PER_PAGE_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          <div className="relative max-h-[50vh] overflow-auto rounded-md border">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-muted">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-10 px-3">
                    <Checkbox
                      checked={headerState}
                      onCheckedChange={togglePage}
                      disabled={items.length === 0}
                      aria-label={`Pilih semua ${noun.toLowerCase()} di halaman ini`}
                    />
                  </TableHead>
                  {columns.map((col) => (
                    <TableHead
                      key={col.key}
                      className="px-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                    >
                      {col.label}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody className={cn(loading && items.length > 0 && 'opacity-50')}>
                {items.map((item) => {
                  const code = item[rowKey]
                  const checked = draft.includes(code)
                  const checkId = `${id}-${code}`
                  return (
                    <TableRow
                      key={code}
                      data-state={checked ? 'selected' : undefined}
                      onClick={(e) => {
                        if (e.target.closest('button, label')) return
                        toggleItem(code)
                      }}
                      className="cursor-pointer"
                    >
                      <TableCell className="w-10 px-3 py-2">
                        <Checkbox
                          id={checkId}
                          checked={checked}
                          onCheckedChange={() => toggleItem(code)}
                        />
                      </TableCell>
                      {columns.map((col, index) => (
                        <TableCell
                          key={col.key}
                          className={cn(
                            'px-3 py-2 whitespace-normal',
                            index === 0 && 'font-medium whitespace-nowrap',
                          )}
                        >
                          {index === 0 ? (
                            <label htmlFor={checkId} className="cursor-pointer">
                              {item[col.key]}
                            </label>
                          ) : (
                            item[col.key]
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  )
                })}
                {!loading && items.length === 0 && (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={columns.length + 1} className="whitespace-normal">
                      {error ? (
                        <Alert variant="destructive">
                          <CircleAlert />
                          <AlertDescription>{error}</AlertDescription>
                        </Alert>
                      ) : (
                        <Empty className="border-0 p-6">
                          <EmptyHeader>
                            <EmptyTitle>
                              {search
                                ? `Tidak ada ${noun.toLowerCase()} yang cocok dengan "${search}".`
                                : `Belum ada data ${noun.toLowerCase()}.`}
                            </EmptyTitle>
                          </EmptyHeader>
                        </Empty>
                      )}
                    </TableCell>
                  </TableRow>
                )}
                {loading && items.length === 0 && (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={columns.length + 1} className="h-24">
                      <div className="flex justify-center">
                        <Spinner />
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          <DialogFooter className="items-center gap-3 sm:justify-between">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Halaman sebelumnya"
                disabled={page <= 1 || loading}
                onClick={() => setPage(page - 1)}
              >
                <ChevronLeft aria-hidden="true" />
              </Button>
              <span aria-live="polite" className="min-w-28 text-center tabular-nums">
                Halaman {page} dari {totalPages}
              </span>
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Halaman berikutnya"
                disabled={page >= totalPages || loading}
                onClick={() => setPage(page + 1)}
              >
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground tabular-nums">
                {draft.length} dipilih
              </span>
              {draft.length > 0 && (
                <Button variant="ghost" onClick={() => setDraft([])}>
                  Kosongkan
                </Button>
              )}
              <Button onClick={apply}>Pilih</Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default MultiSelectDialog
