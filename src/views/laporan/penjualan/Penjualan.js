import { useEffect, useState } from 'react'
import { formatDateToDDMMYYYY, getCurrentDateTimeFormatted } from '../../../utils/Date'
import pdfMake from 'pdfmake/build/pdfmake'
import 'pdfmake/build/vfs_fonts'

// pdfMake.vfs = pdfFonts.pdfMake.vfs;

import { ChevronDown, FileSpreadsheet, FileText, Search } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import ExcelJS from 'exceljs'
import { saveAs } from 'file-saver'
import { DataTable } from 'src/components'
import axios from 'axios'
import BarangSelector from '../../modals/BarangSelector'
import CabangSelector from '../../modals/CabangSelector'
import SupplierSelector from '../../modals/SupplierSelector'
import PenjualanSummarySubdist from './PenjualanSummarySubdist'
import PenjualanSummarySalesman from './PenjualanSummarySalesman'
import { getMonthDateRange, getRecentMonthOptions } from '../../../utils/Date'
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
import { Input } from '@/components/ui/input'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
const ENDPOINT_URL = import.meta.env.VITE_BACKEND_URL

const MONTH_OPTIONS = getRecentMonthOptions()
const INITIAL_RANGE = getMonthDateRange(MONTH_OPTIONS[0].value)

// The backend reads one database per year, so a range must stay within a single year.
const getRangeError = (start, end) => {
  if (!start || !end) return 'Pilih tanggal mulai dan tanggal akhir'
  if (start > end) return 'Tanggal mulai tidak boleh setelah tanggal akhir'
  if (start.slice(0, 4) !== end.slice(0, 4)) return 'Rentang tanggal harus dalam tahun yang sama'
  return ''
}

const userData = JSON.parse(localStorage.getItem('user'))

const SUBDIST_SUMMARY_ROLES = ['ADM', 'FAS']

