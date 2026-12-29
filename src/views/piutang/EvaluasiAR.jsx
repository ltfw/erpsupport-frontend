import { useEffect, useState, useCallback } from 'react'
import { FileSpreadsheet } from 'lucide-react'
import axios from 'axios'
import ExcelJS from 'exceljs'
import { saveAs } from 'file-saver'
import DatePicker, { registerLocale } from 'react-datepicker'
import { id as localeId } from 'date-fns/locale'
import 'react-datepicker/dist/react-datepicker.css'
import Pagination from '../../components/Pagination'
import CabangSelector from '../modals/CabangSelector'
import FilterField from '@/components/app/FilterField'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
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
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

registerLocale('id', localeId)

const ENDPOINT_URL = import.meta.env.VITE_BACKEND_URL

const STORAGE_KEY = 'evaluasiAR'

const firstDayOfMonth = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}

const lastDayOfMonth = () => {
  const d = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`
}

const formatThousand = (num) => {
  if (num == null || isNaN(num)) return '0,00'
  return Number(num).toLocaleString('id-ID', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

const formatTanggal = (isoDate) => {
  if (!isoDate) return '-'
  const [y, m, d] = isoDate.split('-')
  return `${d}/${m}/${y}`
}

// 'yyyy-mm-dd' <-> Date (lokal, tanpa geser timezone)
const parseISO = (isoDate) => {
  if (!isoDate) return null
  const [y, m, d] = isoDate.split('-').map(Number)
  return new Date(y, m - 1, d)
}

const toISO = (date) => {
  if (!date) return ''
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate(),
  ).padStart(2, '0')}`
}

