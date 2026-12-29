import { useEffect, useState, useCallback, useRef } from 'react'
import { AlertCircle, FileSpreadsheet, Info, Pencil, Printer } from 'lucide-react'
import ExcelJS from 'exceljs'
import { saveAs } from 'file-saver'
import axios from 'axios'
import { toast } from 'sonner'
import { useReactToPrint } from 'react-to-print'
import Pagination from '../../components/Pagination'
import { formatRupiah } from '../../utils/Number'
import {
  formatDateToDDMMYYYY,
  getCurrentDateTimeFormatted,
  getFirstDayOfMonthFormatted,
  getLastDayOfMonthFormatted,
} from '../../utils/Date'
import CabangSelector from '../modals/CabangSelector'
import SalesInvoicePrint, { PEMBULATAN, SALES_INVOICE_PAGE_STYLE } from './SalesInvoicePrint'
import FilterField from '@/components/app/FilterField'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Field, FieldLabel } from '@/components/ui/field'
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

const headClass = 'text-xs font-semibold tracking-wide text-muted-foreground uppercase'

const TAX_TRANSACTION_CODES = ['02', '04']

const EXPORT_COLUMNS = [
  { key: 'NoBukti', header: 'No Faktur', width: 22 },
  { key: 'TglFaktur', header: 'Tgl Faktur', width: 12 },
  { key: 'TglJthtmp', header: 'Tgl Jatuh Tempo', width: 15 },
  { key: 'NamaDept', header: 'Cabang', width: 18 },
  { key: 'KodeLgn', header: 'Kode Customer', width: 14 },
  { key: 'NamaLgn', header: 'Nama Customer', width: 35 },
  { key: 'NamaSales', header: 'Salesman', width: 25 },
  { key: 'PoLanggan', header: 'No PO', width: 25 },
  { key: 'NoFakturP', header: 'No Faktur Pajak', width: 20 },
  { key: 'TglFakturP', header: 'Tgl Faktur Pajak', width: 15 },
  { key: 'TypeTrn', header: 'Tipe', width: 8 },
  { key: 'NoFjDulu', header: 'No Faktur Asal', width: 22 },
  { key: 'Dpp', header: 'DPP', width: 16, numeric: true },
  { key: 'PPN', header: 'PPN', width: 16, numeric: true },
  { key: 'GrandTotal', header: 'Grand Total', width: 16, numeric: true },
  { key: 'Keterangan', header: 'Keterangan', width: 30 },
]

