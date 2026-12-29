import { useEffect, useState, useCallback } from 'react'
import { FileSpreadsheet } from 'lucide-react'
import axios from 'axios'
import ExcelJS from 'exceljs'
import { saveAs } from 'file-saver'
import DatePicker, { registerLocale } from 'react-datepicker'
import { format } from 'date-fns'
import { id as localeId } from 'date-fns/locale'
import 'react-datepicker/dist/react-datepicker.css'
import Pagination from '../../components/Pagination'
import CabangSelector from '../modals/CabangSelector'
import FilterField from '@/components/app/FilterField'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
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

const STORAGE_KEY = 'pelunasanPiutang'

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

// TglPelunasan dikirim sebagai ISO (tengah malam UTC); potong dulu supaya tidak tergeser timezone
const formatTanggalISO = (value) => {
  if (!value) return '-'
  return formatTanggal(String(value).slice(0, 10))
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

const PelunasanPiutang = () => {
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
  const [includeBuktiPelunasan, setIncludeBuktiPelunasan] = useState(
    () => localStorage.getItem(`${STORAGE_KEY}_includeBuktiPelunasan`) === 'true',
  )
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

  const fetchPelunasan = useCallback(
    async (pageNum, pageSize, keyword, cabangIds, awal, akhir, withBuktiPelunasan) => {
      const params = new URLSearchParams()
      params.append('page', pageNum)
      params.append('per_page', pageSize)
      params.append('tgl_awal', awal)
      params.append('tgl_akhir', akhir)
      if (keyword) params.append('search', keyword)
      if (cabangIds.length > 0) params.append('cabang', cabangIds.join(','))
      if (withBuktiPelunasan) params.append('include_bukti_pelunasan', '1')

      const response = await axios.get(
        `${ENDPOINT_URL}piutang/pelunasanpiutang?${params.toString()}`,
      )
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
    async (pageNum, pageSize, keyword, cabangIds, awal, akhir, withBuktiPelunasan) => {
      setLoading(true)
      try {
        const result = await fetchPelunasan(
          pageNum,
          pageSize,
          keyword,
          cabangIds,
          awal,
          akhir,
          withBuktiPelunasan,
        )
        setData(result.data)
        setSummary(result.summary)
        setTotalRows(result.total)
        setTotalPages(result.totalPages)
      } catch (error) {
        console.error('Error loading Pelunasan Piutang:', error)
        setData([])
        setSummary(null)
        setTotalRows(0)
        setTotalPages(1)
      } finally {
        setLoading(false)
      }
    },
    [fetchPelunasan],
  )

  useEffect(() => {
    loadData(page, perPage, search, selectedCabang, tglAwal, tglAkhir, includeBuktiPelunasan)
  }, [page, perPage, search, selectedCabang, tglAwal, tglAkhir, includeBuktiPelunasan, loadData])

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

  const handleIncludeBuktiPelunasanChange = (checked) => {
    const value = checked
    setIncludeBuktiPelunasan(value)
    localStorage.setItem(`${STORAGE_KEY}_includeBuktiPelunasan`, String(value))
    setPage(1)
  }

  const exportToExcel = async () => {
    document.body.style.cursor = 'wait'
    try {
      const result = await fetchPelunasan(
        1,
        -1,
        search,
        selectedCabang,
        tglAwal,
        tglAkhir,
        includeBuktiPelunasan,
      )
      const allData = result.data

      const workbook = new ExcelJS.Workbook()
      const worksheet = workbook.addWorksheet('Pelunasan Piutang')

      worksheet.columns = [
        { key: 'KodeCbg', width: 10 },
        { key: 'NamaCabang', width: 18 },
        { key: 'KodeCustomer', width: 14 },
        { key: 'TipeTagihan', width: 12 },
        { key: 'BadanUsaha', width: 14 },
        { key: 'NamaCustomer', width: 30 },
        { key: 'CustomerGroup', width: 24 },
        { key: 'KodeRayon', width: 14 },
        { key: 'Salesman', width: 26 },
        { key: 'NoFaktur', width: 22 },
        { key: 'TglPelunasan', width: 14 },
        { key: 'NilaiPembayaran', width: 18, style: { numFmt: '#,##0.00' } },
        { key: 'SSP', width: 18, style: { numFmt: '#,##0.00' } },
        { key: 'Total', width: 18, style: { numFmt: '#,##0.00' } },
      ]

      // ---- Blok informasi laporan ----
      const info = [
        ['Laporan', ':', 'Pelunasan Piutang'],
        ['Periode', ':', `${formatTanggal(tglAwal)} s/d ${formatTanggal(tglAkhir)}`],
        ['Cabang', ':', selectedCabang.length > 0 ? selectedCabang.join(', ') : 'Semua Cabang'],
        ['Nama Outlet', ':', search ? search : 'Semua Customer'],
        ['No. Bukti Pelunasan', ':', includeBuktiPelunasan ? 'Ikut ditampilkan' : 'Disembunyikan'],
      ]
      info.forEach((line) => {
        const row = worksheet.addRow(line)
        row.getCell(1).font = { bold: true }
      })
      worksheet.addRow([])

      // ---- Header tabel ----
      const headerRow = worksheet.addRow([
        'Kode Cbg',
        'Nama Cabang',
        'Kode Customer',
        'Tipe Tagihan',
        'Badan Usaha',
        'Nama Customer',
        'Customer Group',
        'Kode Rayon',
        'Salesman',
        'No Faktur',
        'Tgl Pelunasan',
        'Nilai Pembayaran',
        'SSP',
        'Total',
      ])
      headerRow.eachCell((cell) => {
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 }
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F6389' } }
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFFFFFFF' } },
          left: { style: 'thin', color: { argb: 'FFFFFFFF' } },
          bottom: { style: 'thin', color: { argb: 'FFFFFFFF' } },
          right: { style: 'thin', color: { argb: 'FFFFFFFF' } },
        }
      })
      headerRow.height = 20

      // ---- Data ----
      allData.forEach((row) => {
        worksheet.addRow({
          KodeCbg: row.KodeCbg,
          NamaCabang: row.NamaCabang,
          KodeCustomer: row.KodeCustomer,
          TipeTagihan: row.TipeTagihan,
          BadanUsaha: row.BadanUsaha,
          NamaCustomer: row.NamaCustomer,
          CustomerGroup: row.CustomerGroup,
          KodeRayon: row.KodeRayon,
          Salesman: row.Salesman,
          NoFaktur: row.NoFaktur,
          TglPelunasan: formatTanggalISO(row.TglPelunasan),
          NilaiPembayaran: Number(row.NilaiPembayaran || 0),
          SSP: Number(row.SSP || 0),
          Total: Number(row.Total || 0),
        })
      })

      // ---- Baris total ----
      const totals = result.summary || {}
      const totalRow = worksheet.addRow({
        KodeCbg: 'TOTAL',
        NilaiPembayaran: Number(totals.NilaiPembayaran || 0),
        SSP: Number(totals.SSP || 0),
        Total: Number(totals.Total || 0),
      })
      totalRow.font = { bold: true }
      totalRow.eachCell((cell) => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDF2F7' } }
      })

      worksheet.views = [{ state: 'frozen', ySplit: headerRow.number }]

      const buffer = await workbook.xlsx.writeBuffer()
      const timestamp = format(new Date(), "dd-MM-yy'T'HHmmss")
      saveAs(new Blob([buffer]), `Pelunasan Piutang ${tglAwal} sd ${tglAkhir} (${timestamp}).xlsx`)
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
          <CardTitle>Laporan Pelunasan Piutang</CardTitle>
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
            <FilterField
              label="Tgl. Awal"
              htmlFor="pelunasan-piutang-tgl-awal"
              className="lg:col-span-2"
            >
              <DatePicker
                id="pelunasan-piutang-tgl-awal"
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
              htmlFor="pelunasan-piutang-tgl-akhir"
              className="lg:col-span-2"
            >
              <DatePicker
                id="pelunasan-piutang-tgl-akhir"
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
            <FilterField
              label="Tampil"
              htmlFor="pelunasan-piutang-per-page"
              className="lg:col-span-2"
            >
              <Select
                value={String(perPage)}
                onValueChange={(value) => handlePerPageChange({ target: { value } })}
              >
                <SelectTrigger id="pelunasan-piutang-per-page" className="w-full">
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
              htmlFor="pelunasan-piutang-search"
              className="lg:col-span-4"
            >
              <Input
                id="pelunasan-piutang-search"
                type="text"
                placeholder="Search Customer..."
                value={search}
                onChange={handleSearchChange}
              />
            </FilterField>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm text-muted-foreground">
              {includeBuktiPelunasan
                ? 'No. bukti pelunasan ikut tampil sebagai baris tersendiri. Nilainya sudah terhitung juga di baris fakturnya, jadi kolom total jadi dobel. Pakai hanya untuk penelusuran.'
                : 'Baris yang nomornya adalah no. bukti pelunasan (bukan no. faktur) disembunyikan.'}
            </div>
            <Field orientation="horizontal" className="w-auto shrink-0 gap-2">
              <Switch
                id="includeBuktiPelunasan"
                checked={includeBuktiPelunasan}
                onCheckedChange={handleIncludeBuktiPelunasanChange}
              />
              <FieldLabel htmlFor="includeBuktiPelunasan">Tampilkan no. bukti pelunasan</FieldLabel>
            </Field>
          </div>

          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader className="bg-muted/60">
                <TableRow>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase text-center">
                    No
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase text-center">
                    Kode Cbg
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase text-center">
                    Nama Cabang
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase text-center">
                    Kode Customer
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase text-center">
                    Tipe Tagihan
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase text-center">
                    Badan Usaha
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase text-center">
                    Nama Customer
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase text-center">
                    Customer Group
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase text-center">
                    Kode Rayon
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase text-center">
                    Salesman
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase text-center">
                    No Faktur
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase text-center">
                    Tgl Pelunasan
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase text-center">
                    Nilai Pembayaran
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase text-center">
                    SSP
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase text-center">
                    Total
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && (
                  <TableRow>
                    <TableCell colSpan={15} className="py-4 text-center">
                      Memuat data...
                    </TableCell>
                  </TableRow>
                )}

                {!loading && data.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={15} className="py-4 text-center">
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
                    <TableRow key={`${item.KodeCbg}-${item.NoFaktur}-${idx}`}>
                      <TableCell className="text-center tabular-nums">
                        {idx + 1 + (page - 1) * perPage}
                      </TableCell>
                      <TableCell className="text-center">{item.KodeCbg}</TableCell>
                      <TableCell>{item.NamaCabang}</TableCell>
                      <TableCell>{item.KodeCustomer}</TableCell>
                      <TableCell className="text-center">{item.TipeTagihan}</TableCell>
                      <TableCell>{item.BadanUsaha}</TableCell>
                      <TableCell>{item.NamaCustomer}</TableCell>
                      <TableCell>{item.CustomerGroup}</TableCell>
                      <TableCell>{item.KodeRayon}</TableCell>
                      <TableCell>{item.Salesman}</TableCell>
                      <TableCell>{item.NoFaktur}</TableCell>
                      <TableCell className="text-center tabular-nums">
                        {formatTanggalISO(item.TglPelunasan)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatThousand(item.NilaiPembayaran)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatThousand(item.SSP)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatThousand(item.Total)}
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>

              {summary && (
                <TableFooter>
                  <TableRow className="font-bold">
                    <TableCell colSpan={12} className="text-right">
                      TOTAL
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatThousand(summary.NilaiPembayaran)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatThousand(summary.SSP)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatThousand(summary.Total)}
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
            <div className="text-sm text-muted-foreground">Total {totalRows} baris pelunasan</div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default PelunasanPiutang
