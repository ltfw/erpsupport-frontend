import { useEffect, useState } from 'react'
import pdfMake from 'pdfmake/build/pdfmake'
import 'pdfmake/build/vfs_fonts'
import { ChevronDown, CloudUpload, FileSpreadsheet, FileText, History, Search } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import ExcelJS from 'exceljs'
import { saveAs } from 'file-saver'
import { DataTable } from 'src/components'
import axios from 'axios'
import { formatDateToDDMMYYYY, getCurrentDateFormatted } from '../../../utils/Date'
import CabangSelector from '../../modals/CabangSelector'
import SupplierSelector from '../../modals/SupplierSelector'
import BarangSelector from '../../modals/BarangSelector'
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
import { Spinner } from '@/components/ui/spinner'
import StockPushLogModal from './StockPushLogModal'
const ENDPOINT_URL = import.meta.env.VITE_BACKEND_URL

const Persediaan = () => {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [totalRows, setTotalRows] = useState(0)
  const [perPage, setPerPage] = useState(10)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')

  const [selectedBarang, setSelectedBarang] = useState([])
  const [selectedCabang, setSelectedCabang] = useState([])
  const [selectedSupplier, setSelectedSupplier] = useState([])
  const [endDate, setEndDate] = useState(getCurrentDateFormatted())
  const [pushing, setPushing] = useState(false)
  const [showPushLog, setShowPushLog] = useState(false)

  const column = [
    {
      name: 'No',
      selector: (row, index) => (page - 1) * perPage + index + 1,
      sortable: true,
      width: '6%',
    },
    {
      name: 'Business Center',
      selector: (row) => row.BusinessCentreName,
      sortable: true,
    },
    {
      name: 'Kode Gudang',
      selector: (row) => row.KodeGudang,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Nama Gudang',
      selector: (row) => row.NamaGudang,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Kode Barang',
      selector: (row) => row.KodeItem,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Nama Barang',
      selector: (row) => row.NamaBarang,
      sortable: true,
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
      name: 'Qty Primary',
      selector: (row) => row.Qty,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Qty Secondary',
      selector: (row) => row.SumQtySecondary,
      sortable: true,
      wrap: true,
    },
  ]

  const loadDataPersediaan = async (
    page,
    perPage,
    cabangIds = [],
    supplierIds = [],
    barangIds = [],
    searchValue = '',
  ) => {
    setLoading(true)
    setPage(page)
    const fetchData = await fetchPersediaan(
      page,
      perPage,
      cabangIds,
      supplierIds,
      barangIds,
      searchValue,
    )
    setData(fetchData.data)
    setTotalRows(fetchData.total)
    setLoading(false)
  }

  const fetchPersediaan = async (
    page,
    perPage,
    cabangIds = [],
    supplierIds = [],
    barangIds = [],
    searchValue = '',
  ) => {
    console.log(
      'fetchPersediaan called with page:',
      page,
      'cabangIds:',
      cabangIds,
      'supplierIds:',
      supplierIds,
      'barangIds:',
      barangIds,
      'endDate:',
      endDate,
      'search:',
      searchValue,
    )
    const params = new URLSearchParams()
    params.append('page', page)
    params.append('per_page', perPage)

    if (searchValue) params.append('search', searchValue)

    if (cabangIds.length > 0) {
      params.append('cabang', cabangIds.join(',')) // or whatever your API expects
    }
    if (supplierIds.length > 0) {
      params.append('vendor', supplierIds.join(',')) // or whatever your API expects
    }
    if (barangIds.length > 0) {
      params.append('barang', barangIds.join(',')) // or whatever your API expects
    }
    if (endDate) {
      params.append('date', endDate)
    }

    const response = await axios.get(`${ENDPOINT_URL}stocks/perbatch?${params.toString()}`)

    return { data: response.data.data, total: response.data.pagination.total }
  }

  const handlePageChange = (page) => {
    loadDataPersediaan(page, perPage, selectedCabang, selectedSupplier, selectedBarang, search)
  }

  const handlePerRowsChange = async (newPerPage, page) => {
    setPerPage(newPerPage)
    loadDataPersediaan(page, newPerPage, selectedCabang, selectedSupplier, selectedBarang, search)
  }

  useEffect(() => {
    setPerPage(perPage)
    if (endDate) {
      loadDataPersediaan(1, perPage, selectedCabang, selectedSupplier, selectedBarang, search)
      loadDataPersediaan(1, perPage, selectedCabang, selectedSupplier, selectedBarang, search)
    }
  }, [perPage, selectedCabang, selectedSupplier, selectedBarang, endDate, search])

  const exportToExcel = async () => {
    document.body.style.cursor = 'wait'
    try {
      const response = await fetchPersediaan(
        1,
        1000000,
        selectedCabang,
        selectedSupplier,
        selectedBarang,
        search,
      )
      const allData = response.data

      const workbook = new ExcelJS.Workbook()
      const worksheet = workbook.addWorksheet('Sales')

      // Row 2: Title
      worksheet.mergeCells('A2:J2')
      worksheet.getCell('A2').value = 'Laporan Persediaan Barang Per Batch'
      worksheet.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' }
      worksheet.getCell('A2').font = { size: 16, bold: true }
      worksheet.mergeCells('A3:J3')
      worksheet.getCell('A3').value = 'Periode per ' + formatDateToDDMMYYYY(endDate)
      worksheet.getCell('A3').alignment = { horizontal: 'center', vertical: 'middle' }
      worksheet.getCell('A3').font = { size: 16, bold: true }

      // Set column widths only (DO NOT use headers here!)
      worksheet.columns = [
        { key: 'no', width: 6 },
        { key: 'BusinessCentreName', width: 15 },
        { key: 'KodeGudang', width: 18 },
        { key: 'NamaGudang', width: 10 },
        { key: 'KodeItem', width: 15 },
        { key: 'NamaBarang', width: 15 },
        { key: 'BatchNumber', width: 15 },
        { key: 'TglExpired', width: 15 },
        { key: 'Qty', width: 15 },
        { key: 'SumQtySecondary', width: 15 },
      ]

      const numberFormatThousand = '#,##0' // Format: 1,000

      const columnsToFormat = ['Qty', 'SumQtySecondary']

      columnsToFormat.forEach((key) => {
        const column = worksheet.getColumn(key)
        column.numFmt = numberFormatThousand
      })

      // Row 3: Write headers manually
      worksheet.addRow([
        'No',
        'BusinessCentreName',
        'KodeGudang',
        'NamaGudang',
        'KodeItem',
        'NamaBarang',
        'BatchNumber',
        'TglExpired',
        'Qty',
        'Qty Secondary',
      ])

      // Row 4+: Add data
      allData.forEach((row, idx) => {
        worksheet.addRow({
          no: idx + 1,
          ...row,
        })
      })

      // Calculate total rows added (header is row 4, so data starts from row 5)
      const totalRowNumber = worksheet.lastRow.number + 1

      // Add total label
      worksheet.mergeCells(`A${totalRowNumber}:H${totalRowNumber}`)
      worksheet.getCell(`A${totalRowNumber}`).value = 'TOTAL'
      worksheet.getCell(`A${totalRowNumber}`).alignment = {
        horizontal: 'center',
        vertical: 'middle',
      }
      worksheet.getCell(`A${totalRowNumber}`).font = { bold: true }

      // Add formula-based totals
      worksheet.getCell(`I${totalRowNumber}`).value = { formula: `SUM(I5:S${totalRowNumber - 1})` } // Qty
      worksheet.getCell(`J${totalRowNumber}`).value = { formula: `SUM(J5:J${totalRowNumber - 1})` } // Qty Secondary

      // Optional: bold all total row
      worksheet.getRow(totalRowNumber).font = { bold: true }

      // Optional: Freeze title and header
      worksheet.views = [{ state: 'frozen', ySplit: 4 }]

      worksheet.autoFilter = {
        from: 'A4',
        to: 'J4',
      }

      // Generate and save
      const buffer = await workbook.xlsx.writeBuffer()
      saveAs(new Blob([buffer]), 'Persediaan per' + formatDateToDDMMYYYY(endDate) + '.xlsx')
    } catch (error) {
      alert('Gagal mengunduh data!')
      console.error('Error exporting to Excel:', error)
    } finally {
      document.body.style.cursor = 'default'
    }
  }

  const exportToPDF = async () => {
    try {
      document.body.style.cursor = 'wait'

      const response = await fetchPersediaan(
        1,
        1000000,
        selectedCabang,
        selectedSupplier,
        selectedBarang,
        endDate,
        search,
      )

      const allData = response.data

      // Define columns
      const headers = [
        'No',
        'BusinessCentreName',
        'KodeGudang',
        'NamaGudang',
        'KodeItem',
        'NamaBarang',
        'BatchNumber',
        'TglExpired',
        'Qty',
        'Qty Secondary',
      ]

      // Prepare table body
      const body = [
        headers,
        ...allData.map((row, idx) => [
          idx + 1,
          row.BusinessCentreName,
          row.KodeGudang,
          row.NamaGudang,
          row.KodeItem,
          row.NamaBarang,
          row.BatchNumber,
          row.TglExpired,
          parseFloat(row.Qty || 0).toFixed(2),
          parseFloat(row.SumQtySecondary || 0).toFixed(2),
        ]),
      ]

      const docDefinition = {
        content: [
          {
            text: 'Laporan Persediaan Barang Per Batch',
            style: 'header',
            alignment: 'center',
          },
          {
            text: `Periode per ${formatDateToDDMMYYYY(endDate)}`,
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
        .download('Persediaan per' + formatDateToDDMMYYYY(endDate) + '.pdf')
    } catch (error) {
      alert('Gagal mengunduh PDF!')
      console.error('Error exporting to PDF:', error)
    } finally {
      document.body.style.cursor = 'default'
    }
  }

  // Export data dengan skema payload push stok (distributor_code, item_name, qty, unit, batch_no, expired_date, received_date)
  const exportPushStockToExcel = async () => {
    document.body.style.cursor = 'wait'
    try {
      // Tanggal mengikuti rule backend: H-1, hari Senin ambil data Sabtu
      const {
        data: { date: stockDate },
      } = await axios.get(`${ENDPOINT_URL}stocks/perbatch/push-date`)
      const { data: payload } = await axios.get(`${ENDPOINT_URL}stocks/perbatch/push-preview`, {
        params: { date: stockDate },
      })

      const workbook = new ExcelJS.Workbook()
      const worksheet = workbook.addWorksheet('Push Stok')

      worksheet.mergeCells('A2:H2')
      worksheet.getCell('A2').value = 'Data Push Stok Per Batch'
      worksheet.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' }
      worksheet.getCell('A2').font = { size: 16, bold: true }
      worksheet.mergeCells('A3:H3')
      worksheet.getCell('A3').value = 'Stock date ' + formatDateToDDMMYYYY(payload.stock_date)
      worksheet.getCell('A3').alignment = { horizontal: 'center', vertical: 'middle' }
      worksheet.getCell('A3').font = { size: 16, bold: true }

      worksheet.columns = [
        { key: 'no', width: 6 },
        { key: 'distributor_code', width: 18 },
        { key: 'item_name', width: 50 },
        { key: 'qty', width: 12 },
        { key: 'unit', width: 10 },
        { key: 'batch_no', width: 18 },
        { key: 'expired_date', width: 14 },
        { key: 'received_date', width: 14 },
      ]
      worksheet.getColumn('qty').numFmt = '#,##0'

      worksheet.addRow([
        'No',
        'distributor_code',
        'item_name',
        'qty',
        'unit',
        'batch_no',
        'expired_date',
        'received_date',
      ])
      worksheet.getRow(4).font = { bold: true }

      let no = 0
      payload.branches.forEach((branch) => {
        branch.items.forEach((item) => {
          worksheet.addRow({ no: ++no, distributor_code: branch.distributor_code, ...item })
        })
      })

      worksheet.views = [{ state: 'frozen', ySplit: 4 }]
      worksheet.autoFilter = { from: 'A4', to: 'H4' }

      const buffer = await workbook.xlsx.writeBuffer()
      saveAs(
        new Blob([buffer]),
        'Push Stok per ' + formatDateToDDMMYYYY(payload.stock_date) + '.xlsx',
      )
    } catch (error) {
      console.error('Error exporting push stock to Excel:', error)
      alert(`Gagal mengunduh data push stok: ${error.response?.data?.message || error.message}`)
    } finally {
      document.body.style.cursor = 'default'
    }
  }

  const pushStock = async () => {
    setPushing(true)
    try {
      // Tanggal mengikuti rule backend: H-1, hari Senin ambil data Sabtu
      const {
        data: { date: stockDate },
      } = await axios.get(`${ENDPOINT_URL}stocks/perbatch/push-date`)
      if (
        !window.confirm(
          `Push data stok per batch tanggal ${formatDateToDDMMYYYY(stockDate)} ke Stock API?`,
        )
      )
        return
      const response = await axios.post(`${ENDPOINT_URL}stocks/perbatch/push`, { date: stockDate })
      const { request_id, total_items, branches } = response.data
      alert(
        `Push stok berhasil (${request_id})\n${branches.map((b) => `${b.distributor_code}: ${b.items} item`).join('\n')}\nTotal: ${total_items} item`,
      )
    } catch (error) {
      console.error('Error pushing stock:', error)
      alert(`Gagal push stok: ${error.response?.data?.message || error.message}`)
    } finally {
      setPushing(false)
    }
  }

  return (
    <div data-slot="page" className="flex flex-col gap-6">
      <Card>
        <CardHeader className="border-b">
          <CardTitle>Data Persediaan</CardTitle>
          <CardAction className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowPushLog(true)}>
              <History data-icon="inline-start" aria-hidden="true" />
              Log Push
            </Button>
            <Button size="sm" onClick={pushStock} disabled={pushing}>
              {pushing ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <CloudUpload data-icon="inline-start" aria-hidden="true" />
              )}
              Push Stok
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  Export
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
                  <DropdownMenuItem onSelect={exportPushStockToExcel}>
                    <FileSpreadsheet aria-hidden="true" className="text-success" />
                    Excel (Format Push Stok)
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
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
                className="w-100"
                onSelect={(items) => {
                  console.log('Selected items:', items)
                  setSelectedSupplier(items)
                }}
              />
            </FilterField>
            <FilterField label="Barang" className="lg:col-span-2">
              <BarangSelector
                onSelect={(items) => {
                  console.log('Selected items:', items)
                  setSelectedBarang(items)
                }}
              />
            </FilterField>
            <FilterField label="Tanggal" htmlFor="persediaan-end" className="lg:col-span-2">
              <Input
                id="persediaan-end"
                type="date"
                value={endDate}
                onChange={(e) => e.target.value && setEndDate(e.target.value)}
              />
            </FilterField>
          </div>
          <InputGroup>
            <InputGroupAddon>
              <Search aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              type="text"
              aria-label="Search by Kode Gudang or Nama Gudang"
              placeholder="Search by Kode Gudang or Nama Gudang"
              value={search}
              onChange={(e) => {
                const newSearchValue = e.target.value
                setSearch(newSearchValue)
                setPage(1)
                loadDataPersediaan(
                  1,
                  perPage,
                  selectedCabang,
                  selectedSupplier,
                  selectedBarang,
                  newSearchValue,
                )
              }}
            />
          </InputGroup>

          <DataTable
            dense
            title="Data Barang Per Batch"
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
        </CardContent>
      </Card>
      <StockPushLogModal visible={showPushLog} onClose={() => setShowPushLog(false)} />
    </div>
  )
}

export default Persediaan