const SalesInvoice = () => {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [totalRows, setTotalRows] = useState(0)
  const [perPage, setPerPage] = useState(10)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')

  const [selectedCabang, setSelectedCabang] = useState([])
  const [startDate, setStartDate] = useState(getFirstDayOfMonthFormatted())
  const [endDate, setEndDate] = useState(getLastDayOfMonthFormatted())

  const userData = JSON.parse(localStorage.getItem('user'))
  const canEditTaxCode = ['FAS', 'ADM'].includes(userData?.UserRoleCode)

  const [taxCodeItem, setTaxCodeItem] = useState(null)
  const [newTaxCode, setNewTaxCode] = useState('')
  const [savingTaxCode, setSavingTaxCode] = useState(false)

  const printRef = useRef(null)
  const printPending = useRef(false)
  const [printData, setPrintData] = useState(null)
  const [printingId, setPrintingId] = useState(null)
  const [pilihPembulatan, setPilihPembulatan] = useState(null)

  const triggerPrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: printData?.data?.header?.NoBukti?.replace(/\//g, '-') || 'Sales Invoice',
    pageStyle: SALES_INVOICE_PAGE_STYLE,
    onAfterPrint: () => setPrintData(null),
  })

  useEffect(() => {
    if (printData && printPending.current) {
      printPending.current = false
      triggerPrint()
    }
  }, [printData, triggerPrint])

  const printInvoice = async (item, pembulatan) => {
    setPilihPembulatan(null)
    setPrintingId(item.SalesInvoiceHeaderId)
    try {
      const year = (item.TglFaktur || '').slice(0, 4)
      const response = await axios.get(
        `${ENDPOINT_URL}tools/salesinvoice/${item.SalesInvoiceHeaderId}?year=${year}`,
      )
      printPending.current = true
      setPrintData({ data: response.data, pembulatan })
    } catch (err) {
      console.error('Error fetching sales invoice detail:', err)
      alert(err.response?.data?.error || 'Gagal memuat data cetak invoice')
    } finally {
      setPrintingId(null)
    }
  }

  const openTaxCodeModal = (item) => {
    setTaxCodeItem(item)
    setNewTaxCode('')
  }

  const saveTaxCode = async () => {
    setSavingTaxCode(true)
    try {
      const year = (taxCodeItem.TglFaktur || '').slice(0, 4)
      await axios.patch(
        `${ENDPOINT_URL}tools/salesinvoice/${taxCodeItem.SalesInvoiceHeaderId}/taxcode?year=${year}`,
        { taxTransactionCode: newTaxCode },
      )
      setData((rows) =>
        rows.map((row) =>
          row.SalesInvoiceHeaderId === taxCodeItem.SalesInvoiceHeaderId
            ? { ...row, TaxTransactionCode: newTaxCode }
            : row,
        ),
      )
      toast.success(
        `Kode pajak ${taxCodeItem.NoBukti} berhasil diubah dari ${taxCodeItem.TaxTransactionCode || '-'} menjadi ${newTaxCode}`,
      )
      setTaxCodeItem(null)
    } catch (err) {
      console.error('Error updating tax transaction code:', err)
      toast.error(
        `Gagal mengubah kode pajak ${taxCodeItem.NoBukti}: ${err.response?.data?.error || err.message}`,
      )
    } finally {
      setSavingTaxCode(false)
    }
  }

  const fetchSalesInvoice = useCallback(
    async (page, perPage, keyword, cabangIds, startDate, endDate) => {
      const params = new URLSearchParams()
      params.append('page', page)
      params.append('per_page', perPage)
      params.append('start_date', startDate)
      params.append('end_date', endDate)
      if (keyword) params.append('search', keyword)
      if (cabangIds.length > 0) params.append('cabang', cabangIds.join(','))

      const response = await axios.get(`${ENDPOINT_URL}tools/salesinvoice?${params.toString()}`)
      return { data: response.data.data, total: response.data.pagination.total }
    },
    [],
  )

  useEffect(() => {
    if (!startDate || !endDate) return

    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const result = await fetchSalesInvoice(
          page,
          perPage,
          search,
          selectedCabang,
          startDate,
          endDate,
        )
        setData(result.data)
        setTotalRows(result.total)
      } catch (err) {
        console.error('Error fetching sales invoice:', err)
        setData([])
        setTotalRows(0)
        setError(err.response?.data?.error || 'Gagal memuat data sales invoice')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [page, perPage, search, selectedCabang, startDate, endDate, fetchSalesInvoice])

  const totalPages = Math.max(1, Math.ceil(totalRows / perPage))

  const resetToFirstPage = (setter) => (value) => {
    setter(value)
    setPage(1)
  }

  const periodeText = () =>
    `Periode ${formatDateToDDMMYYYY(startDate)} s.d. ${formatDateToDDMMYYYY(endDate)}`

  const exportToExcel = async () => {
    document.body.style.cursor = 'wait'
    try {
      const { data: allData } = await fetchSalesInvoice(
        1,
        -1,
        search,
        selectedCabang,
        startDate,
        endDate,
      )

      const workbook = new ExcelJS.Workbook()
      const worksheet = workbook.addWorksheet('Sales Invoice')
      const lastCol = worksheet.getColumn(EXPORT_COLUMNS.length + 1).letter

      worksheet.mergeCells(`A2:${lastCol}2`)
      worksheet.getCell('A2').value = 'Daftar Sales Invoice'
      worksheet.getCell('A2').alignment = { horizontal: 'center' }
      worksheet.getCell('A2').font = { size: 16, bold: true }

      worksheet.mergeCells(`A3:${lastCol}3`)
      worksheet.getCell('A3').value = periodeText()
      worksheet.getCell('A3').alignment = { horizontal: 'center' }
      worksheet.getCell('A3').font = { size: 12, bold: true }

      worksheet.mergeCells(`A4:${lastCol}4`)
      worksheet.getCell('A4').value =
        `Exported at ${getCurrentDateTimeFormatted()} by ${userData?.UserName || '-'}`
      worksheet.getCell('A4').alignment = { horizontal: 'right' }
      worksheet.getCell('A4').font = { italic: true, size: 10 }

      worksheet.columns = [
        { key: 'no', width: 6 },
        ...EXPORT_COLUMNS.map(({ key, width }) => ({ key, width })),
      ]
      EXPORT_COLUMNS.filter((c) => c.numeric).forEach((c) => {
        worksheet.getColumn(c.key).numFmt = '#,##0.00'
      })

      const headerRow = worksheet.getRow(6)
      headerRow.values = ['No', ...EXPORT_COLUMNS.map((c) => c.header)]
      headerRow.font = { bold: true }

      allData.forEach((row, idx) => {
        const values = { no: idx + 1 }
        EXPORT_COLUMNS.forEach(({ key, numeric }) => {
          values[key] = numeric ? parseFloat(row[key] || 0) : row[key]
        })
        worksheet.addRow(values)
      })

      worksheet.views = [{ state: 'frozen', ySplit: 6 }]
      worksheet.autoFilter = { from: 'A6', to: `${lastCol}6` }

      const buffer = await workbook.xlsx.writeBuffer()
      saveAs(new Blob([buffer]), `Sales Invoice ${startDate} - ${endDate}.xlsx`)
    } catch (err) {
      alert(err.response?.data?.error || 'Gagal mengunduh data!')
      console.error('Error exporting to Excel:', err)
    } finally {
      document.body.style.cursor = 'default'
    }
  }

  return (
    <div data-slot="page" className="flex flex-col gap-6">
      <Card>
        <CardHeader className="border-b">
          <CardTitle>Sales Invoice</CardTitle>
          <CardAction>
            <Button
              variant="outline"
              size="sm"
              onClick={exportToExcel}
              disabled={!startDate || !endDate}
            >
              <FileSpreadsheet
                data-icon="inline-start"
                aria-hidden="true"
                className="text-success"
              />
              Excel
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
            <FilterField label="Cabang" className="lg:col-span-2">
              <CabangSelector onSelect={resetToFirstPage(setSelectedCabang)} fullWidth />
            </FilterField>
            <FilterField
              label="Tanggal awal"
              htmlFor="sales-invoice-start"
              className="lg:col-span-2"
            >
              <Input
                id="sales-invoice-start"
                type="date"
                value={startDate}
                onChange={(e) => resetToFirstPage(setStartDate)(e.target.value)}
              />
            </FilterField>
            <FilterField
              label="Tanggal akhir"
              htmlFor="sales-invoice-end"
              className="lg:col-span-2"
            >
              <Input
                id="sales-invoice-end"
                type="date"
                value={endDate}
                onChange={(e) => resetToFirstPage(setEndDate)(e.target.value)}
              />
            </FilterField>
            <FilterField
              label="Tampilkan"
              htmlFor="sales-invoice-per-page"
              className="lg:col-span-1"
            >
              <Select
                value={String(perPage)}
                onValueChange={(value) => resetToFirstPage(setPerPage)(parseInt(value, 10))}
              >
                <SelectTrigger id="sales-invoice-per-page" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="20">20</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                    <SelectItem value="10000">All</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </FilterField>
            <FilterField
              label="Cari"
              htmlFor="sales-invoice-search"
              className="sm:col-span-2 lg:col-span-5"
            >
              <Input
                id="sales-invoice-search"
                type="text"
                placeholder="Cari no faktur, customer, no faktur pajak, atau no PO..."
                value={search}
                onChange={(e) => resetToFirstPage(setSearch)(e.target.value)}
              />
            </FilterField>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {(!startDate || !endDate) && (
            <Alert>
              <Info aria-hidden="true" />
              <AlertDescription>Pilih tanggal awal dan tanggal akhir.</AlertDescription>
            </Alert>
          )}

          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader className="bg-muted/60">
                <TableRow>
                  <TableHead scope="col" className={`${headClass} w-px`}>
                    <span className="sr-only">Aksi</span>
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    No
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    No Faktur
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Tgl Faktur
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Jatuh Tempo
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Nama Cabang
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Kode Customer
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Nama Customer
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Salesman
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    No PO
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    No Faktur Pajak
                  </TableHead>
                  <TableHead scope="col" className={`${headClass} text-right`}>
                    DPP
                  </TableHead>
                  <TableHead scope="col" className={`${headClass} text-right`}>
                    PPN
                  </TableHead>
                  <TableHead scope="col" className={`${headClass} text-right`}>
                    Grand Total
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && (
                  <TableRow>
                    <TableCell colSpan={14} className="text-center text-muted-foreground">
                      Memuat data...
                    </TableCell>
                  </TableRow>
                )}
                {!loading && data.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={14} className="text-center text-muted-foreground">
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
                    <TableRow key={item.SalesInvoiceHeaderId}>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button
                            variant="outline"
                            size="icon-sm"
                            title={`Cetak ${item.NoBukti}`}
                            aria-label={`Cetak ${item.NoBukti}`}
                            onClick={() => setPilihPembulatan(item)}
                            disabled={printingId !== null}
                          >
                            <Printer aria-hidden="true" />
                          </Button>
                          {canEditTaxCode && (
                            <Button
                              variant="outline"
                              size="icon-sm"
                              title={`Ubah kode pajak ${item.NoBukti}`}
                              aria-label={`Ubah kode pajak ${item.NoBukti}`}
                              onClick={() => openTaxCodeModal(item)}
                            >
                              <Pencil aria-hidden="true" className="text-destructive" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {idx + 1 + (page - 1) * perPage}
                      </TableCell>
                      <TableCell>{item.NoBukti}</TableCell>
                      <TableCell className="tabular-nums">
                        {formatDateToDDMMYYYY(item.TglFaktur || '')}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {formatDateToDDMMYYYY(item.TglJthtmp || '')}
                      </TableCell>
                      <TableCell className="whitespace-normal">{item.NamaDept}</TableCell>
                      <TableCell>{item.KodeLgn}</TableCell>
                      <TableCell className="whitespace-normal">{item.NamaLgn}</TableCell>
                      <TableCell className="whitespace-normal">{item.NamaSales}</TableCell>
                      <TableCell className="whitespace-normal">{item.PoLanggan}</TableCell>
                      <TableCell>{item.NoFakturP}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatRupiah(item.Dpp)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatRupiah(item.PPN)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatRupiah(item.GrandTotal)}
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <Pagination page={page} totalPages={totalPages} setPage={setPage} />
            </div>
            <div className="text-sm text-muted-foreground">Total {totalRows} faktur</div>
          </div>
        </CardContent>
      </Card>
      <div style={{ display: 'none' }}>
        <div ref={printRef} className="print-doc">
          {printData && (
            <SalesInvoicePrint data={printData.data} pembulatan={printData.pembulatan} />
          )}
        </div>
      </div>

      <Dialog open={!!pilihPembulatan} onOpenChange={(o) => !o && setPilihPembulatan(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cetak {pilihPembulatan?.NoBukti}</DialogTitle>
          </DialogHeader>
          <div className="text-sm">
            Pilih pembulatan DPP. DPP Lain, PPN, dan Jumlah Tagihan dihitung ulang dari DPP yang
            sudah dibulatkan.
            <ul className="mt-2 list-disc pl-5">
              <li>Ke atas: 100,10 menjadi 101,00</li>
              <li>Ke bawah: 100,10 menjadi 100,00 (100,50 tetap menjadi 101,00)</li>
            </ul>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => printInvoice(pilihPembulatan, PEMBULATAN.BAWAH)}
            >
              Pembulatan ke Bawah
            </Button>
            <Button onClick={() => printInvoice(pilihPembulatan, PEMBULATAN.ATAS)}>
              Pembulatan ke Atas
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!taxCodeItem}
        onOpenChange={(o) => !o && !savingTaxCode && setTaxCodeItem(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ubah Kode Pajak {taxCodeItem?.NoBukti}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4 text-sm">
            <p>
              Kode pajak saat ini: <strong>{taxCodeItem?.TaxTransactionCode || '-'}</strong>
            </p>
            <Field>
              <FieldLabel htmlFor="sales-invoice-tax-code">Kode pajak baru</FieldLabel>
              <Select
                value={newTaxCode || ''}
                onValueChange={setNewTaxCode}
                disabled={savingTaxCode}
              >
                <SelectTrigger id="sales-invoice-tax-code" className="w-full">
                  <SelectValue placeholder="Pilih kode pajak" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {TAX_TRANSACTION_CODES.map((code) => (
                      <SelectItem
                        key={code}
                        value={String(code)}
                        disabled={code === taxCodeItem?.TaxTransactionCode}
                      >
                        {code}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            {newTaxCode && (
              <div>
                Kode pajak akan diubah dari{' '}
                <strong>{taxCodeItem?.TaxTransactionCode || '-'}</strong> menjadi{' '}
                <strong>{newTaxCode}</strong>.
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTaxCodeItem(null)} disabled={savingTaxCode}>
              Batal
            </Button>
            <Button onClick={saveTaxCode} disabled={!newTaxCode || savingTaxCode}>
              {savingTaxCode && <Spinner data-icon="inline-start" />}
              {savingTaxCode ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default SalesInvoice
