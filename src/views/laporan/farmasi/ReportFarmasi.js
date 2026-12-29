import { useEffect, useState, useCallback } from 'react'
import pdfMake from 'pdfmake/build/pdfmake'
import 'pdfmake/build/vfs_fonts'
import ExcelJS from 'exceljs'
import { saveAs } from 'file-saver'

import axios from 'axios'
import { ChevronDown, FileSpreadsheet, FileText } from 'lucide-react'
import { formatDateToDDMMYYYY } from '../../../utils/Date'
import CabangSelector from '../../modals/CabangSelector'
import Pagination from '../../../components/Pagination'
import FilterField from '@/components/app/FilterField'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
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

const NAMA_BULAN = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
]

// Kolom angka: SP mengirim 0 atau '-' untuk sel yang seharusnya kosong di laporan BPOM
const blankIfZeroOrDash = (value) => {
  if (value === null || value === undefined) return ''
  if (typeof value === 'number' && !Number.isFinite(value)) return ''
  const text = String(value).trim()
  if (text === '' || text === '-') return ''
  if (Number(text) === 0) return ''
  return typeof value === 'string' ? text : value
}

// Kolom kode: hanya '-' dan kosong yang dikosongkan, karena '0'/'00' bisa jadi kode yang sah
const blankIfDash = (value) => {
  const text = String(value ?? '').trim()
  return text === '-' ? '' : text
}

