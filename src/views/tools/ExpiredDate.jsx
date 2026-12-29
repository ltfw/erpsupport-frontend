import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, AlertTriangle, CalendarDays, CheckCircle2, Copy, Info } from 'lucide-react'
import axios from 'axios'
import { toast } from 'sonner'
import Pagination from '../../components/Pagination'
import { formatDateToDDMMYYYY } from '../../utils/Date'
import FilterField from '@/components/app/FilterField'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/components/ui/field'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

const ENDPOINT_URL = import.meta.env.VITE_BACKEND_URL
const MIN_SEARCH_LENGTH = 3

const formatEd = (date) => (date ? formatDateToDDMMYYYY(date) : '(kosong)')

const headClass = 'text-xs font-semibold tracking-wide text-muted-foreground uppercase'

const batchKey = (b) => `${b.KodeItem}|${b.BatchNumber}`

const batchTotal = (b) => b.expiredDates.reduce((sum, e) => sum + e.JmlTransaksi, 0)

const ExpiredDate = () => {
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [totalRows, setTotalRows] = useState(0)
  const [perPage, setPerPage] = useState(20)
  const [page, setPage] = useState(1)
  const [reloadToken, setReloadToken] = useState(0)

  const [modalOpen, setModalOpen] = useState(false)
  const [batches, setBatches] = useState([])
  const [batchesTruncated, setBatchesTruncated] = useState(false)
  const [loadingBatches, setLoadingBatches] = useState(false)
  const [selectedBatchKey, setSelectedBatchKey] = useState('')
  const [selectedEd, setSelectedEd] = useState('')
  const [saving, setSaving] = useState(false)

  const [doubleOpen, setDoubleOpen] = useState(false)
  const [doubleRows, setDoubleRows] = useState([])
  const [loadingDouble, setLoadingDouble] = useState(false)

  const canEdit = JSON.parse(localStorage.getItem('user'))?.UserRoleCode === 'ADM'
  const searchReady = debouncedSearch.length >= MIN_SEARCH_LENGTH

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(1)
    }, 400)
    return () => clearTimeout(t)
  }, [search])

  const loadTransactions = useCallback(async () => {
    if (!searchReady) {
      setData([])
      setTotalRows(0)
      return
    }
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({
        search: debouncedSearch,
        page,
        per_page: perPage,
      })
      const response = await axios.get(`${ENDPOINT_URL}tools/expireddate?${params.toString()}`)
      setData(response.data.data)
      setTotalRows(response.data.pagination.total)
    } catch (err) {
      console.error('Error fetching batch transactions:', err)
      setData([])
      setTotalRows(0)
      setError(err.response?.data?.error || 'Gagal memuat data transaksi batch')
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, page, perPage, searchReady])

  useEffect(() => {
    loadTransactions()
  }, [loadTransactions, reloadToken])

  const openModal = async () => {
    setModalOpen(true)
    setBatches([])
    setSelectedBatchKey('')
    setSelectedEd('')
    setLoadingBatches(true)
    try {
      const response = await axios.get(
        `${ENDPOINT_URL}tools/expireddate/batches?search=${encodeURIComponent(debouncedSearch)}`,
      )
      // Batches whose transactions disagree on the expiry date are the ones to fix, so list them first.
      const list = [...response.data.data].sort(
        (a, b) => (b.expiredDates.length > 1) - (a.expiredDates.length > 1),
      )
      setBatches(list)
      setBatchesTruncated(response.data.truncated)
      if (list.length > 0) setSelectedBatchKey(batchKey(list[0]))
    } catch (err) {
      console.error('Error fetching batches:', err)
      toast.error(err.response?.data?.error || 'Gagal memuat daftar batch')
      setModalOpen(false)
    } finally {
      setLoadingBatches(false)
    }
  }

  const openDoubleModal = async () => {
    setDoubleOpen(true)
    setDoubleRows([])
    setLoadingDouble(true)
    try {
      const response = await axios.get(`${ENDPOINT_URL}tools/expireddate/double`)
      setDoubleRows(response.data.data)
    } catch (err) {
      console.error('Error fetching double expired dates:', err)
      toast.error(err.response?.data?.error || 'Gagal memuat data double ED')
      setDoubleOpen(false)
    } finally {
      setLoadingDouble(false)
    }
  }

  const doubleBatchCount = new Set(doubleRows.map(batchKey)).size

  const selectedBatch = batches.find((b) => batchKey(b) === selectedBatchKey)
  const singleEd = selectedBatch?.expiredDates.length === 1
  const changedCount =
    selectedBatch && selectedEd
      ? selectedBatch.expiredDates
          .filter((e) => e.TglExpired !== selectedEd)
          .reduce((sum, e) => sum + e.JmlTransaksi, 0)
      : 0

  const saveEd = async () => {
    setSaving(true)
    try {
      const response = await axios.post(`${ENDPOINT_URL}tools/expireddate/update`, {
        kodeItem: selectedBatch.KodeItem,
        batchNumber: selectedBatch.BatchNumber,
        tglExpired: selectedEd,
      })
      const { batchTransactions, proofOfReceipts, purchaseBills, inventoryTransactions } =
        response.data.updated
      const documents = proofOfReceipts + purchaseBills + inventoryTransactions
      toast.success(
        `ED batch ${selectedBatch.BatchNumber} (${selectedBatch.KodeItem}) berhasil diubah menjadi ${formatEd(selectedEd)}: ${batchTransactions} transaksi batch` +
          (documents > 0 ? ` dan ${documents} baris dokumen sumber` : ''),
      )
      setModalOpen(false)
      setReloadToken((t) => t + 1)
    } catch (err) {
      console.error('Error updating expired date:', err)
      toast.error(
        `Gagal mengubah ED batch ${selectedBatch.BatchNumber}: ${err.response?.data?.error || err.message}`,
      )
    } finally {
      setSaving(false)
    }
  }

  const totalPages = Math.max(1, Math.ceil(totalRows / perPage))

  return (
    <div data-slot="page" className="flex flex-col gap-6">
      <Card>
        <CardHeader className="border-b">
          <CardTitle>Ubah Expired Date</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-12">
            <FilterField
              label="Jumlah baris"
              htmlFor="expired-date-per-page"
              className="lg:col-span-2"
            >
              <Select
                value={String(perPage)}
                onValueChange={(value) => {
                  setPerPage(parseInt(value, 10))
                  setPage(1)
                }}
              >
                <SelectTrigger id="expired-date-per-page" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="20">20</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                    <SelectItem value="100">100</SelectItem>
                    <SelectItem value="1000">All</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </FilterField>
            <FilterField
              label="Cari"
              htmlFor="expired-date-search"
              className={canEdit ? 'lg:col-span-6' : 'lg:col-span-8'}
            >
              <Input
                id="expired-date-search"
                type="text"
                placeholder="Cari kode barang, nama barang, atau batch number..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </FilterField>
            <div className="lg:col-span-2">
              <Button
                variant="outline"
                className="w-full"
                onClick={openDoubleModal}
                disabled={loadingDouble}
              >
                <Copy data-icon="inline-start" aria-hidden="true" className="text-warning" />
                Cek Double ED
              </Button>
            </div>
            {canEdit && (
              <div className="lg:col-span-2">
                <Button
                  variant="destructive"
                  className="w-full"
                  onClick={openModal}
                  disabled={!searchReady || loading || totalRows === 0}
                >
                  <CalendarDays data-icon="inline-start" aria-hidden="true" />
                  Ganti ED
                </Button>
              </div>
            )}
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {!searchReady && (
            <Alert>
              <Info aria-hidden="true" />
              <AlertDescription>
                Ketik minimal {MIN_SEARCH_LENGTH} karakter kode barang, nama barang, atau batch
                number.
              </AlertDescription>
            </Alert>
          )}

          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader className="bg-muted/60">
                <TableRow>
                  <TableHead className={headClass}>No</TableHead>
                  <TableHead className={headClass}>No Transaksi</TableHead>
                  <TableHead className={headClass}>Tgl Transaksi</TableHead>
                  <TableHead className={headClass}>Kode Item</TableHead>
                  <TableHead className={headClass}>Nama Barang</TableHead>
                  <TableHead className={headClass}>Batch Number</TableHead>
                  <TableHead className={headClass}>ED</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground">
                      <span className="inline-flex items-center gap-2">
                        <Spinner />
                        Memuat data...
                      </span>
                    </TableCell>
                  </TableRow>
                )}
                {!loading && searchReady && data.length === 0 && !error && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground">
                      <Empty className="border-0 p-6">
                        <EmptyHeader>
                          <EmptyTitle>Tidak ada data</EmptyTitle>
                        </EmptyHeader>
                      </Empty>
                    </TableCell>
                  </TableRow>
                )}
                {!loading &&
                  data.map((item, idx) => (
                    <TableRow key={item.BatchNumberTransactionId}>
                      <TableCell className="tabular-nums">
                        {idx + 1 + (page - 1) * perPage}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{item.NoTransaksi}</TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums">
                        {formatEd(item.TglTransaksi)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{item.KodeItem}</TableCell>
                      <TableCell className="whitespace-normal">{item.NamaBarang}</TableCell>
                      <TableCell className="whitespace-nowrap">{item.BatchNumber}</TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums">
                        {formatEd(item.TglExpired)}
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <Pagination page={page} totalPages={totalPages} setPage={setPage} />
            <div className="text-sm text-muted-foreground">Total {totalRows} transaksi</div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={doubleOpen} onOpenChange={(o) => !o && setDoubleOpen(false)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-5xl">
          <DialogHeader>
            <DialogTitle>Cek Double ED</DialogTitle>
          </DialogHeader>
          {loadingDouble && (
            <div className="flex items-center justify-center gap-2 text-muted-foreground">
              <Spinner />
              Memuat data...
            </div>
          )}
          {!loadingDouble && doubleRows.length === 0 && (
            <Alert>
              <CheckCircle2 aria-hidden="true" className="text-success" />
              <AlertDescription>Tidak ada batch dengan ED lebih dari satu.</AlertDescription>
            </Alert>
          )}
          {!loadingDouble && doubleRows.length > 0 && (
            <>
              <div className="text-sm">
                {doubleBatchCount} batch punya ED lebih dari satu. Klik baris untuk menampilkan
                transaksi batch tersebut.
              </div>
              <div className="overflow-hidden rounded-lg border">
                <Table>
                  <TableHeader className="bg-muted/60">
                    <TableRow>
                      <TableHead className={headClass}>Kode Item</TableHead>
                      <TableHead className={headClass}>Nama Barang</TableHead>
                      <TableHead className={headClass}>Batch Number</TableHead>
                      <TableHead className={headClass}>Tgl Expired</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {doubleRows.map((row) => (
                      <TableRow
                        key={`${batchKey(row)}|${row.TglExpired ?? ''}`}
                        role="button"
                        className="cursor-pointer"
                        onClick={() => {
                          setSearch(row.BatchNumber)
                          setDoubleOpen(false)
                        }}
                      >
                        <TableCell className="whitespace-nowrap">{row.KodeItem}</TableCell>
                        <TableCell className="whitespace-normal">{row.NamaBarang}</TableCell>
                        <TableCell className="whitespace-nowrap">{row.BatchNumber}</TableCell>
                        <TableCell className="whitespace-nowrap tabular-nums">
                          {formatEd(row.TglExpired)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDoubleOpen(false)}>
              Tutup
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={modalOpen} onOpenChange={(o) => !o && !saving && setModalOpen(false)}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Ganti ED</DialogTitle>
          </DialogHeader>
          {loadingBatches && (
            <div className="flex items-center justify-center gap-2 text-muted-foreground">
              <Spinner />
              Memuat daftar batch...
            </div>
          )}
          {!loadingBatches && batches.length > 0 && (
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="expired-date-batch">Barang dan batch</FieldLabel>
                <Select
                  value={selectedBatchKey || ''}
                  onValueChange={(value) => {
                    setSelectedBatchKey(value)
                    setSelectedEd('')
                  }}
                  disabled={saving}
                >
                  <SelectTrigger id="expired-date-batch" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {batches.map((b) => (
                        <SelectItem key={batchKey(b)} value={String(batchKey(b))}>
                          {b.KodeItem} - {b.NamaBarang} - Batch {b.BatchNumber}
                          {b.expiredDates.length > 1
                            ? ` (${b.expiredDates.length} ED berbeda)`
                            : ''}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                {batchesTruncated && (
                  <FieldDescription>
                    Hanya sebagian batch yang ditampilkan. Perjelas pencarian untuk menemukan batch
                    lain.
                  </FieldDescription>
                )}
              </Field>

              {selectedBatch && (
                <div className="flex flex-col gap-3">
                  <FieldSet>
                    <FieldLegend variant="label">
                      Pilih ED yang benar untuk batch <strong>{selectedBatch.BatchNumber}</strong>.
                      Semua {batchTotal(selectedBatch)} transaksi batch ini akan memakai ED yang
                      dipilih.
                    </FieldLegend>
                    <FieldGroup role="radiogroup" className="gap-2">
                      {selectedBatch.expiredDates.map((e) => (
                        <Field
                          key={e.TglExpired ?? 'kosong'}
                          orientation="horizontal"
                          data-disabled={saving || !e.TglExpired}
                        >
                          <input
                            type="radio"
                            name="tglExpired"
                            id={`ed-${e.TglExpired ?? 'kosong'}`}
                            value={e.TglExpired ?? ''}
                            checked={selectedEd === e.TglExpired}
                            onChange={() => setSelectedEd(e.TglExpired)}
                            disabled={saving || !e.TglExpired}
                            className="size-4 accent-primary disabled:cursor-not-allowed"
                          />
                          <FieldLabel htmlFor={`ed-${e.TglExpired ?? 'kosong'}`}>
                            {`${formatEd(e.TglExpired)} (dipakai ${e.JmlTransaksi} transaksi)`}
                          </FieldLabel>
                        </Field>
                      ))}
                    </FieldGroup>
                  </FieldSet>
                  {singleEd && (
                    <Alert>
                      <Info aria-hidden="true" />
                      <AlertDescription>
                        Semua transaksi batch ini sudah memakai ED yang sama.
                      </AlertDescription>
                    </Alert>
                  )}
                  {selectedEd && changedCount > 0 && (
                    <Alert>
                      <AlertTriangle aria-hidden="true" className="text-warning" />
                      <AlertDescription>
                        <p>
                          {changedCount} transaksi akan diubah menjadi ED{' '}
                          <strong>{formatEd(selectedEd)}</strong>. ED di dokumen sumber (penerimaan
                          barang, purchase bill, transaksi persediaan) untuk batch ini juga ikut
                          diubah.
                        </p>
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              )}
            </FieldGroup>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>
              Batal
            </Button>
            <Button
              variant="destructive"
              onClick={saveEd}
              disabled={!selectedEd || singleEd || changedCount === 0 || saving}
            >
              {saving && <Spinner data-icon="inline-start" />}
              {saving ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default ExpiredDate