const Penjualan = () => {
  const formatThousand = (num) => {
    if (num == null) return ''
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  }

  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [totalRows, setTotalRows] = useState(0)
  const [perPage, setPerPage] = useState(10)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [activeTab, setActiveTab] = useState('detail')
  const canViewSubdist = SUBDIST_SUMMARY_ROLES.includes(
    JSON.parse(localStorage.getItem('user'))?.UserRoleCode,
  )

  const [selectedBarang, setSelectedBarang] = useState([])
  const [selectedCabang, setSelectedCabang] = useState([])
  const [selectedSupplier, setSelectedSupplier] = useState([])
  const [periodMode, setPeriodMode] = useState('bulan')
  const [month, setMonth] = useState(MONTH_OPTIONS[0].value)
  const [startDate, setStartDate] = useState(INITIAL_RANGE.start)
  const [endDate, setEndDate] = useState(INITIAL_RANGE.end)
  const rangeError = getRangeError(startDate, endDate)

  const applyMonth = (value) => {
    const range = getMonthDateRange(value)
    setMonth(value)
    setStartDate(range.start)
    setEndDate(range.end)
  }

  const changePeriodMode = (mode) => {
    setPeriodMode(mode)
    // Switching back to monthly snaps the dates to the selected month again
    if (mode === 'bulan') applyMonth(month)
  }

  const column = [
    {
      name: 'No',
      selector: (row, index) => (page - 1) * perPage + index + 1,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Cabang',
      selector: (row) => row.NamaDept,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Kepala Cabang',
      selector: (row) => row.KepalaCabang,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Area',
      selector: (row) => row.KodeWil,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Salesman',
      selector: (row) => row.NamaSales,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Supervisor',
      selector: (row) => row.NamaSpv,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Rayon',
      selector: (row) => row.RayonName,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Tgl Faktur',
      selector: (row) => row.TglFaktur,
      sortable: true,
      wrap: true,
    },
    {
      name: 'No Faktur',
      selector: (row) => row.NoBukti,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Group Customer',
      selector: (row) => row.CustomerGroupName,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Badan Usaha',
      selector: (row) => row.BusinessEntityName,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Kode Customer',
      selector: (row) => row.KodeLgn,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Nama Customer',
      selector: (row) => row.NamaLgn,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Alamat',
      selector: (row) => row.Alamat1,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Kode Item',
      selector: (row) => row.KodeItem,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Nama Item',
      selector: (row) => row.NamaBarang,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Supplier',
      selector: (row) => row.NamaSupplier,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Nama Business Centre',
      selector: (row) => row.BusinessCentreName,
      sortable: true,
      wrap: true,
    },
    {
      name: 'HNA Base Satuan Terkecil',
      selector: (row) => row.BasePriceSatuanTerkecil,
      sortable: true,
      wrap: true,
    },
    {
      name: 'HNA Base Price',
      selector: (row) => row.BasePrice,
      sortable: true,
      wrap: true,
    },
    {
      name: 'HNA Jual',
      selector: (row) => row.Hna,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Qty',
      selector: (row) => row.Qty,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Qty Satuan Terkecil',
      selector: (row) => row.QtySatuanTerkecil,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Satuan',
      selector: (row) => row.SatuanNs,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Value Base Price',
      selector: (row) => row.ValueBasePrice,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Value HNA Jual',
      selector: (row) => row.ValueHNA,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Value Nett',
      selector: (row) => row.ValueNett,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Total Value Disc',
      selector: (row) => row.TotalValueDisc,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Value Disc Distributor',
      selector: (row) => row.ValueDiscDist,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Value Disc Principle',
      selector: (row) => row.ValueDiscPrinc,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Total Disc %',
      selector: (row) => row.TotalDiscPsn,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Disc Dist %',
      selector: (row) => row.DiscDistPsn,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Disc Princ %',
      selector: (row) => row.DiscPrincPsn,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Batch Number',
      selector: (row) => row.BatchNumber,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Tgl Expired',
      selector: (row) => row.TglExpired,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Province',
      selector: (row) => row.Province,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Regency',
      selector: (row) => row.Regency,
      sortable: true,
      wrap: true,
    },
    {
      name: 'District',
      selector: (row) => row.District,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Village',
      selector: (row) => row.Village,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Tipe Jual',
      selector: (row) => row.TipeJual,
      sortable: true,
      wrap: true,
    },
    {
      name: 'NoSP',
      selector: (row) => row.PoLanggan,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Kode Promosi',
      selector: (row) => row.PromotionCode,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Nama Promosi',
      selector: (row) => row.PromotionName,
      sortable: true,
      wrap: true,
    },
  ]

  const loadDataSales = async (
    page,
    perPage,
    keyword = '',
    cabangIds = [],
    supplierIds = [],
    barangIds = [],
    startDate = null,
    endDate = null,
  ) => {
    if (getRangeError(startDate, endDate)) return
    setLoading(true)
    setPage(page)
    const fetchData = await fetchSales(
      page,
      perPage,
      keyword,
      cabangIds,
      supplierIds,
      barangIds,
      startDate,
      endDate,
    )
    setData(fetchData.data)
    setTotalRows(fetchData.total)
    setLoading(false)
  }

  const fetchSales = async (
    page,
    perPage,
    keyword = '',
    cabangIds = [],
    supplierIds = [],
    barangIds = [],
    startDate = null,
    endDate = null,
  ) => {
    console.log(
      'fetchSales called with page:',
      page,
      'keyword:',
      keyword,
      'cabangIds:',
      cabangIds,
      'barangIds:',
      barangIds,
      'startDate:',
      startDate,
      'endDate:',
      endDate,
    )
    const params = new URLSearchParams()
    params.append('page', page)
    params.append('per_page', perPage)
    if (keyword) params.append('search', keyword)
    if (cabangIds.length > 0) {
      params.append('cabang', cabangIds.join(',')) // or whatever your API expects
    }
    if (supplierIds.length > 0) {
      params.append('vendor', supplierIds.join(',')) // or whatever your API expects
    }
    if (barangIds.length > 0) {
      params.append('barang', barangIds.join(',')) // or whatever your API expects
    }
    if (startDate) {
      params.append('start_date', startDate)
    }
    if (endDate) {
      params.append('end_date', endDate)
    }

    const response = await axios.get(`${ENDPOINT_URL}sales?${params.toString()}`)

    return { data: response.data.data, total: response.data.pagination.total }
  }

  const handlePageChange = (page) => {
    loadDataSales(
      page,
      perPage,
      search,
      selectedCabang,
      selectedSupplier,
      selectedBarang,
      startDate,
      endDate,
    )
  }

  const handlePerRowsChange = async (newPerPage, page) => {
    setPerPage(newPerPage)
    loadDataSales(
      page,
      newPerPage,
      search,
      selectedCabang,
      selectedSupplier,
      selectedBarang,
      startDate,
      endDate,
    )
  }

  useEffect(() => {
    setPerPage(perPage)
    if (!getRangeError(startDate, endDate)) {
      loadDataSales(
        1,
        perPage,
        '',
        selectedCabang,
        selectedSupplier,
        selectedBarang,
        startDate,
        endDate,
      )
    }
  }, [perPage, selectedCabang, selectedSupplier, selectedBarang, startDate, endDate])

  const exportToExcel = async () => {
    if (rangeError) return alert(rangeError)
    document.body.style.cursor = 'wait'
    try {
      const response = await fetchSales(
        1,
        1000000,
        search,
        selectedCabang,
        selectedSupplier,
        selectedBarang,
        startDate,
        endDate,
      )
      const allData = response.data

      const workbook = new ExcelJS.Workbook()
      const worksheet = workbook.addWorksheet('Sales')

      // Row 2: Title
      worksheet.mergeCells('A2:AQ2')
      worksheet.getCell('A2').value = 'Laporan Penjualan PT Satoria Distribusi Lestari'
      worksheet.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' }
      worksheet.getCell('A2').font = { size: 16, bold: true }
      worksheet.mergeCells('A3:AQ3')
      worksheet.getCell('A3').value =
        'Periode ' + formatDateToDDMMYYYY(startDate) + ' s.d. ' + formatDateToDDMMYYYY(endDate)
      worksheet.getCell('A3').alignment = { horizontal: 'center', vertical: 'middle' }
      worksheet.getCell('A3').font = { size: 16, bold: true }

      // Export info
      worksheet.mergeCells('A4:AQ4')
      worksheet.getCell('A4').value =
        `Exported at ${getCurrentDateTimeFormatted()} by ${userData?.UserName || '-'}`
      worksheet.getCell('A4').alignment = { horizontal: 'right', vertical: 'middle' }
      worksheet.getCell('A4').font = { italic: true, size: 10 }
      worksheet.mergeCells('A5:AQ5')

      // Set column widths only (DO NOT use headers here!)
      worksheet.columns = [
        { key: 'no', width: 6 },
        { key: 'NamaDept', width: 15 },
        { key: 'KepalaCabang', width: 18 },
        { key: 'KodeWil', width: 10 },
        { key: 'NamaSales', width: 15 },
        { key: 'NamaSpv', width: 15 },
        { key: 'RayonName', width: 15 },
        { key: 'TglFaktur', width: 15 },
        { key: 'NoBukti', width: 15 },
        { key: 'CustomerGroupName', width: 18 },
        { key: 'BusinessEntityName', width: 18 },
        { key: 'KodeLgn', width: 15 },
        { key: 'NamaLgn', width: 18 },
        { key: 'Alamat1', width: 20 },
        { key: 'KodeItem', width: 15 },
        { key: 'NamaBarang', width: 18 },
        { key: 'NamaSupplier', width: 15 },
        { key: 'BusinessCentreName', width: 20 },
        { key: 'BasePriceSatuanTerkecil', width: 18 },
        { key: 'BasePrice', width: 10 },
        { key: 'Hna', width: 10 },
        { key: 'Qty', width: 8 },
        { key: 'QtySatuanTerkecil', width: 8 },
        { key: 'SatuanNs', width: 10 },
        { key: 'ValueBasePrice', width: 15 },
        { key: 'ValueHNA', width: 15 },
        { key: 'ValueNett', width: 15 },
        { key: 'TotalValueDisc', width: 18 },
        { key: 'ValueDiscDist', width: 20 },
        { key: 'ValueDiscPrinc', width: 20 },
        { key: 'TotalDiscPsn', width: 15 },
        { key: 'DiscDistPsn', width: 15 },
        { key: 'DiscPrincPsn', width: 15 },
        { key: 'BatchNumber', width: 15 },
        { key: 'TglExpired', width: 15 },
        { key: 'Province', width: 15 },
        { key: 'Regency', width: 15 },
        { key: 'District', width: 15 },
        { key: 'Village', width: 15 },
        { key: 'TipeJual', width: 12 },
        { key: 'PoLanggan', width: 15 },
        { key: 'PromotionCode', width: 15 },
        { key: 'PromotionName', width: 15 },
      ]

      const numberFormatThousandTwoDecimal = '#,##0.00' // Format: 1,000.00
      const numberFormatThousand = '#,##0' // Format: 1,000

      // Format specific columns by key
      const columnsToFormatDecimal = [
        'ValueBasePrice',
        'ValueHNA',
        'ValueNett',
        'TotalValueDisc',
        'ValueDiscDist',
        'ValueDiscPrinc',
        'TotalDiscPsn',
        'DiscDistPsn',
        'DiscPrincPsn',
      ]

      columnsToFormatDecimal.forEach((key) => {
        const column = worksheet.getColumn(key)
        column.numFmt = numberFormatThousandTwoDecimal
      })

      const columnsToFormat = ['Hna', 'Qty', 'BasePrice', 'BasePriceSatuanTerkecil']

      columnsToFormat.forEach((key) => {
        const column = worksheet.getColumn(key)
        column.numFmt = numberFormatThousand
      })

      // Row 3: Write headers manually
      worksheet.addRow([
        'No',
        'Cabang',
        'Kepala Cabang',
        'Area',
        'Salesman',
        'Supervisor',
        'Rayon',
        'Tgl Faktur',
        'No Faktur',
        'Group Customer',
        'Badan Usaha',
        'Kode Customer',
        'Nama Customer',
        'Alamat',
        'Kode Item',
        'Nama Item',
        'Supplier',
        'Nama Business Centre',
        'HNA Base Satuan Terkecil',
        'HNA Base Price',
        'HNA Jual',
        'Qty',
        'Qty Satuan Terkecil',
        'Satuan',
        'Value Base Price',
        'Value HNA Jual',
        'Value Nett',
        'Total Value Disc',
        'Value Disc Distributor',
        'Value Disc Principle',
        'Total Disc %',
        'Disc Dist %',
        'Disc Princ %',
        'Batch Number',
        'Tgl Expired',
        'Province',
        'Regency',
        'District',
        'Village',
        'Tipe Jual',
        'NoSP',
        'Kode Promosi',
        'Surat Keluar/No. DPL/F',
      ])

      // Row 4+: Add data
      allData.forEach((row, idx) => {
        const cleanRow = {
          ...row,
          BasePrice: Math.round(parseFloat(row.BasePrice || 0) * 100) / 100,
          BasePriceSatuanTerkecil:
            Math.round(parseFloat(row.BasePriceSatuanTerkecil || 0) * 100) / 100,
          Hna: Math.round(parseFloat(row.Hna || 0) * 100) / 100,
          Qty: Math.round(parseFloat(row.Qty || 0) * 100) / 100,
          QtySatuanTerkecil: Math.round(parseFloat(row.QtySatuanTerkecil || 0) * 100) / 100,
          ValueBasePrice: Math.round(parseFloat(row.ValueBasePrice || 0) * 100) / 100,
          ValueHNA: Math.round(parseFloat(row.ValueHNA || 0) * 100) / 100,
          ValueNett: Math.round(parseFloat(row.ValueNett || 0) * 100) / 100,
          TotalValueDisc: Math.round(parseFloat(row.TotalValueDisc || 0) * 100) / 100,
          ValueDiscDist: Math.round(parseFloat(row.ValueDiscDist || 0) * 100) / 100,
          ValueDiscPrinc: Math.round(parseFloat(row.ValueDiscPrinc || 0) * 100) / 100,
        }

        worksheet.addRow({
          no: idx + 1,
          ...cleanRow,
        })
      })

      // Calculate total rows added (header is row 4, so data starts from row 5)
      const totalRowNumber = worksheet.lastRow.number + 1

      // Add total label
      worksheet.mergeCells(`A${totalRowNumber}:R${totalRowNumber}`)
      worksheet.getCell(`A${totalRowNumber}`).value = 'TOTAL'
      worksheet.getCell(`A${totalRowNumber}`).alignment = {
        horizontal: 'center',
        vertical: 'middle',
      }
      worksheet.getCell(`A${totalRowNumber}`).font = { bold: true }

      // Add formula-based totals
      worksheet.getCell(`S${totalRowNumber}`).value = { formula: `SUM(S7:S${totalRowNumber - 1})` } // HNA Base Satuan Terkecil
      worksheet.getCell(`T${totalRowNumber}`).value = { formula: `SUM(T7:T${totalRowNumber - 1})` } // HNA Base Price
      worksheet.getCell(`U${totalRowNumber}`).value = { formula: `SUM(U7:U${totalRowNumber - 1})` } // HNA Jual
      worksheet.getCell(`V${totalRowNumber}`).value = { formula: `SUM(V7:V${totalRowNumber - 1})` } // Qty
      worksheet.getCell(`W${totalRowNumber}`).value = { formula: `SUM(W7:W${totalRowNumber - 1})` } // Qty Satuan Terkecil
      worksheet.getCell(`Y${totalRowNumber}`).value = { formula: `SUM(Y7:Y${totalRowNumber - 1})` } // ValueBase Price
      worksheet.getCell(`Z${totalRowNumber}`).value = { formula: `SUM(Z7:Z${totalRowNumber - 1})` } // Value HNA Jual
      worksheet.getCell(`AA${totalRowNumber}`).value = {
        formula: `SUM(AA7:AA${totalRowNumber - 1})`,
      } // ValueDiscDistributor
      worksheet.getCell(`AB${totalRowNumber}`).value = {
        formula: `SUM(AB7:AB${totalRowNumber - 1})`,
      } // ValueDiscPrinciple
      worksheet.getCell(`AC${totalRowNumber}`).value = {
        formula: `SUM(AC7:AC${totalRowNumber - 1})`,
      } // ValueDiscDistributor
      worksheet.getCell(`AD${totalRowNumber}`).value = {
        formula: `SUM(AD7:AD${totalRowNumber - 1})`,
      } // ValueDiscPrinciple

      // Optional: bold all total row
      worksheet.getRow(totalRowNumber).font = { bold: true }

      // Optional: Freeze title and header
      worksheet.views = [{ state: 'frozen', ySplit: 6 }]

      worksheet.autoFilter = {
        from: 'A6',
        to: 'AQ6',
      }

      // Generate and save
      const buffer = await workbook.xlsx.writeBuffer()
      saveAs(new Blob([buffer]), 'Laporan Penjualan SDL ' + startDate + ' - ' + endDate + '.xlsx')
    } catch (error) {
      alert('Gagal mengunduh data!')
      console.error('Error exporting to Excel:', error)
    } finally {
      document.body.style.cursor = 'default'
    }
  }

  const exportToPDF = async () => {
    if (rangeError) return alert(rangeError)
    try {
      document.body.style.cursor = 'wait'

      const response = await fetchSales(
        1,
        1000000,
        search,
        selectedCabang,
        selectedSupplier,
        selectedBarang,
        startDate,
        endDate,
      )

      const allData = response.data

      // Define columns
      const headers = [
        'No',
        'Cabang',
        'Kepala Cabang',
        'Area',
        'Salesman',
        'Supervisor',
        'Rayon',
        'Tgl Faktur',
        'No Faktur',
        'Group Customer',
        'Badan Usaha',
        'Kode Customer',
        'Nama Customer',
        'Alamat',
        'Kode Item',
        'Nama Item',
        'Supplier',
        'Nama Business Centre',
        'HNA Base Price',
        'HNA Jual',
        'Qty',
        'Satuan',
        'Value Base Price',
        'Value HNA Jual',
        'Value Nett',
        'Total Value Disc',
        'Value Disc Distributor',
        'Value Disc Principle',
        'Total Disc %',
        'Disc Dist %',
        'Disc Princ %',
        'Batch Number',
        'Tgl Expired',
        'Province',
        'Regency',
        'District',
        'Village',
        'Tipe Jual',
        'NoSP',
        'Kode Promosi',
        'Surat Keluar/No. DPL/F',
      ]

      // Define which columns to right-align
      const rightAlignHeaders = [
        'HNA Base Price',
        'HNA Jual',
        'Qty',
        'Value Base Price',
        'Value HNA Jual',
        'Value Nett',
        'Total Value Disc',
        'Value Disc Distributor',
        'Value Disc Principle',
        'Total Disc %',
        'Disc Dist %',
        'Disc Princ %',
      ]

      const rightAlignIndices = rightAlignHeaders.map((h) => headers.indexOf(h))

      // Prepare table body and apply alignment
      const body = [
        // Header Row with Alignment
        headers.map((header, idx) => ({
          text: header,
          alignment: rightAlignIndices.includes(idx) ? 'right' : 'left',
        })),
        // Data Rows with Alignment
        ...allData.map((row, idx) =>
          [
            idx + 1,
            row.NamaDept,
            row.KepalaCabang,
            row.KodeWil,
            row.NamaSales,
            row.NamaSpv,
            row.RayonName,
            row.TglFaktur,
            row.NoBukti,
            row.CustomerGroupName,
            row.BusinessEntityName,
            row.KodeLgn,
            row.NamaLgn,
            row.Alamat1,
            row.KodeItem,
            row.NamaBarang,
            row.NamaSupplier,
            row.BusinessCentreName,
            formatThousand(parseFloat(row.Hna || 0).toFixed(2)),
            formatThousand(parseFloat(row.Qty || 0).toFixed(2)),
            row.SatuanNs,
            formatThousand(parseFloat(row.ValueHNA || 0).toFixed(2)),
            formatThousand(parseFloat(row.ValueNett || 0).toFixed(2)),
            formatThousand(parseFloat(row.TotalValueDisc || 0).toFixed(2)),
            formatThousand(parseFloat(row.ValueDiscDist || 0).toFixed(2)),
            formatThousand(parseFloat(row.ValueDiscPrinc || 0).toFixed(2)),
            formatThousand(parseFloat(row.TotalDiscPsn || 0).toFixed(2)),
            formatThousand(parseFloat(row.DiscDistPsn || 0).toFixed(2)),
            formatThousand(parseFloat(row.DiscPrincPsn || 0).toFixed(2)),
            row.BatchNumber,
            row.TglExpired,
            row.Province,
            row.Regency,
            row.District,
            row.Village,
            row.TipeJual,
            row.PoLanggan,
            row.PromotionCode,
            row.PromotionName,
          ].map((cell, cellIdx) => ({
            text: cell,
            alignment: rightAlignIndices.includes(cellIdx) ? 'right' : 'left',
          })),
        ),
      ]

      // Calculate and add total row
      const totalRowData = {}
      const totalColumnsMap = {
        'HNA Base Price': 'BasePrice',
        'HNA Jual': 'Hna',
        Qty: 'Qty',
        'Value HNA': 'ValueHNA',
        'Value Nett': 'ValueNett',
        'Total Value Disc': 'TotalValueDisc',
        'Value Disc Distributor': 'ValueDiscDist',
        'Value Disc Principle': 'ValueDiscPrinc',
      }

      Object.keys(totalColumnsMap).forEach((header) => {
        const dataKey = totalColumnsMap[header]
        totalRowData[header] = allData.reduce((sum, row) => sum + parseFloat(row[dataKey] || 0), 0)
      })

      const totalRow = headers.map((header, idx) => {
        if (idx === 17) {
          return { text: 'Total', bold: true }
        }
        if (totalColumnsMap[header]) {
          return {
            text: formatThousand(totalRowData[header].toFixed(2)),
            alignment: 'right',
            bold: true,
          }
        }
        return '' // Empty cell for other columns
      })
      body.push(totalRow)

      const docDefinition = {
        content: [
          {
            text: 'Laporan Penjualan PT Satoria Distribusi Lestari',
            style: 'header',
            alignment: 'center',
          },
          {
            text: `Periode ${formatDateToDDMMYYYY(startDate)} s.d. ${formatDateToDDMMYYYY(endDate)}`,
            style: 'subheader',
            alignment: 'center',
            margin: [0, 0, 0, 10],
          },
          {
            text: `Printed at ${getCurrentDateTimeFormatted()} by ${userData?.UserName || '-'}`,
            style: 'printedInfo',
            alignment: 'right',
            margin: [0, 0, 0, 10],
            italics: true,
            fontSize: 8,
          },
          {
            style: 'tableExample',
            table: {
              headerRows: 1, // This makes the header repeat on new pages
              widths: Array(headers.length).fill('auto'),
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
        pageOrientation: 'landscape',
        pageSize: 'A0',
      }

      pdfMake
        .createPdf(docDefinition)
        .download('Laporan Penjualan SDL ' + startDate + ' - ' + endDate + '.pdf')
    } catch (error) {
      alert('Gagal mengunduh PDF!')
      console.error('Error exporting to PDF:', error)
    } finally {
      document.body.style.cursor = 'default'
    }
  }

  const summaryFilters = {
    cabang: selectedCabang,
    supplier: selectedSupplier,
    barang: selectedBarang,
    search,
    startDate,
    endDate,
  }

  return (
    <div data-slot="page" className="flex flex-col gap-6">
      <Card>
        <CardHeader className="border-b">
          <CardTitle>Data Sales</CardTitle>
          {activeTab === 'detail' && (
            <CardAction>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    Export
                    <ChevronDown aria-hidden="true" />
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
          )}
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="gap-6">
            <TabsList>
              <TabsTrigger value="detail">Detail</TabsTrigger>
              {canViewSubdist && <TabsTrigger value="subdist">Summary per Subdist</TabsTrigger>}
              <TabsTrigger value="salesman">Per Cabang Per Salesman</TabsTrigger>
            </TabsList>

            <div className="flex flex-col gap-2">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
                <FilterField label="Cabang" className="lg:col-span-2">
                  <CabangSelector
                    onSelect={(items) => {
                      console.log('Selected items:', items)
                      setSelectedCabang(items)
                    }}
                    fullWidth
                  />
                </FilterField>
                <FilterField label="Supplier" className="lg:col-span-2">
                  <SupplierSelector
                    onSelect={(items) => {
                      console.log('Selected items:', items)
                      setSelectedSupplier(items)
                    }}
                    fullWidth
                  />
                </FilterField>
                <FilterField label="Barang" className="lg:col-span-2">
                  <BarangSelector
                    onSelect={(items) => {
                      console.log('Selected items:', items)
                      setSelectedBarang(items)
                    }}
                    fullWidth
                  />
                </FilterField>
                <FilterField
                  label="Jenis periode"
                  htmlFor="penjualan-period-mode"
                  className="lg:col-span-2"
                >
                  <Select
                    value={String(periodMode)}
                    onValueChange={(value) => changePeriodMode(value)}
                  >
                    <SelectTrigger id="penjualan-period-mode" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem value="bulan">Periode bulanan</SelectItem>
                        <SelectItem value="tanggal">Rentang tanggal</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </FilterField>
                {periodMode === 'bulan' ? (
                  <FilterField label="Bulan" htmlFor="penjualan-month" className="lg:col-span-2">
                    <Select value={String(month)} onValueChange={(value) => applyMonth(value)}>
                      <SelectTrigger id="penjualan-month" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {MONTH_OPTIONS.map((m) => (
                            <SelectItem key={m.value} value={String(m.value)}>
                              {m.label}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </FilterField>
                ) : (
                  <>
                    <FilterField
                      label="Tanggal mulai"
                      htmlFor="penjualan-start"
                      className="lg:col-span-2"
                    >
                      <Input
                        id="penjualan-start"
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        aria-invalid={rangeError ? true : undefined}
                      />
                    </FilterField>
                    <FilterField
                      label="Tanggal akhir"
                      htmlFor="penjualan-end"
                      className="lg:col-span-2"
                    >
                      <Input
                        id="penjualan-end"
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        aria-invalid={rangeError ? true : undefined}
                      />
                    </FilterField>
                  </>
                )}
                <FilterField label="Search" htmlFor="penjualan-search" className="lg:col-span-12">
                  <InputGroup>
                    <InputGroupAddon>
                      <Search aria-hidden="true" />
                    </InputGroupAddon>
                    <InputGroupInput
                      id="penjualan-search"
                      type="text"
                      placeholder="Search by name or code"
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value)
                        loadDataSales(
                          1,
                          perPage,
                          e.target.value,
                          selectedCabang,
                          selectedSupplier,
                          selectedBarang,
                          startDate,
                          endDate,
                        ) // Ensure it loads page 1
                      }}
                    />
                  </InputGroup>
                </FilterField>
              </div>
              {rangeError && <div className="text-sm text-destructive">{rangeError}</div>}
            </div>

            {/* forceMount keeps each tab mounted (and its loaded data) like the old CTabPane did */}
            <TabsContent value="detail" forceMount className="data-[state=inactive]:hidden">
              <DataTable
                dense
                title="Sales List"
                columns={column}
                data={data}
                progressPending={loading}
                pagination
                paginationServer
                paginationTotalRows={totalRows}
                onChangeRowsPerPage={handlePerRowsChange}
                onChangePage={handlePageChange}
                button
              />
            </TabsContent>
            {canViewSubdist && (
              <TabsContent value="subdist" forceMount className="data-[state=inactive]:hidden">
                <PenjualanSummarySubdist
                  active={activeTab === 'subdist'}
                  rangeError={rangeError}
                  filters={summaryFilters}
                />
              </TabsContent>
            )}
            <TabsContent value="salesman" forceMount className="data-[state=inactive]:hidden">
              <PenjualanSummarySalesman
                active={activeTab === 'salesman'}
                rangeError={rangeError}
                filters={summaryFilters}
              />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}

export default Penjualan
