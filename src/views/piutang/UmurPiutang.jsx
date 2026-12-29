import { useEffect, useState, useCallback } from 'react'
import { FileSpreadsheet, Search } from 'lucide-react'
import axios from 'axios'
import ExcelJS from 'exceljs'
import { saveAs } from 'file-saver'
import { DataTable } from 'src/components'
import CabangSelector from '../modals/CabangSelector'
import FilterField from '@/components/app/FilterField'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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

const ENDPOINT_URL = import.meta.env.VITE_BACKEND_URL

const formatDate = (date) => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const getEndOfCurrentMonth = () => {
  const now = new Date()
  return formatDate(new Date(now.getFullYear(), now.getMonth() + 1, 0))
}

const UmurPiutang = () => {
  const [search, setSearch] = useState(() => localStorage.getItem('umurPiutang_search') || '')
  const [page, setPage] = useState(() => {
    const saved = localStorage.getItem('umurPiutang_page')
    return saved ? parseInt(saved, 10) : 1
  })
  const [perPage, setPerPage] = useState(() => {
    const saved = localStorage.getItem('umurPiutang_perPage')
    return saved ? parseInt(saved, 10) : 10
  })
  const [selectedCabang, setSelectedCabang] = useState(() => {
    const saved = localStorage.getItem('umurPiutang_cabang')
    return saved ? JSON.parse(saved) : []
  })
  const [endDate, setEndDate] = useState(getEndOfCurrentMonth)
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [totalRows, setTotalRows] = useState(0)

  const columns = [
    {
      name: 'No',
      selector: (row, index) => (page - 1) * perPage + index + 1,
      sortable: true,
      width: '5%',
    },
    { name: 'NamaDept', selector: (row) => row.NamaDept, sortable: true, wrap: true },
    { name: 'KodeLgn', selector: (row) => row.KodeLgn, sortable: true, wrap: true },
    { name: 'NamaLgn', selector: (row) => row.NamaLgn, sortable: true, wrap: true },
    { name: 'Badan Usaha', selector: (row) => row.BusinessEntityName, sortable: true, wrap: true },
    { name: 'No Faktur', selector: (row) => row.NoFaktur, sortable: true, wrap: true },
    { name: 'Tgl Faktur', selector: (row) => row.TglFaktur, sortable: true, wrap: true },
    { name: 'Tgl Jtp Asli', selector: (row) => row.TglJtpFakturAsli, sortable: true, wrap: true },
    {
      name: 'Tgl Jtp Internal',
      selector: (row) => row.TglJtpFakturInternal,
      sortable: true,
      wrap: true,
    },
    { name: 'Aging AR Asli', selector: (row) => row.AgingARAsli, sortable: true, wrap: true },
    {
      name: 'Aging AR Internal',
      selector: (row) => row.AgingARInternal,
      sortable: true,
      wrap: true,
    },
    { name: 'Total Faktur', selector: (row) => row.TotalFaktur, sortable: true, wrap: true },
    { name: 'Total Bayar', selector: (row) => row.TotalBayar, sortable: true, wrap: true },
    { name: 'Outstanding AR', selector: (row) => row.OutstandingAR, sortable: true },
    { name: 'Overdue Asli', selector: (row) => row.OverDueAsli, sortable: true },
    { name: 'Overdue Internal', selector: (row) => row.OverDueInternal, sortable: true },
    { name: '0-30', selector: (row) => row['0-30'], sortable: true },
    { name: '31-60', selector: (row) => row['31-60'], sortable: true },
    { name: '61-90', selector: (row) => row['61-90'], sortable: true },
    { name: '91-120', selector: (row) => row['91-120'], sortable: true },
    { name: '>120', selector: (row) => row['>120'], sortable: true },
    { name: 'Salesman', selector: (row) => row.NamaSales, sortable: true, wrap: true },
    { name: 'Rayon', selector: (row) => row.RayonCode, sortable: true, wrap: true },
  ]

  const normalizeCabang = (cabangs) =>
    cabangs.map((item) => (typeof item === 'object' ? item.id || item.value || item : item))

  const fetchUmurPiutang = useCallback(async (page, perPage, keyword, cabangIds, end) => {
    const params = new URLSearchParams()
    params.append('page', page)
    params.append('per_page', perPage)
    if (keyword) params.append('search', keyword)
    if (cabangIds.length > 0) params.append('cabang', cabangIds.join(','))
    if (end) params.append('endDate', end)

    const response = await axios.get(`${ENDPOINT_URL}piutang/umurpiutang?${params.toString()}`)
    return {
      data: response.data.data || [],
      total: response.data.pagination?.total || 0,
    }
  }, [])

  const loadData = useCallback(
    async (page, perPage, keyword, cabangIds, end) => {
      setLoading(true)
      try {
        const result = await fetchUmurPiutang(page, perPage, keyword, cabangIds, end)
        setData(result.data)
        setTotalRows(result.total)
      } finally {
        setLoading(false)
      }
    },
    [fetchUmurPiutang],
  )

  const exportToExcel = async () => {
    document.body.style.cursor = 'wait'
    try {
      const result = await fetchUmurPiutang(
        1,
        1000000,
        search,
        normalizeCabang(selectedCabang),
        endDate,
      )
      const allData = result.data
      const workbook = new ExcelJS.Workbook()
      const worksheet = workbook.addWorksheet('Umur Piutang')

      worksheet.columns = [
        { header: 'No', key: 'no', width: 6 },
        { header: 'NamaDept', key: 'NamaDept', width: 20 },
        { header: 'KodeLgn', key: 'KodeLgn', width: 15 },
        { header: 'NamaLgn', key: 'NamaLgn', width: 25 },
        { header: 'Badan Usaha', key: 'BusinessEntityName', width: 25 },
        { header: 'No Faktur', key: 'NoFaktur', width: 20 },
        { header: 'Tgl Faktur', key: 'TglFaktur', width: 15 },
        { header: 'Tgl Jtp Asli', key: 'TglJtpFakturAsli', width: 18 },
        { header: 'Tgl Jtp Internal', key: 'TglJtpFakturInternal', width: 18 },
        { header: 'Aging AR Asli', key: 'AgingARAsli', width: 18 },
        { header: 'Aging AR Internal', key: 'AgingARInternal', width: 18 },
        { header: 'Total Faktur', key: 'TotalFaktur', width: 18 },
        { header: 'Total Bayar', key: 'TotalBayar', width: 18 },
        { header: 'Outstanding AR', key: 'OutstandingAR', width: 18 },
        { header: 'Overdue Asli', key: 'OverDueAsli', width: 18 },
        { header: 'Overdue Internal', key: 'OverDueInternal', width: 18 },
        { header: '0-30', key: '0-30', width: 18 },
        { header: '31-60', key: '31-60', width: 18 },
        { header: '61-90', key: '61-90', width: 18 },
        { header: '91-120', key: '91-120', width: 18 },
        { header: '>120', key: '>120', width: 18 },
        { header: 'Salesman', key: 'NamaSales', width: 20 },
        { header: 'Rayon', key: 'RayonCode', width: 12 },
      ]

      const numberFormatThousandTwoDecimal = '#,##0.00' // Format: 1,000.00
      const columnsToFormatDecimal = [
        '0-30',
        '31-60',
        '61-90',
        '91-120',
        '>120',
        'OutstandingAR',
        'TotalFaktur',
        'TotalBayar',
      ]

      columnsToFormatDecimal.forEach((key) => {
        const column = worksheet.getColumn(key)
        column.numFmt = numberFormatThousandTwoDecimal
      })

      allData.forEach((row, index) => {
        worksheet.addRow({ no: index + 1, ...row })
      })

      const buffer = await workbook.xlsx.writeBuffer()
      saveAs(
        new Blob([buffer]),
        `UmurPiutang ${new Date().toLocaleDateString('id-ID').replace(/\//g, '-')}.xlsx`,
      )
    } catch (error) {
      console.error('Error exporting to Excel:', error)
    } finally {
      document.body.style.cursor = 'default'
    }
  }

  useEffect(() => {
    loadData(page, perPage, search, normalizeCabang(selectedCabang), endDate)
  }, [page, perPage, search, selectedCabang, endDate, loadData])

  const handlePageChange = (newPage) => {
    setPage(newPage)
    localStorage.setItem('umurPiutang_page', newPage.toString())
  }

  const handlePerRowsChange = (newPerPage, newPage) => {
    setPerPage(newPerPage)
    setPage(newPage)
    localStorage.setItem('umurPiutang_perPage', newPerPage.toString())
    localStorage.setItem('umurPiutang_page', newPage.toString())
  }

  const handleSearchChange = (e) => {
    const value = e.target.value
    setSearch(value)
    localStorage.setItem('umurPiutang_search', value)
    setPage(1)
    localStorage.setItem('umurPiutang_page', '1')
  }

  const handleEndDateChange = (e) => {
    setEndDate(e.target.value)
    setPage(1)
    localStorage.setItem('umurPiutang_page', '1')
  }

  const handleCabangSelect = useCallback((items) => {
    setSelectedCabang(items)
    localStorage.setItem('umurPiutang_cabang', JSON.stringify(items))
    setPage(1)
    localStorage.setItem('umurPiutang_page', '1')
  }, [])

  return (
    <div data-slot="page" className="flex flex-col gap-6">
      <Card>
        <CardHeader className="border-b">
          <CardTitle>Umur Piutang</CardTitle>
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
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
            <FilterField label="Cabang" className="lg:col-span-2">
              <CabangSelector
                onSelect={handleCabangSelect}
                selectedItems={selectedCabang}
                fullWidth
              />
            </FilterField>
            <FilterField
              label="Tampilkan"
              htmlFor="umur-piutang-per-page"
              className="lg:col-span-2"
            >
              <Select
                value={String(perPage)}
                onValueChange={(value) => handlePerRowsChange(parseInt(value, 10), 1)}
              >
                <SelectTrigger id="umur-piutang-per-page" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="10">10 baris</SelectItem>
                    <SelectItem value="20">20 baris</SelectItem>
                    <SelectItem value="50">50 baris</SelectItem>
                    <SelectItem value="10000">Semua</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </FilterField>
            <FilterField
              label="Tgl jatuh tempo s.d."
              htmlFor="umur-piutang-end"
              className="lg:col-span-3"
            >
              <Input
                id="umur-piutang-end"
                type="date"
                value={endDate}
                onChange={handleEndDateChange}
              />
            </FilterField>
            <FilterField
              label="Cari customer"
              htmlFor="umur-piutang-search"
              className="lg:col-span-5"
            >
              <InputGroup>
                <InputGroupAddon>
                  <Search aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  id="umur-piutang-search"
                  type="search"
                  placeholder="Nama atau kode customer…"
                  value={search}
                  onChange={handleSearchChange}
                />
              </InputGroup>
            </FilterField>
          </div>

          <DataTable
            dense
            title="Daftar Umur Piutang"
            columns={columns}
            data={data}
            progressPending={loading}
            pagination
            paginationServer
            paginationTotalRows={totalRows}
            onChangeRowsPerPage={handlePerRowsChange}
            onChangePage={handlePageChange}
          />
        </CardContent>
      </Card>
    </div>
  )
}

export default UmurPiutang
