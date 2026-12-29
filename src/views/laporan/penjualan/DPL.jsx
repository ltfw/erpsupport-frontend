import { useEffect, useState, useCallback } from 'react'
import pdfMake from 'pdfmake/build/pdfmake'
import 'pdfmake/build/vfs_fonts'
import { ChevronDown, FileSpreadsheet, FileText, Search } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import ExcelJS from 'exceljs'
import { saveAs } from 'file-saver'
import { DataTable } from 'src/components'
import axios from 'axios'
import {
  formatDateToDDMMYYYY,
  getCurrentDateFormatted,
  getCurrentDateTimeFormatted,
} from '../../../utils/Date'
import CabangSelector from '../../modals/CabangSelector'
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

const ENDPOINT_URL = import.meta.env.VITE_BACKEND_URL

const DPL = () => {
  const formatThousand = (num) => {
    if (num == null || isNaN(num)) return ''
    return Number(num).toLocaleString('id-ID', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  }
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [totalRows, setTotalRows] = useState(0)
  const [perPage, setPerPage] = useState(10)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')

  const [selectedCabang, setSelectedCabang] = useState([])
  const [discountFilter, setDiscountFilter] = useState('All')
  const [startDate, setStartDate] = useState(`${new Date().getFullYear()}-01-01`)
  const [endDate, setEndDate] = useState(`${new Date().getFullYear()}-12-31`)

  const userData = JSON.parse(localStorage.getItem('user'))

  const column = [
    {
      name: 'No',
      selector: (row, index) => (page - 1) * perPage + index + 1,
      sortable: true,
      width: '5%',
    },
    { name: 'NamaDept', selector: (row) => row.NamaDept, sortable: true, wrap: true },
    { name: 'PromotionName', selector: (row) => row.PromotionName, sortable: true, wrap: true },
    { name: 'StartDate', selector: (row) => row.StartDate, sortable: true, wrap: true },
    { name: 'EndDate', selector: (row) => row.EndDate, sortable: true, wrap: true },
    { name: 'KodeItem', selector: (row) => row.KodeItem, sortable: true, wrap: true },
    { name: 'NamaItem', selector: (row) => row.NamaItem, sortable: true, wrap: true },
    { name: 'HNA', selector: (row) => formatThousand(row.hna), sortable: true },
    {
      name: 'Disc Principle',
      selector: (row) => formatThousand(row.discountprincipal),
      sortable: true,
    },
    {
      name: 'Disc Distributor',
      selector: (row) => formatThousand(row.discountdistributor),
      sortable: true,
    },
    {
      name: 'Support Disc',
      selector: (row) => formatThousand(row.supportdiscount),
      sortable: true,
    },
  ]

  // ---- API call ----
  const fetchDPL = useCallback(
    async (
      page,
      perPage,
      keyword = '',
      cabangIds = [],
      discountStatus = 'All',
      startDate = null,
      endDate = null,
    ) => {
      const params = new URLSearchParams()
      params.append('page', page)
      params.append('per_page', perPage)
      if (keyword) params.append('search', keyword)
      if (cabangIds.length > 0) params.append('cabang', cabangIds.join(','))
      if (startDate) params.append('start_date', startDate)
      if (endDate) params.append('end_date', endDate)

      const response = await axios.get(`${ENDPOINT_URL}sales/dpl?${params.toString()}`)
      return {
        data: response.data.data,
        customerData: response.data.customerData,
        total: response.data.pagination.total,
      }
    },
    [],
  )

  const loadDataDPL = useCallback(
    async (page, perPage, keyword, cabangIds, discountStatus, startDate, endDate) => {
      setLoading(true)
      setPage(page)
      try {
        const fetchData = await fetchDPL(
          page,
          perPage,
          keyword,
          cabangIds,
          discountStatus,
          startDate,
          endDate,
        )
        setData(fetchData.data)
        setTotalRows(fetchData.total)
      } finally {
        setLoading(false)
      }
    },
    [fetchDPL],
  )

  // ---- Load once on mount + when filters/search change ----
  useEffect(() => {
    loadDataDPL(page, perPage, search, selectedCabang, discountFilter, startDate, endDate)
  }, [page, perPage, search, selectedCabang, discountFilter, startDate, endDate, loadDataDPL])

  // ---- Handlers ----
  const handlePageChange = (newPage) => {
    setPage(newPage)
  }

  const handlePerRowsChange = (newPerPage, newPage) => {
    setPerPage(newPerPage)
    setPage(newPage)
  }

  // ---- Search ----
  const handleSearchChange = (e) => {
    setSearch(e.target.value)
    setPage(1)
  }

  const exportToExcel = async () => {
    document.body.style.cursor = 'wait'
    try {
      const response = await fetchDPL(
        1,
        -1,
        search,
        selectedCabang,
        discountFilter,
        startDate,
        endDate,
      )
      const allData = response.data
      const customerData = response.customerData

      const workbook = new ExcelJS.Workbook()

      // --- SHEET 1: ITEMS ---
      const worksheet = workbook.addWorksheet('DPL Items')

      // Row 2: Title
      worksheet.mergeCells('A2:I2')
      worksheet.getCell('A2').value = 'Laporan DPL - Items'
      worksheet.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' }
      worksheet.getCell('A2').font = { size: 16, bold: true }
      worksheet.mergeCells('A3:I3')
      worksheet.getCell('A3').value =
        'Periode ' + formatDateToDDMMYYYY(startDate) + ' s/d ' + formatDateToDDMMYYYY(endDate)
      worksheet.getCell('A3').alignment = { horizontal: 'center', vertical: 'middle' }
      worksheet.getCell('A3').font = { size: 16, bold: true }

      // Row 4: Export info
      worksheet.mergeCells('A4:I4')
      worksheet.getCell('A4').value =
        `Exported at ${getCurrentDateTimeFormatted()} by ${userData?.UserName || '-'}`
      worksheet.getCell('A4').alignment = { horizontal: 'right', vertical: 'middle' }
      worksheet.getCell('A4').font = { italic: true, size: 10 }
      worksheet.mergeCells('A5:I5')

      // Set column widths
      worksheet.columns = [
        { key: 'no', width: 6 },
        { key: 'NamaDept', width: 12 },
        { key: 'PromotionName', width: 15 },
        { key: 'StartDate', width: 12 },
        { key: 'EndDate', width: 12 },
        { key: 'KodeItem', width: 15 },
        { key: 'NamaItem', width: 25 },
        { key: 'hna', width: 12, style: { numFmt: '#,##0.00' } },
        { key: 'discountprincipal', width: 12, style: { numFmt: '#,##0.00' } },
        { key: 'discountdistributor', width: 12, style: { numFmt: '#,##0.00' } },
        { key: 'supportdiscount', width: 12, style: { numFmt: '#,##0.00' } },
      ]

      // Row 5: Write headers manually
      worksheet.addRow([
        'No',
        'NamaDept',
        'PromotionName',
        'StartDate',
        'EndDate',
        'KodeItem',
        'NamaItem',
        'HNA',
        'Disc Principle',
        'Disc Distributor',
        'Support Disc',
      ])

      // Row 6+: Add data
      allData.forEach((row, idx) => {
        worksheet.addRow({
          no: idx + 1,
          ...row,
        })
      })

      // Freeze title and header
      worksheet.views = [{ state: 'frozen', ySplit: 6 }]

      worksheet.autoFilter = {
        from: 'A6',
        to: 'K6',
      }

      // --- SHEET 2: CUSTOMERS ---
      const wsCustomers = workbook.addWorksheet('DPL Customers')

      wsCustomers.mergeCells('A2:G2')
      wsCustomers.getCell('A2').value = 'Laporan DPL - Customers'
      wsCustomers.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' }
      wsCustomers.getCell('A2').font = { size: 16, bold: true }
      wsCustomers.mergeCells('A3:G3')
      wsCustomers.getCell('A3').value =
        'Periode ' + formatDateToDDMMYYYY(startDate) + ' s/d ' + formatDateToDDMMYYYY(endDate)
      wsCustomers.getCell('A3').alignment = { horizontal: 'center', vertical: 'middle' }
      wsCustomers.getCell('A3').font = { size: 16, bold: true }

      wsCustomers.mergeCells('A4:G4')
      wsCustomers.getCell('A4').value =
        `Exported at ${getCurrentDateTimeFormatted()} by ${userData?.UserName || '-'}`
      wsCustomers.getCell('A4').alignment = { horizontal: 'right', vertical: 'middle' }
      wsCustomers.getCell('A4').font = { italic: true, size: 10 }
      wsCustomers.mergeCells('A5:G5')

      wsCustomers.columns = [
        { key: 'no', width: 6 },
        { key: 'NamaDept', width: 12 },
        { key: 'PromotionName', width: 25 },
        { key: 'StartDate', width: 12 },
        { key: 'EndDate', width: 12 },
        { key: 'KodeLgn', width: 15 },
        { key: 'NamaLgn', width: 25 },
      ]

      wsCustomers.addRow([
        'No',
        'NamaDept',
        'PromotionName',
        'StartDate',
        'EndDate',
        'KodeLgn',
        'NamaLgn',
      ])

      customerData.forEach((row, idx) => {
        wsCustomers.addRow({
          no: idx + 1,
          ...row,
        })
      })

      wsCustomers.views = [{ state: 'frozen', ySplit: 6 }]
      wsCustomers.autoFilter = { from: 'A6', to: 'G6' }

      // Generate and save
      const buffer = await workbook.xlsx.writeBuffer()
      saveAs(
        new Blob([buffer]),
        'Laporan DPL ' +
          formatDateToDDMMYYYY(startDate) +
          ' s.d ' +
          formatDateToDDMMYYYY(endDate) +
          '.xlsx',
      )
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

      const response = await fetchDPL(
        1,
        -1,
        search,
        selectedCabang,
        discountFilter,
        startDate,
        endDate,
      )

      const allData = response.data

      // Define columns
      const headers = [
        { text: 'No', bold: true, fillColor: '#f2f2f2', alignment: 'center', margin: [0, 5, 0, 5] },
        { text: 'NamaDept', bold: true, fillColor: '#f2f2f2', margin: [0, 5, 0, 5] },
        { text: 'PromotionName', bold: true, fillColor: '#f2f2f2', margin: [0, 5, 0, 5] },
        { text: 'StartDate', bold: true, fillColor: '#f2f2f2', margin: [0, 5, 0, 5] },
        { text: 'EndDate', bold: true, fillColor: '#f2f2f2', margin: [0, 5, 0, 5] },
        { text: 'KodeItem', bold: true, fillColor: '#f2f2f2', margin: [0, 5, 0, 5] },
        { text: 'NamaItem', bold: true, fillColor: '#f2f2f2', margin: [0, 5, 0, 5] },
        { text: 'HNA', bold: true, fillColor: '#f2f2f2', alignment: 'right', margin: [0, 5, 0, 5] },
        {
          text: 'Disc Principle',
          bold: true,
          fillColor: '#f2f2f2',
          alignment: 'right',
          margin: [0, 5, 0, 5],
        },
        {
          text: 'Disc Distributor',
          bold: true,
          fillColor: '#f2f2f2',
          alignment: 'right',
          margin: [0, 5, 0, 5],
        },
        {
          text: 'Support Disc',
          bold: true,
          fillColor: '#f2f2f2',
          alignment: 'right',
          margin: [0, 5, 0, 5],
        },
      ]

      // Prepare table body
      const grandTotalDiscountPrinciple = allData.reduce(
        (sum, row) => sum + (parseFloat(row.discountprincipal) || 0),
        0,
      )
      const grandTotalDiscountDistributor = allData.reduce(
        (sum, row) => sum + (parseFloat(row.discountdistributor) || 0),
        0,
      )
      const grandTotalSupportDiscount = allData.reduce(
        (sum, row) => sum + (parseFloat(row.supportdiscount) || 0),
        0,
      )

      const body = [
        headers,
        ...allData.map((row, idx) => [
          { text: idx + 1, alignment: 'center', margin: [0, 5, 0, 5] },
          { text: row.NamaDept ?? '', margin: [0, 5, 0, 5] },
          { text: row.PromotionName ?? '', margin: [0, 5, 0, 5] },
          { text: row.StartDate ?? '', margin: [0, 5, 0, 5] },
          { text: row.EndDate ?? '', margin: [0, 5, 0, 5] },
          { text: row.KodeItem ?? '', margin: [0, 5, 0, 5] },
          { text: row.NamaItem ?? '', margin: [0, 5, 0, 5] },
          { text: formatThousand(row.hna), alignment: 'right', margin: [0, 5, 0, 5] },
          { text: formatThousand(row.discountprincipal), alignment: 'right', margin: [0, 5, 0, 5] },
          {
            text: formatThousand(row.discountdistributor),
            alignment: 'right',
            margin: [0, 5, 0, 5],
          },
          { text: formatThousand(row.supportdiscount), alignment: 'right', margin: [0, 5, 0, 5] },
        ]),
      ]

      const docDefinition = {
        content: [
          {
            text: 'Laporan DPL',
            style: 'header',
            alignment: 'center',
          },
          {
            text: `Periode ${formatDateToDDMMYYYY(startDate)} s/d ${formatDateToDDMMYYYY(endDate)}`,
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
            columns: [
              { width: '*', text: '' },
              {
                width: 'auto',
                style: 'tableExample',
                table: {
                  headerRows: 1,
                  widths: 'auto',
                  body: body,
                },
                layout: {
                  fillColor: function (rowIndex, node, columnIndex) {
                    return rowIndex === 0 ? '#f2f2f2' : null
                  },
                  hLineWidth: function () {
                    return 1
                  },
                  vLineWidth: function () {
                    return 1
                  },
                  hLineColor: function () {
                    return '#000'
                  },
                  vLineColor: function () {
                    return '#000'
                  },
                  paddingLeft: function () {
                    return 4
                  },
                  paddingRight: function () {
                    return 4
                  },
                  paddingTop: function () {
                    return 4
                  },
                  paddingBottom: function () {
                    return 4
                  },
                },
              },
              { width: '*', text: '' },
            ],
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
        pageSize: 'A4',
      }

      pdfMake
        .createPdf(docDefinition)
        .download(
          'Laporan DPL ' +
            formatDateToDDMMYYYY(startDate) +
            ' s.d ' +
            formatDateToDDMMYYYY(endDate) +
            '.pdf',
        )
    } catch (error) {
      alert('Gagal mengunduh PDF!')
      console.error('Error exporting to PDF:', error)
    } finally {
      document.body.style.cursor = 'default'
    }
  }

  return (
    <div data-slot="page" className="flex flex-col gap-6">
      <Card>
        <CardHeader className="border-b">
          <CardTitle>Laporan DPL</CardTitle>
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
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
            <FilterField label="Cabang" className="lg:col-span-2">
              <CabangSelector onSelect={setSelectedCabang} fullWidth />
            </FilterField>
            <FilterField label="Tanggal awal" htmlFor="dpl-start" className="lg:col-span-2">
              <Input
                id="dpl-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </FilterField>
            <FilterField label="Tanggal akhir" htmlFor="dpl-end" className="lg:col-span-2">
              <Input
                id="dpl-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </FilterField>
            <FilterField label="Cari" htmlFor="dpl-search" className="lg:col-span-6">
              <InputGroup>
                <InputGroupAddon>
                  <Search aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  id="dpl-search"
                  type="search"
                  placeholder="Search by name or code"
                  value={search}
                  onChange={handleSearchChange}
                />
              </InputGroup>
            </FilterField>
          </div>

          <DataTable
            dense
            title="Daftar DPL"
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
    </div>
  )
}

export default DPL