const EvaluasiAR = () => {
  const [selectedCabang, setSelectedCabang] = useState(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_cabang`)
    return saved ? JSON.parse(saved) : []
  })
  const [tglAwal, setTglAwal] = useState(
    () => localStorage.getItem(`${STORAGE_KEY}_tglAwal`) || firstDayOfMonth(),
  )
  const [tglAkhir, setTglAkhir] = useState(
    () => localStorage.getItem(`${STORAGE_KEY}_tglAkhir`) || lastDayOfMonth(),
  )
  const [search, setSearch] = useState(() => localStorage.getItem(`${STORAGE_KEY}_search`) || '')
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_perPage`)
    return saved ? parseInt(saved, 10) : 10
  })

  const [data, setData] = useState([])
  const [summary, setSummary] = useState(null)
  const [totalPages, setTotalPages] = useState(1)
  const [totalRows, setTotalRows] = useState(0)
  const [loading, setLoading] = useState(false)

  const fetchEvaluasiAR = useCallback(
    async (pageNum, pageSize, keyword, cabangIds, awal, akhir) => {
      const params = new URLSearchParams()
      params.append('page', pageNum)
      params.append('per_page', pageSize)
      params.append('tgl_awal', awal)
      params.append('tgl_akhir', akhir)
      if (keyword) params.append('search', keyword)
      if (cabangIds.length > 0) params.append('cabang', cabangIds.join(','))

      const response = await axios.get(`${ENDPOINT_URL}piutang/evaluasiar?${params.toString()}`)
      return {
        data: response.data.data || [],
        summary: response.data.summary || null,
        total: response.data.pagination?.total || 0,
        totalPages: response.data.pagination?.totalPages || 1,
      }
    },
    [],
  )

  const loadData = useCallback(
    async (pageNum, pageSize, keyword, cabangIds, awal, akhir) => {
      setLoading(true)
      try {
        const result = await fetchEvaluasiAR(pageNum, pageSize, keyword, cabangIds, awal, akhir)
        setData(result.data)
        setSummary(result.summary)
        setTotalRows(result.total)
        setTotalPages(result.totalPages)
      } catch (error) {
        console.error('Error loading Evaluasi AR:', error)
        setData([])
        setSummary(null)
        setTotalRows(0)
        setTotalPages(1)
      } finally {
        setLoading(false)
      }
    },
    [fetchEvaluasiAR],
  )

  useEffect(() => {
    loadData(page, perPage, search, selectedCabang, tglAwal, tglAkhir)
  }, [page, perPage, search, selectedCabang, tglAwal, tglAkhir, loadData])

  const handlePageChange = useCallback((newPage) => setPage(newPage), [])

  const handlePerPageChange = (e) => {
    const newPerPage = parseInt(e.target.value, 10)
    setPerPage(newPerPage)
    localStorage.setItem(`${STORAGE_KEY}_perPage`, newPerPage.toString())
    setPage(1)
  }

  const handleSearchChange = (e) => {
    const value = e.target.value
    setSearch(value)
    localStorage.setItem(`${STORAGE_KEY}_search`, value)
    setPage(1)
  }

  const handleCabangSelect = useCallback((items) => {
    setSelectedCabang((prev) => {
      if (JSON.stringify(prev) === JSON.stringify(items)) return prev
      localStorage.setItem(`${STORAGE_KEY}_cabang`, JSON.stringify(items))
      return items
    })
    setPage(1)
  }, [])

  const handleTglAwalChange = (date) => {
    if (!date) return
    const value = toISO(date)
    setTglAwal(value)
    localStorage.setItem(`${STORAGE_KEY}_tglAwal`, value)
    setPage(1)
  }

  const handleTglAkhirChange = (date) => {
    if (!date) return
    const value = toISO(date)
    setTglAkhir(value)
    localStorage.setItem(`${STORAGE_KEY}_tglAkhir`, value)
    setPage(1)
  }

  const exportToExcel = async () => {
    document.body.style.cursor = 'wait'
    try {
      const result = await fetchEvaluasiAR(1, -1, search, selectedCabang, tglAwal, tglAkhir)
      const allData = result.data

      const workbook = new ExcelJS.Workbook()
      const worksheet = workbook.addWorksheet('Evaluasi AR')

      worksheet.columns = [
        { key: 'KodeCustomer', width: 18 },
        { key: 'BadanUsaha', width: 18 },
        { key: 'NamaCustomer', width: 30 },
        { key: 'CustomerGroup', width: 20 },
        { key: 'TOP', width: 10 },
        { key: 'Cabang', width: 18 },
        { key: 'SaldoAwal', width: 18, style: { numFmt: '#,##0.00' } },
        { key: 'Penjualan', width: 18, style: { numFmt: '#,##0.00' } },
        { key: 'Tunai', width: 18, style: { numFmt: '#,##0.00' } },
        { key: 'SSP', width: 18, style: { numFmt: '#,##0.00' } },
        { key: 'SaldoAkhir', width: 18, style: { numFmt: '#,##0.00' } },
      ]

      // ---- Blok informasi laporan ----
      const tahunAkhir = parseInt(tglAkhir.slice(0, 4), 10)
      const info = [
        ['Gen/Tahun', ':', `${tahunAkhir - 1} / ${tahunAkhir}`],
        ['Periode', ':', `${formatTanggal(tglAwal)} s/d ${formatTanggal(tglAkhir)}`],
        ['Cabang', ':', selectedCabang.length > 0 ? selectedCabang.join(', ') : 'Semua Cabang'],
        ['Nama Outlet', ':', search ? search : 'Semua Customer'],
      ]
      info.forEach((line) => {
        const row = worksheet.addRow(line)
        row.getCell(1).font = { bold: true }
      })
      worksheet.addRow([])

      // ---- Header tabel (2 baris, kolom Pembayaran di-merge) ----
      const headerTopRowNumber = worksheet.rowCount + 1
      const headerBottomRowNumber = headerTopRowNumber + 1

      const headerTop = worksheet.addRow([
        'Kode Customer',
        'Badan Usaha',
        'Nama Customer',
        'Customer Group',
        'TOP',
        'Cabang',
        'Saldo Awal',
        'Penjualan',
        'Pembayaran',
        '',
        'Saldo Akhir',
      ])
      const headerBottom = worksheet.addRow(['', '', '', '', '', '', '', '', 'Tunai', 'SSP', ''])

      // Merge kolom tunggal secara vertikal, dan "Pembayaran" secara horizontal
      const singleColumns = [1, 2, 3, 4, 5, 6, 7, 8, 11]
      singleColumns.forEach((col) => {
        worksheet.mergeCells(headerTopRowNumber, col, headerBottomRowNumber, col)
      })
      worksheet.mergeCells(headerTopRowNumber, 9, headerTopRowNumber, 10)

      const styleHeaderCell = (cell) => {
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 }
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F6389' } }
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFFFFFFF' } },
          left: { style: 'thin', color: { argb: 'FFFFFFFF' } },
          bottom: { style: 'thin', color: { argb: 'FFFFFFFF' } },
          right: { style: 'thin', color: { argb: 'FFFFFFFF' } },
        }
      }
      for (let col = 1; col <= 11; col += 1) {
        styleHeaderCell(headerTop.getCell(col))
        styleHeaderCell(headerBottom.getCell(col))
      }
      headerTop.height = 20
      headerBottom.height = 20

      // ---- Data ----
      allData.forEach((row) => {
        worksheet.addRow({
          KodeCustomer: row.KodeCustomer,
          BadanUsaha: row.BadanUsaha,
          NamaCustomer: row.NamaCustomer,
          CustomerGroup: row.CustomerGroup,
          TOP: row.TOP,
          Cabang: row.Cabang,
          SaldoAwal: Number(row.SaldoAwal || 0),
          Penjualan: Number(row.Penjualan || 0),
          Tunai: Number(row.Tunai || 0),
          SSP: Number(row.SSP || 0),
          SaldoAkhir: Number(row.SaldoAkhir || 0),
        })
      })

      // ---- Baris total ----
      const totals = result.summary || {}
      const totalRow = worksheet.addRow({
        KodeCustomer: 'TOTAL',
        SaldoAwal: Number(totals.SaldoAwal || 0),
        Penjualan: Number(totals.Penjualan || 0),
        Tunai: Number(totals.Tunai || 0),
        SSP: Number(totals.SSP || 0),
        SaldoAkhir: Number(totals.SaldoAkhir || 0),
      })
      totalRow.font = { bold: true }
      totalRow.eachCell((cell) => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDF2F7' } }
      })

      worksheet.views = [{ state: 'frozen', ySplit: headerBottomRowNumber }]

      const buffer = await workbook.xlsx.writeBuffer()
      saveAs(new Blob([buffer]), `Evaluasi AR ${tglAwal} sd ${tglAkhir}.xlsx`)
    } catch (error) {
      console.error('Error exporting to Excel:', error)
      alert('Gagal mengunduh data!')
    } finally {
      document.body.style.cursor = 'default'
    }
  }

  return (
    <div data-slot="page" className="flex flex-col gap-6">
      <Card>
        <CardHeader className="border-b">
          <CardTitle>Evaluasi AR</CardTitle>
          <CardAction>
            <Button variant="outline" size="sm" onClick={exportToExcel}>
              <FileSpreadsheet
                data-icon="inline-start"
                aria-hidden="true"
                className="text-success"
              />
              Export Excel
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-12">
            <FilterField label="Cabang" className="lg:col-span-2">
              <CabangSelector
                fullWidth
                onSelect={handleCabangSelect}
                selectedItems={selectedCabang}
              />
            </FilterField>
            <FilterField label="Tgl. Awal" htmlFor="evaluasi-ar-tgl-awal" className="lg:col-span-2">
              <DatePicker
                id="evaluasi-ar-tgl-awal"
                selected={parseISO(tglAwal)}
                onChange={handleTglAwalChange}
                maxDate={parseISO(tglAkhir)}
                dateFormat="dd/MM/yyyy"
                placeholderText="dd/mm/yyyy"
                locale="id"
                customInput={<Input />}
                wrapperClassName="w-full"
                showMonthDropdown
                showYearDropdown
                dropdownMode="select"
              />
            </FilterField>
            <FilterField
              label="Tgl. Akhir"
              htmlFor="evaluasi-ar-tgl-akhir"
              className="lg:col-span-2"
            >
              <DatePicker
                id="evaluasi-ar-tgl-akhir"
                selected={parseISO(tglAkhir)}
                onChange={handleTglAkhirChange}
                minDate={parseISO(tglAwal)}
                dateFormat="dd/MM/yyyy"
                placeholderText="dd/mm/yyyy"
                locale="id"
                customInput={<Input />}
                wrapperClassName="w-full"
                showMonthDropdown
                showYearDropdown
                dropdownMode="select"
              />
            </FilterField>
            <FilterField label="Tampil" htmlFor="evaluasi-ar-per-page" className="lg:col-span-2">
              <Select
                value={String(perPage)}
                onValueChange={(value) => handlePerPageChange({ target: { value } })}
              >
                <SelectTrigger id="evaluasi-ar-per-page" className="w-full">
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
              label="Nama / Kode Customer"
              htmlFor="evaluasi-ar-search"
              className="lg:col-span-4"
            >
              <Input
                id="evaluasi-ar-search"
                type="text"
                placeholder="Search Customer..."
                value={search}
                onChange={handleSearchChange}
              />
            </FilterField>
          </div>

          <div className="-mt-3 text-sm text-muted-foreground">
            * Nilai Saldo Awal Dan Penjualan adalah Nilai Nett + PPn
          </div>

          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader className="bg-muted/60">
                <TableRow>
                  <TableHead
                    rowSpan={2}
                    className="text-xs font-semibold tracking-wide text-muted-foreground uppercase border-r text-center"
                  >
                    No
                  </TableHead>
                  <TableHead
                    rowSpan={2}
                    className="text-xs font-semibold tracking-wide text-muted-foreground uppercase border-r text-center"
                  >
                    Kode Customer
                  </TableHead>
                  <TableHead
                    rowSpan={2}
                    className="text-xs font-semibold tracking-wide text-muted-foreground uppercase border-r text-center"
                  >
                    Badan Usaha
                  </TableHead>
                  <TableHead
                    rowSpan={2}
                    className="text-xs font-semibold tracking-wide text-muted-foreground uppercase border-r text-center"
                  >
                    Nama Customer
                  </TableHead>
                  <TableHead
                    rowSpan={2}
                    className="text-xs font-semibold tracking-wide text-muted-foreground uppercase border-r text-center"
                  >
                    Customer Group
                  </TableHead>
                  <TableHead
                    rowSpan={2}
                    className="text-xs font-semibold tracking-wide text-muted-foreground uppercase border-r text-center"
                  >
                    TOP
                  </TableHead>
                  <TableHead
                    rowSpan={2}
                    className="text-xs font-semibold tracking-wide text-muted-foreground uppercase border-r text-center"
                  >
                    Cabang
                  </TableHead>
                  <TableHead
                    rowSpan={2}
                    className="text-xs font-semibold tracking-wide text-muted-foreground uppercase border-r text-center"
                  >
                    Saldo Awal
                  </TableHead>
                  <TableHead
                    rowSpan={2}
                    className="text-xs font-semibold tracking-wide text-muted-foreground uppercase border-r text-center"
                  >
                    Penjualan
                  </TableHead>
                  <TableHead
                    colSpan={2}
                    className="text-xs font-semibold tracking-wide text-muted-foreground uppercase border-b border-r text-center"
                  >
                    Pembayaran
                  </TableHead>
                  <TableHead
                    rowSpan={2}
                    className="text-xs font-semibold tracking-wide text-muted-foreground uppercase text-center"
                  >
                    Saldo Akhir
                  </TableHead>
                </TableRow>
                <TableRow>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase border-r text-center">
                    Tunai
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase border-r text-center">
                    SSP
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && (
                  <TableRow>
                    <TableCell colSpan={12} className="py-4 text-center">
                      Memuat data...
                    </TableCell>
                  </TableRow>
                )}

                {!loading && data.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={12} className="py-4 text-center">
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
                    <TableRow key={`${item.KodeCustomer}-${idx}`}>
                      <TableCell className="text-center tabular-nums">
                        {idx + 1 + (page - 1) * perPage}
                      </TableCell>
                      <TableCell>{item.KodeCustomer}</TableCell>
                      <TableCell>{item.BadanUsaha}</TableCell>
                      <TableCell>{item.NamaCustomer}</TableCell>
                      <TableCell>{item.CustomerGroup}</TableCell>
                      <TableCell>{item.TOP}</TableCell>
                      <TableCell>{item.Cabang}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatThousand(item.SaldoAwal)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatThousand(item.Penjualan)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatThousand(item.Tunai)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatThousand(item.SSP)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatThousand(item.SaldoAkhir)}
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>

              {summary && (
                <TableFooter>
                  <TableRow className="font-bold">
                    <TableCell colSpan={7} className="text-right">
                      TOTAL
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatThousand(summary.SaldoAwal)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatThousand(summary.Penjualan)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatThousand(summary.Tunai)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatThousand(summary.SSP)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatThousand(summary.SaldoAkhir)}
                    </TableCell>
                  </TableRow>
                </TableFooter>
              )}
            </Table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Pagination page={page} totalPages={totalPages} setPage={handlePageChange} />
            </div>
            <div className="text-sm text-muted-foreground">Total {totalRows} customer</div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default EvaluasiAR
