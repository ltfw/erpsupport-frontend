import { useEffect, useState, useCallback } from 'react'
import pdfMake from 'pdfmake/build/pdfmake'
import 'pdfmake/build/vfs_fonts'
import { ChevronDown, FileSpreadsheet, FileText } from 'lucide-react'
import ExcelJS from 'exceljs'
import { saveAs } from 'file-saver'
import { DataTable } from 'src/components'
import axios from 'axios'
import { getCurrentDateTimeFormatted } from '../../../utils/Date'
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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const ENDPOINT_URL = import.meta.env.VITE_BACKEND_URL

// baris akun 710099 (Pendapatan Lain-lain / KLAIM DISKON) ditampilkan dalam kurung
const BRACKET_KODEGL = '710099'
const isBracketRow = (row) => row?.KodeGl === BRACKET_KODEGL

const PNL2 = () => {
  const formatThousand = (num, row) => {
    if (num == null) return ''
    // nilai bertanda kurung (mis. KLAIM DISKON) dibiarkan apa adanya
    if (num.toString().startsWith('(')) return num
    if (isNaN(num)) return ''
    const text = Number(num).toLocaleString('id-ID', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
    return isBracketRow(row) ? `(${text})` : text
  }

  // format kolom angka pada tabel, baris 710099 dibungkus kurung
  const formatCell = (num, row) => {
    if (num == null || num === '') return ''
    if (num.toString().startsWith('(')) return num
    if (isNaN(num)) return num
    const text = parseFloat(num).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
    return isBracketRow(row) ? `(${text})` : text
  }

  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [totalRows, setTotalRows] = useState(0)
  const [perPage, setPerPage] = useState(30)
  const [page, setPage] = useState(1)

  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth() + 1)
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear())
  const [previousYear, setPreviousYear] = useState(new Date().getFullYear() - 1)
  const [selectedCabangs, setSelectedCabangs] = useState([])

  const userData = JSON.parse(localStorage.getItem('user'))

  const column = [
    {
      name: 'No',
      selector: (row, index) => (page - 1) * perPage + index + 1,
      sortable: true,
      width: '4%',
    },
    {
      name: 'Code',
      selector: (row) => row.KodeGl,
      sortable: true,
      wrap: true,
      width: '9%',
    },
    {
      name: 'Description',
      selector: (row) => row.NamaGl,
      sortable: true,
      wrap: true,
      width: '22%',
    },
    {
      name: `Year ${currentYear}`,
      selector: (row) => row.TahunIni,
      cell: (row) => formatCell(row.TahunIni, row),
      sortable: true,
      width: '12%',
      right: true,
    },
    {
      name: `Year ${previousYear}`,
      selector: (row) => row.TahunLalu,
      cell: (row) => formatCell(row.TahunLalu, row),
      sortable: true,
      width: '12%',
      right: true,
    },
    {
      name: 'Growth %',
      selector: (row) => row.Growth ?? '-',
      sortable: true,
      width: '8%',
      right: true,
    },
    {
      name: `YTD ${currentYear}`,
      selector: (row) => row.Ytd,
      cell: (row) => formatCell(row.Ytd, row),
      sortable: true,
      width: '12%',
      right: true,
    },
    {
      name: `YTD ${previousYear}`,
      selector: (row) => row.YtdLalu,
      cell: (row) => formatCell(row.YtdLalu, row),
      sortable: true,
      width: '12%',
      right: true,
    },
    {
      name: 'YTD Growth %',
      selector: (row) => row.GrowthYtd ?? '-',
      sortable: true,
      width: '8%',
      right: true,
    },
  ]

  // ---- API call ----
  const fetchPNL = useCallback(async (page, perPage, month, yearNow, yearPrev, cabangs = []) => {
    const params = new URLSearchParams()
    params.append('page', page)
    params.append('per_page', perPage)
    params.append('bulan', month)
    params.append('tahun_now', yearNow)
    params.append('tahun_prev', yearPrev)
    if (cabangs && cabangs.length > 0) {
      params.append('cabang', cabangs.join(','))
    }

    const response = await axios.get(`${ENDPOINT_URL}pnlv2/report?${params.toString()}`)
    return {
      data: response.data.data,
      total: response.data.pagination.total,
    }
  }, [])

  const loadDataPNL = useCallback(
    async (page, perPage, month, yearNow, yearPrev, cabangs = []) => {
      setLoading(true)
      setPage(page)
      try {
        const fetchData = await fetchPNL(page, perPage, month, yearNow, yearPrev, cabangs)
        setData(fetchData.data)
        setTotalRows(fetchData.total)
      } catch (error) {
        console.error('Error loading PNL data:', error)
        setData([])
        setTotalRows(0)
      } finally {
        setLoading(false)
      }
    },
    [fetchPNL],
  )

  // ---- Load once on mount + when filters change ----
  useEffect(() => {
    loadDataPNL(page, perPage, currentMonth, currentYear, previousYear, selectedCabangs)
  }, [page, perPage, currentMonth, currentYear, previousYear, selectedCabangs, loadDataPNL])

  // ---- Handlers ----
  const handlePageChange = (newPage) => {
    setPage(newPage)
  }

  const handlePerRowsChange = (newPerPage, newPage) => {
    setPerPage(newPerPage)
    setPage(newPage)
  }

  const handleMonthChange = (e) => {
    setCurrentMonth(parseInt(e.target.value))
    setPage(1)
  }

  const handleCurrentYearChange = (e) => {
    const newYear = parseInt(e.target.value)
    setCurrentYear(newYear)
    setPage(1)
  }

  const handlePreviousYearChange = (e) => {
    setPreviousYear(parseInt(e.target.value))
    setPage(1)
  }

  const generateYearOptions = () => {
    const years = []
    const now = new Date().getFullYear()
    for (let i = now - 5; i <= now + 1; i++) {
      years.push(i)
    }
    return years
  }

  const generateMonthOptions = () => {
    const months = [
      { value: 1, label: 'January' },
      { value: 2, label: 'February' },
      { value: 3, label: 'March' },
      { value: 4, label: 'April' },
      { value: 5, label: 'May' },
      { value: 6, label: 'June' },
      { value: 7, label: 'July' },
      { value: 8, label: 'August' },
      { value: 9, label: 'September' },
      { value: 10, label: 'October' },
      { value: 11, label: 'November' },
      { value: 12, label: 'December' },
    ]
    return months
  }

  // nilai untuk sel Excel: dikirim sebagai angka agar numFmt '#,##0.00' berlaku
  const bracketValue = (num, row) => {
    if (num == null || num === '') return num
    if (num.toString().startsWith('(')) return num
    if (isNaN(num)) return num
    const value = Number(num)
    // baris 710099 ditulis dalam kurung, jadi tetap berupa teks
    return isBracketRow(row)
      ? `(${value.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })})`
      : value
  }

  const exportToExcel = async () => {
    document.body.style.cursor = 'wait'
    try {
      const response = await fetchPNL(
        1,
        -1,
        currentMonth,
        currentYear,
        previousYear,
        selectedCabangs,
      )
      const allData = response.data

      const workbook = new ExcelJS.Workbook()
      const worksheet = workbook.addWorksheet('PNL Report')

      // Row 2: Title
      worksheet.mergeCells('A2:I2')
      worksheet.getCell('A2').value = 'Laporan PNL (Profit & Loss)'
      worksheet.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' }
      worksheet.getCell('A2').font = { size: 16, bold: true }

      worksheet.mergeCells('A3:I3')
      const monthName = generateMonthOptions().find((m) => m.value === currentMonth)?.label || ''
      worksheet.getCell('A3').value =
        `Bulan: ${monthName} | Tahun Ini: ${currentYear} | Tahun Lalu: ${previousYear}`
      worksheet.getCell('A3').alignment = { horizontal: 'center', vertical: 'middle' }
      worksheet.getCell('A3').font = { size: 12, bold: true }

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
        { key: 'KodeGl', width: 12 },
        { key: 'NamaGl', width: 35 },
        { key: 'TahunIni', width: 15, style: { numFmt: '#,##0.00' } },
        { key: 'TahunLalu', width: 15, style: { numFmt: '#,##0.00' } },
        { key: 'Growth', width: 12 },
        { key: 'Ytd', width: 18, style: { numFmt: '#,##0.00' } },
        { key: 'YtdLalu', width: 18, style: { numFmt: '#,##0.00' } },
        { key: 'GrowthYtd', width: 14 },
      ]

      // Row 5: Write headers manually
      worksheet.addRow([
        'No',
        'Code',
        'Description',
        `Year ${currentYear}`,
        `Year ${previousYear}`,
        'Growth %',
        `YTD ${currentYear}`,
        `YTD ${previousYear}`,
        'YTD Growth %',
      ])

      // Row 6+: Add data
      allData.forEach((row, idx) => {
        worksheet.addRow({
          no: idx + 1,
          KodeGl: row.KodeGl,
          NamaGl: row.NamaGl,
          TahunIni: bracketValue(row.TahunIni, row),
          TahunLalu: bracketValue(row.TahunLalu, row),
          Growth: row.Growth,
          Ytd: bracketValue(row.Ytd, row),
          YtdLalu: bracketValue(row.YtdLalu, row),
          GrowthYtd: row.GrowthYtd,
        })
      })

      // Freeze title and header
      worksheet.views = [{ state: 'frozen', ySplit: 6 }]

      worksheet.autoFilter = {
        from: 'A6',
        to: 'I6',
      }

      // Generate and save
      const buffer = await workbook.xlsx.writeBuffer()
      saveAs(new Blob([buffer]), `Laporan PNL ${monthName} ${currentYear}.xlsx`)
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

      const response = await fetchPNL(
        1,
        -1,
        currentMonth,
        currentYear,
        previousYear,
        selectedCabangs,
      )
      const allData = response.data

      // Define columns
      const headers = [
        { text: 'No', bold: true, fillColor: '#f2f2f2', alignment: 'center', margin: [0, 5, 0, 5] },
        { text: 'Code', bold: true, fillColor: '#f2f2f2', margin: [0, 5, 0, 5] },
        { text: 'Description', bold: true, fillColor: '#f2f2f2', margin: [0, 5, 0, 5] },
        {
          text: `Year ${currentYear}`,
          bold: true,
          fillColor: '#f2f2f2',
          alignment: 'right',
          margin: [0, 5, 0, 5],
        },
        {
          text: `Year ${previousYear}`,
          bold: true,
          fillColor: '#f2f2f2',
          alignment: 'right',
          margin: [0, 5, 0, 5],
        },
        {
          text: 'Growth %',
          bold: true,
          fillColor: '#f2f2f2',
          alignment: 'right',
          margin: [0, 5, 0, 5],
        },
        {
          text: `YTD ${currentYear}`,
          bold: true,
          fillColor: '#f2f2f2',
          alignment: 'right',
          margin: [0, 5, 0, 5],
        },
        {
          text: `YTD ${previousYear}`,
          bold: true,
          fillColor: '#f2f2f2',
          alignment: 'right',
          margin: [0, 5, 0, 5],
        },
        {
          text: 'YTD Growth %',
          bold: true,
          fillColor: '#f2f2f2',
          alignment: 'right',
          margin: [0, 5, 0, 5],
        },
      ]

      // Prepare table body
      const body = [
        headers,
        ...allData.map((row, idx) => [
          { text: idx + 1, alignment: 'center', margin: [0, 5, 0, 5] },
          { text: row.KodeGl ?? '', margin: [0, 5, 0, 5] },
          { text: row.NamaGl ?? '', margin: [0, 5, 0, 5] },
          { text: formatThousand(row.TahunIni, row), alignment: 'right', margin: [0, 5, 0, 5] },
          { text: formatThousand(row.TahunLalu, row), alignment: 'right', margin: [0, 5, 0, 5] },
          { text: row.Growth ?? '-', alignment: 'right', margin: [0, 5, 0, 5] },
          { text: formatThousand(row.Ytd, row), alignment: 'right', margin: [0, 5, 0, 5] },
          { text: formatThousand(row.YtdLalu, row), alignment: 'right', margin: [0, 5, 0, 5] },
          { text: row.GrowthYtd ?? '-', alignment: 'right', margin: [0, 5, 0, 5] },
        ]),
      ]

      const monthName = generateMonthOptions().find((m) => m.value === currentMonth)?.label || ''

      const docDefinition = {
        content: [
          {
            text: 'Laporan PNL (Profit & Loss)',
            style: 'header',
            alignment: 'center',
          },
          {
            text: `Bulan: ${monthName} | Tahun Ini: ${currentYear} | Tahun Lalu: ${previousYear}`,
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

      pdfMake.createPdf(docDefinition).download(`Laporan PNL ${monthName} ${currentYear}.pdf`)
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
          <CardTitle>Laporan PNL (Profit & Loss)</CardTitle>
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
                    PDF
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
                fullWidth
                onSelect={(items) => {
                  setSelectedCabangs(items)
                  setPage(1)
                }}
                selectedItems={selectedCabangs}
              />
            </FilterField>
            <FilterField label="Month" htmlFor="pnl2-month" className="lg:col-span-3">
              <Select
                value={String(currentMonth)}
                onValueChange={(value) => handleMonthChange({ target: { value } })}
              >
                <SelectTrigger id="pnl2-month" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {generateMonthOptions().map((month) => (
                      <SelectItem key={month.value} value={String(month.value)}>
                        {month.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </FilterField>
            <FilterField
              label="Year (Current)"
              htmlFor="pnl2-current-year"
              className="lg:col-span-3"
            >
              <Select
                value={String(currentYear)}
                onValueChange={(value) => handleCurrentYearChange({ target: { value } })}
              >
                <SelectTrigger id="pnl2-current-year" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {generateYearOptions().map((year) => (
                      <SelectItem key={year} value={String(year)}>
                        {year}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </FilterField>
            <FilterField
              label="Year (Previous)"
              htmlFor="pnl2-previous-year"
              className="lg:col-span-3"
            >
              <Select
                value={String(previousYear)}
                onValueChange={(value) => handlePreviousYearChange({ target: { value } })}
              >
                <SelectTrigger id="pnl2-previous-year" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {generateYearOptions().map((year) => (
                      <SelectItem key={year} value={String(year)}>
                        {year}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </FilterField>
          </div>

          <DataTable
            dense
            title="PNL Report"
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

export default PNL2