const ReportFarmasi = () => {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [totalRows, setTotalRows] = useState(0)
  const [perPage, setPerPage] = useState(30)
  const [page, setPage] = useState(1)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  const [selectedBulan, setSelectedBulan] = useState(new Date().getMonth() + 1)
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  const [selectedCabang, setSelectedCabang] = useState([])
  const [namaCabang, setNamaCabang] = useState('')

  const column = [
    {
      name: 'Nie',
      selector: (row) => row.Nie,
      sortable: true,
    },
    {
      name: 'Nama Obat',
      selector: (row) => row.NamaItemBpom,
      sortable: true,
    },
    {
      name: 'Kemasan',
      selector: (row) => row.Kemasan,
      sortable: true,
    },
    {
      name: 'Komposisi',
      selector: (row) => row.ActiveIngredientName,
      sortable: true,
    },
    {
      name: 'Stok Awal',
      selector: (row) => row.StokAwal,
      sortable: true,
    },
    {
      name: 'Masuk IF',
      selector: (row) => row.MasukIf,
      sortable: true,
    },
    {
      name: 'Kode IF',
      selector: (row) => row.KodeIf,
      sortable: true,
    },
    {
      name: 'Masuk PBF',
      selector: (row) => row.MasukPbf,
      sortable: true,
    },
    {
      name: 'Kode PBF ',
      selector: (row) => row.KodePbf,
      sortable: true,
    },
    {
      name: 'Fasilitas Produksi Lainnya',
      selector: (row) => row.FasilitasProduksiLainnya,
      sortable: true,
    },
    {
      name: 'Retur',
      selector: (row) => row.ReturMasuk,
      sortable: true,
    },
    {
      name: 'PBF',
      selector: (row) => row.QtyJualPbf,
      sortable: true,
    },
    {
      name: 'Kode PBF',
      selector: (row) => row.KodeBpom,
      sortable: true,
    },
    {
      name: 'RS',
      selector: (row) => row.RS,
      sortable: true,
    },
    {
      name: 'Apotek',
      selector: (row) => row.APOTEK,
      sortable: true,
    },
    {
      name: 'Puskesmas',
      selector: (row) => row.PUSKESMAS,
      sortable: true,
    },
    {
      name: 'Klinik',
      selector: (row) => row.KLINIK,
      sortable: true,
    },
    {
      name: 'Fasilitas Pengelolaan Kefarmasian',
      selector: (row) => row.FASILITAS,
      sortable: true,
    },
    {
      name: 'Lembaga Riset',
      selector: (row) => row.LembagaRiset,
      sortable: true,
    },
    {
      name: 'Lembaga Pendidikan',
      selector: (row) => row.LembagaPendidikan,
      sortable: true,
    },
    {
      name: 'Toko Obat',
      selector: (row) => row.TOKO_OBAT,
      sortable: true,
    },
    {
      name: 'HSM',
      selector: (row) => row.HSM,
      sortable: true,
    },
    {
      name: 'Retur',
      selector: (row) => row.ReturKeluar,
      sortable: true,
    },
    {
      name: 'Lainnya',
      selector: (row) => row.Lainnya,
      sortable: true,
    },
    {
      name: 'Pemesanan E-Katalog',
      selector: (row) => row.QtyPesan_E,
      sortable: true,
    },
    {
      name: 'Distribusi E-Katalog',
      selector: (row) => row.QtyKirim_E,
      sortable: true,
    },
    {
      name: 'Pemesanan Non E-Katalog',
      selector: (row) => row.QtyPesan_NonE,
      sortable: true,
    },
    {
      name: 'Distribusi Non E-Katalog',
      selector: (row) => row.QtyKirim_NonE,
      sortable: true,
    },
    {
      name: 'HJA',
      selector: (row) => row.HNA,
      sortable: true,
    },
  ]

  const fetchReportFarmasi = useCallback(
    async (page, perPage, startDateParam, endDateParam, cabangParam) => {
      console.log(
        'fetchReportFarmasi called with page:',
        page,
        'perPage:',
        perPage,
        'startDate:',
        startDateParam,
        'endDate:',
        endDateParam,
        'cabang:',
        cabangParam,
      )
      const params = new URLSearchParams()
      params.append('page', page)
      params.append('per_page', perPage)

      if (startDateParam) {
        params.append('start_date', startDateParam)
      }

      if (endDateParam) {
        params.append('end_date', endDateParam)
      }
      if (cabangParam && cabangParam.length) {
        params.append('cabang', cabangParam.join(','))
      }

      const response = await axios.get(`${ENDPOINT_URL}farmasi/report?${params.toString()}`)

      return { data: response.data.data, total: response.data.pagination.total }
    },
    [],
  )

  const loadDataReportFarmasi = useCallback(
    async (page, perPage, startDateParam, endDateParam, cabangParam) => {
      setLoading(true)
      setPage(page)
      try {
        const fetchData = await fetchReportFarmasi(
          page,
          perPage,
          startDateParam,
          endDateParam,
          cabangParam,
        )
        setData(fetchData.data)
        setTotalRows(fetchData.total)
      } catch (error) {
        console.error('Error loading report farmasi:', error)
        setData([])
        setTotalRows(0)
      } finally {
        setLoading(false)
      }
    },
    [fetchReportFarmasi],
  )

  const handlePageChange = (page) => {
    loadDataReportFarmasi(page, perPage, startDate, endDate, selectedCabang)
  }

  const convertBulanToDateRange = useCallback((bulan, year) => {
    const mm = String(bulan).padStart(2, '0')
    const lastDay = new Date(year, bulan, 0).getDate()
    return {
      startDate: `${year}-${mm}-01 00:00:00`,
      endDate: `${year}-${mm}-${lastDay} 23:59:59`,
    }
  }, [])

  const handlePerRowsChange = async (newPerPage, page) => {
    setPerPage(newPerPage)
    loadDataReportFarmasi(page, newPerPage, startDate, endDate, selectedCabang)
  }

  // consolidated loader: run once on mount and whenever perPage/startDate/endDate/cabang change
  useEffect(() => {
    loadDataReportFarmasi(1, perPage, startDate, endDate, selectedCabang)
  }, [perPage, startDate, endDate, selectedCabang, loadDataReportFarmasi])

  // When bulan or year changes, compute start/end date and reload report
  useEffect(() => {
    const { startDate: s, endDate: e } = convertBulanToDateRange(selectedBulan, selectedYear)
    setStartDate(s)
    setEndDate(e)
    // startDate/endDate changed; consolidated effect will reload the data
  }, [selectedBulan, selectedYear, convertBulanToDateRange, loadDataReportFarmasi])

  const loadDataDept = useCallback(async (cabangs) => {
    if (!cabangs || cabangs.length === 0) {
      setNamaCabang('')
      return
    }
    try {
      const response = await axios.get(`${ENDPOINT_URL}departments/${cabangs.join(',')}`)
      setNamaCabang(response.data.NamaDept)
    } catch (error) {
      console.error('Error loading departments:', error)
      setNamaCabang([])
    }
  }, [])

  useEffect(() => {
    loadDataDept(selectedCabang)
  }, [selectedCabang, loadDataDept])

  const exportToExcel = async () => {
    setExporting(true)
    document.body.style.cursor = 'wait'
    try {
      const response = await fetchReportFarmasi(1, 1000000, startDate, endDate, selectedCabang)
      const allData = response.data

      const workbook = new ExcelJS.Workbook()
      const worksheet = workbook.addWorksheet('ReportFarmasi')
      worksheet.mergeCells('A1:AD1')
      worksheet.getCell('A1').value =
        `PELAPORAN OBAT PERIODE ${NAMA_BULAN[selectedBulan - 1]} ${selectedYear} - PBF PT SATORIA DISTRIBUSI LESTARI(${namaCabang})`
      worksheet.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' }
      worksheet.getCell('B3').value = 'Kode Obat (NIE)'
      worksheet.mergeCells('B3:B4')
      worksheet.getCell('C3').value = 'Nama Produk'
      worksheet.mergeCells('C3:C4')
      worksheet.getCell('D3').value = 'Produk Kemasan'
      worksheet.mergeCells('D3:D4')
      worksheet.getCell('E3').value = 'Komposisi'
      worksheet.mergeCells('E3:E4')
      worksheet.getCell('F3').value = 'Stok Awal'
      worksheet.mergeCells('F3:F4')
      worksheet.getCell('G3').value = 'Jumlah Pemasukan'
      worksheet.mergeCells('G3:L3') // Merge for "Jumlah Pemasukan" across subheaders
      worksheet.getCell('M3').value = 'Jumlah Pengeluaran'
      worksheet.mergeCells('M3:Y3') // Merge for "Jumlah Pengeluaran" across subheaders
      worksheet.getCell('Z3').value = 'Transaksi melalui E-Katalog'
      worksheet.mergeCells('Z3:AA3') // Merge for "Jumlah Pengeluaran" across subheaders
      worksheet.getCell('AB3').value = 'Transaksi non E-Katalog'
      worksheet.mergeCells('AB3:AC3') // Merge for "Transaksi melalui E-Katalog" across subheaders
      worksheet.getCell('AD3').value = 'HJD' // Assuming 21 columns A-U, V for HJD
      worksheet.mergeCells('AD3:AD4')

      worksheet.getCell('G4').value = 'IF'
      worksheet.getCell('H4').value = 'Kode IF'
      worksheet.getCell('I4').value = 'PBF'
      worksheet.getCell('J4').value = 'Kode PBF'
      worksheet.getCell('K4').value = 'Fasilitas Produksi Lainnya'
      worksheet.getCell('L4').value = 'Retur'

      worksheet.getCell('M4').value = 'PBF'
      worksheet.getCell('N4').value = 'Kode PBF'
      worksheet.getCell('O4').value = 'RS'
      worksheet.getCell('P4').value = 'Apotek'
      worksheet.getCell('Q4').value = 'Puskesmas'
      worksheet.getCell('R4').value = 'Klinik'
      worksheet.getCell('S4').value = 'Fasilitas Pengelolaan Kefarmasian'
      worksheet.getCell('T4').value = 'Lembaga Riset'
      worksheet.getCell('U4').value = 'Lembaga Pendidikan'
      worksheet.getCell('V4').value = 'Toko Obat'
      worksheet.getCell('W4').value = 'HSM'
      worksheet.getCell('X4').value = 'Retur'
      worksheet.getCell('Y4').value = 'Lainnya'
      worksheet.getCell('Z4').value = 'Pemesanan'
      worksheet.getCell('AA4').value = 'Distribusi'
      worksheet.getCell('AB4').value = 'Pemesanan'
      worksheet.getCell('AC4').value = 'Distribusi'

      worksheet.getRow(5).values = [
        '',
        1,
        2,
        3,
        4,
        5,
        6,
        7,
        8,
        9,
        10,
        11,
        12,
        13,
        14,
        15,
        16,
        17,
        18,
        19,
        20,
        21,
        22,
        23,
        24,
        25,
        26,
        27,
        28,
        29,
      ]

      // Urutan harus sama persis dengan header A..AD di atas
      worksheet.columns = [
        { key: 'no', width: 0 }, // A
        { key: 'Nie', width: 18 }, // B  Kode Obat (NIE)
        { key: 'NamaItemBpom', width: 30 }, // C  Nama Produk
        { key: 'Kemasan', width: 15 }, // D  Produk Kemasan
        { key: 'ActiveIngredientName', width: 20 }, // E  Komposisi
        { key: 'StokAwal', width: 15 }, // F  Stok Awal
        { key: 'MasukIf', width: 12 }, // G  Pemasukan - IF
        { key: 'KodeIf', width: 12 }, // H  Pemasukan - Kode IF
        { key: 'MasukPbf', width: 12 }, // I  Pemasukan - PBF
        { key: 'KodePbf', width: 12 }, // J  Pemasukan - Kode PBF
        { key: 'FasilitasProduksiLainnya', width: 18 }, // K  Fasilitas Produksi Lainnya
        { key: 'ReturMasuk', width: 12 }, // L  Pemasukan - Retur
        { key: 'QtyJualPbf', width: 12 }, // M  Pengeluaran - PBF
        { key: 'KodeBpom', width: 15 }, // N  Pengeluaran - Kode PBF
        { key: 'RS', width: 12 }, // O  RS
        { key: 'APOTEK', width: 12 }, // P  Apotek
        { key: 'PUSKESMAS', width: 12 }, // Q  Puskesmas
        { key: 'KLINIK', width: 12 }, // R  Klinik
        { key: 'FASILITAS', width: 18 }, // S  Fasilitas Pengelolaan Kefarmasian
        { key: 'LembagaRiset', width: 14 }, // T  Lembaga Riset
        { key: 'LembagaPendidikan', width: 16 }, // U  Lembaga Pendidikan
        { key: 'TOKO_OBAT', width: 12 }, // V  Toko Obat
        { key: 'HSM', width: 12 }, // W  HSM
        { key: 'ReturKeluar', width: 12 }, // X  Pengeluaran - Retur
        { key: 'Lainnya', width: 12 }, // Y  Lainnya
        { key: 'QtyPesan_E', width: 14 }, // Z  E-Katalog - Pemesanan
        { key: 'QtyKirim_E', width: 14 }, // AA E-Katalog - Distribusi
        { key: 'QtyPesan_NonE', width: 14 }, // AB Non E-Katalog - Pemesanan
        { key: 'QtyKirim_NonE', width: 14 }, // AC Non E-Katalog - Distribusi
        { key: 'HNA', width: 12 }, // AD HJD
      ]

      // Process data with the same logic as table display
      allData.forEach((row, idx) => {
        const masukPbf =
          idx > 0 &&
          row.Nie === allData[idx - 1].Nie &&
          row.NamaItemBpom === allData[idx - 1].NamaItemBpom &&
          row.MasukPbf === allData[idx - 1].MasukPbf
            ? 0
            : (row.MasukPbf ?? 0)
        const processedRow = {
          no: '',
          Nie: row.Nie,
          NamaItemBpom: row.NamaItemBpom ?? '',
          Kemasan: row.Kemasan,
          ActiveIngredientName: row.ActiveIngredientName ?? '',
          StokAwal: blankIfZeroOrDash(
            idx > 0 &&
              row.Nie === allData[idx - 1].Nie &&
              row.NamaItemBpom === allData[idx - 1].NamaItemBpom &&
              row.StokAwal === allData[idx - 1].StokAwal
              ? 0
              : row.StokAwal,
          ),
          MasukIf: blankIfZeroOrDash(
            idx > 0 &&
              row.Nie === allData[idx - 1].Nie &&
              row.NamaItemBpom === allData[idx - 1].NamaItemBpom &&
              row.MasukIf === allData[idx - 1].MasukIf
              ? 0
              : row.MasukIf,
          ),
          KodeIf: blankIfDash(row.KodeIf),
          MasukPbf: blankIfZeroOrDash(masukPbf),
          // sp_InventoryReportPharma_Pusat mengirim '-' bila tidak ada PBF, tampilkan kosong
          // kode PBF juga dikosongkan bila tidak ada qty masuk PBF di baris ini
          KodePbf: Number(masukPbf) === 0 ? '' : blankIfDash(row.KodePbf),
          FasilitasProduksiLainnya: '',
          ReturMasuk: blankIfZeroOrDash(
            idx > 0 &&
              row.Nie === allData[idx - 1].Nie &&
              row.NamaItemBpom === allData[idx - 1].NamaItemBpom &&
              row.ReturMasuk === allData[idx - 1].ReturMasuk
              ? 0
              : row.ReturMasuk,
          ),
          QtyJualPbf: blankIfZeroOrDash(
            idx > 0 &&
              row.Nie === allData[idx - 1].Nie &&
              row.KodeBpom === allData[idx - 1].KodeBpom &&
              row.QtyJualPbf === allData[idx - 1].QtyJualPbf
              ? 0
              : row.QtyJualPbf,
          ),
          KodeBpom: blankIfDash(row.KodeBpom),
          RS: blankIfZeroOrDash(
            idx > 0 &&
              row.Nie === allData[idx - 1].Nie &&
              row.NamaItemBpom === allData[idx - 1].NamaItemBpom &&
              row.RS === allData[idx - 1].RS
              ? 0
              : row.RS,
          ),
          APOTEK: blankIfZeroOrDash(
            idx > 0 &&
              row.Nie === allData[idx - 1].Nie &&
              row.NamaItemBpom === allData[idx - 1].NamaItemBpom &&
              row.APOTEK === allData[idx - 1].APOTEK
              ? 0
              : row.APOTEK,
          ),
          FasilitasPengelolaanKefarmasian: blankIfZeroOrDash(
            idx > 0 &&
              row.Nie === allData[idx - 1].Nie &&
              row.NamaItemBpom === allData[idx - 1].NamaItemBpom &&
              row.FasilitasPengelolaanKefarmasian ===
                allData[idx - 1].FasilitasPengelolaanKefarmasian
              ? 0
              : row.FasilitasPengelolaanKefarmasian,
          ),
          PUSKESMAS: blankIfZeroOrDash(
            idx > 0 &&
              row.Nie === allData[idx - 1].Nie &&
              row.NamaItemBpom === allData[idx - 1].NamaItemBpom &&
              row.PUSKESMAS === allData[idx - 1].PUSKESMAS
              ? 0
              : row.PUSKESMAS,
          ),
          KLINIK: blankIfZeroOrDash(
            idx > 0 &&
              row.Nie === allData[idx - 1].Nie &&
              row.NamaItemBpom === allData[idx - 1].NamaItemBpom &&
              row.KLINIK === allData[idx - 1].KLINIK
              ? 0
              : row.KLINIK,
          ),
          TOKO_OBAT: blankIfZeroOrDash(
            idx > 0 &&
              row.Nie === allData[idx - 1].Nie &&
              row.NamaItemBpom === allData[idx - 1].NamaItemBpom &&
              row.TOKO_OBAT === allData[idx - 1].TOKO_OBAT
              ? 0
              : row.TOKO_OBAT,
          ),
          HSM: blankIfZeroOrDash(
            idx > 0 &&
              row.Nie === allData[idx - 1].Nie &&
              row.NamaItemBpom === allData[idx - 1].NamaItemBpom &&
              row.HSM === allData[idx - 1].HSM
              ? 0
              : row.HSM,
          ),
          ReturKeluar: blankIfZeroOrDash(
            idx > 0 &&
              row.Nie === allData[idx - 1].Nie &&
              row.NamaItemBpom === allData[idx - 1].NamaItemBpom &&
              row.ReturKeluar === allData[idx - 1].ReturKeluar
              ? 0
              : row.ReturKeluar,
          ),
          Lainnya: blankIfZeroOrDash(
            idx > 0 &&
              row.Nie === allData[idx - 1].Nie &&
              row.NamaItemBpom === allData[idx - 1].NamaItemBpom &&
              row.Lainnya === allData[idx - 1].Lainnya
              ? 0
              : row.Lainnya,
          ),
          FASILITAS: blankIfZeroOrDash(
            idx > 0 &&
              row.Nie === allData[idx - 1].Nie &&
              row.NamaItemBpom === allData[idx - 1].NamaItemBpom &&
              row.FASILITAS === allData[idx - 1].FASILITAS
              ? 0
              : row.FASILITAS,
          ),
          LembagaRiset: '',
          LembagaPendidikan: '',
          QtyPesan_E: blankIfZeroOrDash(
            idx > 0 &&
              row.Nie === allData[idx - 1].Nie &&
              row.NamaItemBpom === allData[idx - 1].NamaItemBpom &&
              row.QtyPesan_E === allData[idx - 1].QtyPesan_E
              ? 0
              : row.QtyPesan_E,
          ),
          QtyKirim_E: blankIfZeroOrDash(
            idx > 0 &&
              row.Nie === allData[idx - 1].Nie &&
              row.NamaItemBpom === allData[idx - 1].NamaItemBpom &&
              row.QtyKirim_E === allData[idx - 1].QtyKirim_E
              ? 0
              : row.QtyKirim_E,
          ),
          QtyPesan_NonE: blankIfZeroOrDash(
            idx > 0 &&
              row.Nie === allData[idx - 1].Nie &&
              row.NamaItemBpom === allData[idx - 1].NamaItemBpom &&
              row.QtyPesan_NonE === allData[idx - 1].QtyPesan_NonE
              ? 0
              : row.QtyPesan_NonE,
          ),
          QtyKirim_NonE: blankIfZeroOrDash(
            idx > 0 &&
              row.Nie === allData[idx - 1].Nie &&
              row.NamaItemBpom === allData[idx - 1].NamaItemBpom &&
              row.QtyKirim_NonE === allData[idx - 1].QtyKirim_NonE
              ? 0
              : row.QtyKirim_NonE,
          ),
          HNA: blankIfZeroOrDash(Math.round(row.HNA)),
        }
        worksheet.addRow(processedRow)
      })

      // Generate and save
      const buffer = await workbook.xlsx.writeBuffer()
      saveAs(
        new Blob([buffer]),
        `Report Farmasi ${NAMA_BULAN[selectedBulan - 1]} ${selectedYear} .xlsx`,
      )
    } catch (error) {
      alert('Gagal mengunduh data!')
      console.error('Error exporting to Excel:', error)
    } finally {
      document.body.style.cursor = 'default'
      setExporting(false)
    }
  }

  const exportToPDF = async () => {
    setExporting(true)
    try {
      document.body.style.cursor = 'wait'

      const response = await fetchReportFarmasi(1, 1000000, startDate, endDate, selectedCabang)
      const allData = response.data

      // Build headers from the shared `column` definition so exports match the table
      const headers = column.map((c) => c.name || '')

      // Prepare table body by evaluating column selectors with the same logic as table display
      const body = [
        headers,
        ...allData.map((row, idx) =>
          column.map((col) => {
            if (col.name === 'No') return idx + 1
            try {
              if (typeof col.selector === 'function') {
                const value = col.selector(row, idx) ?? 0

                // Skip the comparison for NamaItemBpom and HNA columns
                if (col.name === 'Nama Obat' || col.name === 'HJA') {
                  return value
                }

                // For all other columns, apply the same logic as the table
                if (
                  idx > 0 &&
                  row.Nie === allData[idx - 1].Nie &&
                  row.NamaItemBpom === allData[idx - 1].NamaItemBpom &&
                  value === col.selector(allData[idx - 1], idx - 1)
                ) {
                  return 0
                }
                return value
              }
              return ''
            } catch (e) {
              return ''
            }
          }),
        ),
      ]

      const docDefinition = {
        content: [
          {
            text: 'Laporan Report Farmasi',
            style: 'header',
            alignment: 'center',
          },
          {
            text: `Periode dari ${formatDateToDDMMYYYY(startDate)} sampai ${formatDateToDDMMYYYY(endDate)}`,
            style: 'subheader',
            alignment: 'center',
            margin: [0, 0, 0, 10],
          },
          {
            style: 'tableExample',
            table: {
              // headerRows: 1,
              // widths: Array(headers.length).fill('*'),
              body: body,
            },
            layout: 'lightHorizontalLines',
          },
        ],
        styles: {
          header: {
            fontSize: 16,
            bold: true,
            margin: [0, 0, 0, 4],
          },
          subheader: {
            fontSize: 12,
            margin: [0, 0, 0, 10],
          },
          tableExample: {
            fontSize: 8,
          },
        },
        pageOrientation: 'portrait',
        pageSize: 'A4',
      }

      pdfMake
        .createPdf(docDefinition)
        .download(
          'Report Farmasi dari ' +
            formatDateToDDMMYYYY(startDate) +
            ' sampai ' +
            formatDateToDDMMYYYY(endDate) +
            '.pdf',
        )
    } catch (error) {
      alert('Gagal mengunduh PDF!')
      console.error('Error exporting to PDF:', error)
    } finally {
      document.body.style.cursor = 'default'
      setExporting(false)
    }
  }

  const headClass = 'text-xs font-semibold tracking-wide text-muted-foreground uppercase'

  return (
    <div data-slot="page" className="flex flex-col gap-6">
      <Card>
        <CardHeader className="border-b">
          <CardTitle>Data ReportFarmasi</CardTitle>
          <CardAction>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" disabled={exporting}>
                  {exporting ? (
                    <>
                      <Spinner data-icon="inline-start" />
                      Menyiapkan...
                    </>
                  ) : (
                    'Export'
                  )}
                  <ChevronDown data-icon="inline-end" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuGroup>
                  <DropdownMenuItem onSelect={exportToExcel}>
                    <FileSpreadsheet aria-hidden="true" className="text-success" />
                    Excel
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={exportToPDF}>
                    <FileText aria-hidden="true" />
                    Pdf
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
            <FilterField label="Cabang" className="lg:col-span-3">
              <CabangSelector onSelect={(items) => setSelectedCabang(items)} fullWidth />
            </FilterField>
            <FilterField label="Bulan" htmlFor="farmasi-bulan" className="lg:col-span-2">
              <Select
                value={String(selectedBulan)}
                onValueChange={(value) => setSelectedBulan(parseInt(value, 10))}
              >
                <SelectTrigger id="farmasi-bulan" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {NAMA_BULAN.map((nama, idx) => (
                      <SelectItem key={idx + 1} value={String(idx + 1)}>
                        {nama}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </FilterField>
            <FilterField label="Tahun" htmlFor="farmasi-bulan-tahun" className="lg:col-span-2">
              <Select
                value={String(selectedYear)}
                onValueChange={(value) => setSelectedYear(parseInt(value, 10))}
              >
                <SelectTrigger id="farmasi-bulan-tahun" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {(() => {
                      const start = 2025
                      const end = new Date().getFullYear() + 5
                      const options = []
                      for (let y = start; y <= end; y++)
                        options.push(
                          <SelectItem key={y} value={String(y)}>
                            {y}
                          </SelectItem>,
                        )
                      return options
                    })()}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </FilterField>
          </div>

          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader className="bg-muted/60">
                <TableRow>
                  <TableHead scope="col" className={headClass}>
                    NIE
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Nama Obat
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Kemasan
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Komposisi
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Stok Awal
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Masuk IF
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Kode IF
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Masuk PBF
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Kode PBF
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Fasilitas Produksi Lainnya
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Retur
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    PBF
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Kode PBF
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    RS
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Apotek
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Puskesmas
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Klinik
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Fasilitas Pengelolaan Kefarmasian
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Lembaga Riset
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Lembaga Pendidikan
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Toko Obat
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    HSM
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Retur
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Lainnya
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Pemesanan E-Katalog
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Distribusi E-Katalog
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Pemesanan Non E-Katalog
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    Distribusi Non E-Katalog
                  </TableHead>
                  <TableHead scope="col" className={headClass}>
                    HJA
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && (
                  <TableRow>
                    <TableCell colSpan={29} className="text-center py-4">
                      <span className="inline-flex items-center gap-2 text-muted-foreground">
                        <Spinner />
                        Memuat data...
                      </span>
                    </TableCell>
                  </TableRow>
                )}

                {!loading && data.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={29}>
                      <Empty className="border-0 p-6">
                        <EmptyHeader>
                          <EmptyTitle>Tidak ada data</EmptyTitle>
                        </EmptyHeader>
                      </Empty>
                    </TableCell>
                  </TableRow>
                )}

                {!loading &&
                  data.map((item, index) => (
                    <TableRow key={item.Nie}>
                      <TableCell>{item.Nie}</TableCell>
                      <TableCell>{item.NamaItemBpom}</TableCell>
                      <TableCell>{item.Kemasan}</TableCell>
                      <TableCell>{item.ActiveIngredientName}</TableCell>
                      <TableCell>
                        {index > 0 &&
                        item.Nie === data[index - 1].Nie &&
                        item.NamaItemBpom === data[index - 1].NamaItemBpom &&
                        item.StokAwal === data[index - 1].StokAwal
                          ? 0
                          : (item.StokAwal ?? 0)}
                      </TableCell>
                      <TableCell>
                        {index > 0 &&
                        item.Nie === data[index - 1].Nie &&
                        item.NamaItemBpom === data[index - 1].NamaItemBpom &&
                        item.MasukIf === data[index - 1].MasukIf
                          ? 0
                          : (item.MasukIf ?? 0)}
                      </TableCell>
                      <TableCell>
                        {index > 0 &&
                        item.Nie === data[index - 1].Nie &&
                        item.NamaItemBpom === data[index - 1].NamaItemBpom &&
                        item.KodeIf === data[index - 1].KodeIf
                          ? 0
                          : (item.KodeIf ?? 0)}
                      </TableCell>
                      <TableCell>
                        {index > 0 &&
                        item.Nie === data[index - 1].Nie &&
                        item.NamaItemBpom === data[index - 1].NamaItemBpom &&
                        item.MasukPbf === data[index - 1].MasukPbf
                          ? 0
                          : (item.MasukPbf ?? 0)}
                      </TableCell>
                      <TableCell>
                        {index > 0 &&
                        item.Nie === data[index - 1].Nie &&
                        item.NamaItemBpom === data[index - 1].NamaItemBpom &&
                        item.KodePbf === data[index - 1].KodePbf
                          ? 0
                          : (item.KodePbf ?? 0)}
                      </TableCell>
                      <TableCell>
                        {index > 0 &&
                        item.Nie === data[index - 1].Nie &&
                        item.NamaItemBpom === data[index - 1].NamaItemBpom &&
                        item.FasilitasProduksiLainnya === data[index - 1].FasilitasProduksiLainnya
                          ? 0
                          : (item.FasilitasProduksiLainnya ?? 0)}
                      </TableCell>
                      <TableCell>
                        {index > 0 &&
                        item.Nie === data[index - 1].Nie &&
                        item.NamaItemBpom === data[index - 1].NamaItemBpom &&
                        item.ReturMasuk === data[index - 1].ReturMasuk
                          ? 0
                          : (item.ReturMasuk ?? 0)}
                      </TableCell>
                      <TableCell>
                        {index > 0 &&
                        item.Nie === data[index - 1].Nie &&
                        item.NamaItemBpom === data[index - 1].NamaItemBpom &&
                        item.QtyJualPbf === data[index - 1].QtyJualPbf
                          ? 0
                          : (item.QtyJualPbf ?? 0)}
                      </TableCell>
                      <TableCell>
                        {index > 0 &&
                        item.Nie === data[index - 1].Nie &&
                        item.NamaItemBpom === data[index - 1].NamaItemBpom &&
                        item.KodeBpom === data[index - 1].KodeBpom
                          ? 0
                          : (item.KodeBpom ?? 0)}
                      </TableCell>
                      <TableCell>
                        {index > 0 &&
                        item.Nie === data[index - 1].Nie &&
                        item.NamaItemBpom === data[index - 1].NamaItemBpom &&
                        item.RS === data[index - 1].RS
                          ? 0
                          : (item.RS ?? 0)}
                      </TableCell>
                      <TableCell>
                        {index > 0 &&
                        item.Nie === data[index - 1].Nie &&
                        item.NamaItemBpom === data[index - 1].NamaItemBpom &&
                        item.APOTEK === data[index - 1].APOTEK
                          ? 0
                          : (item.APOTEK ?? 0)}
                      </TableCell>
                      <TableCell>
                        {index > 0 &&
                        item.Nie === data[index - 1].Nie &&
                        item.NamaItemBpom === data[index - 1].NamaItemBpom &&
                        item.PUSKESMAS === data[index - 1].PUSKESMAS
                          ? 0
                          : (item.PUSKESMAS ?? 0)}
                      </TableCell>
                      <TableCell>
                        {index > 0 &&
                        item.Nie === data[index - 1].Nie &&
                        item.NamaItemBpom === data[index - 1].NamaItemBpom &&
                        item.KLINIK === data[index - 1].KLINIK
                          ? 0
                          : (item.KLINIK ?? 0)}
                      </TableCell>
                      <TableCell>
                        {index > 0 &&
                        item.Nie === data[index - 1].Nie &&
                        item.NamaItemBpom === data[index - 1].NamaItemBpom &&
                        item.FASILITAS === data[index - 1].FASILITAS
                          ? 0
                          : (item.FASILITAS ?? 0)}
                      </TableCell>
                      <TableCell>
                        {index > 0 &&
                        item.Nie === data[index - 1].Nie &&
                        item.NamaItemBpom === data[index - 1].NamaItemBpom &&
                        item.LembagaRiset === data[index - 1].LembagaRiset
                          ? 0
                          : (item.LembagaRiset ?? 0)}
                      </TableCell>
                      <TableCell>
                        {index > 0 &&
                        item.Nie === data[index - 1].Nie &&
                        item.NamaItemBpom === data[index - 1].NamaItemBpom &&
                        item.LembagaPendidikan === data[index - 1].LembagaPendidikan
                          ? 0
                          : (item.LembagaPendidikan ?? 0)}
                      </TableCell>
                      <TableCell>
                        {index > 0 &&
                        item.Nie === data[index - 1].Nie &&
                        item.NamaItemBpom === data[index - 1].NamaItemBpom &&
                        item.TOKO_OBAT === data[index - 1].TOKO_OBAT
                          ? 0
                          : (item.TOKO_OBAT ?? 0)}
                      </TableCell>
                      <TableCell>
                        {index > 0 &&
                        item.Nie === data[index - 1].Nie &&
                        item.NamaItemBpom === data[index - 1].NamaItemBpom &&
                        item.HSM === data[index - 1].HSM
                          ? 0
                          : (item.HSM ?? 0)}
                      </TableCell>
                      <TableCell>
                        {index > 0 &&
                        item.Nie === data[index - 1].Nie &&
                        item.NamaItemBpom === data[index - 1].NamaItemBpom &&
                        item.ReturKeluar === data[index - 1].ReturKeluar
                          ? 0
                          : (item.ReturKeluar ?? 0)}
                      </TableCell>
                      <TableCell>
                        {index > 0 &&
                        item.Nie === data[index - 1].Nie &&
                        item.NamaItemBpom === data[index - 1].NamaItemBpom &&
                        item.Lainnya === data[index - 1].Lainnya
                          ? 0
                          : (item.Lainnya ?? 0)}
                      </TableCell>
                      <TableCell>
                        {index > 0 &&
                        item.Nie === data[index - 1].Nie &&
                        item.NamaItemBpom === data[index - 1].NamaItemBpom &&
                        item.QtyPesan_E === data[index - 1].QtyPesan_E
                          ? 0
                          : (item.QtyPesan_E ?? 0)}
                      </TableCell>
                      <TableCell>
                        {index > 0 &&
                        item.Nie === data[index - 1].Nie &&
                        item.NamaItemBpom === data[index - 1].NamaItemBpom &&
                        item.QtyKirim_E === data[index - 1].QtyKirim_E
                          ? 0
                          : (item.QtyKirim_E ?? 0)}
                      </TableCell>
                      <TableCell>
                        {index > 0 &&
                        item.Nie === data[index - 1].Nie &&
                        item.NamaItemBpom === data[index - 1].NamaItemBpom &&
                        item.QtyPesan_NonE === data[index - 1].QtyPesan_NonE
                          ? 0
                          : (item.QtyPesan_NonE ?? 0)}
                      </TableCell>
                      <TableCell>
                        {index > 0 &&
                        item.Nie === data[index - 1].Nie &&
                        item.NamaItemBpom === data[index - 1].NamaItemBpom &&
                        item.QtyKirim_NonE === data[index - 1].QtyKirim_NonE
                          ? 0
                          : (item.QtyKirim_NonE ?? 0)}
                      </TableCell>
                      <TableCell>{item.HNA ?? 0}</TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Pagination
                page={page}
                totalPages={totalRows ? Math.ceil(totalRows / perPage) : 1}
                setPage={handlePageChange}
              />
            </div>
            <div>
              <Select
                value={String(perPage)}
                onValueChange={(value) => handlePerRowsChange(parseInt(value, 10), page)}
              >
                <SelectTrigger aria-label="Baris per halaman">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="20">20</SelectItem>
                    <SelectItem value="30">30</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default ReportFarmasi
