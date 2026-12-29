import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileText, RefreshCw, Search } from 'lucide-react'
import axios from 'axios'
import SupplierSelector from '../modals/SupplierSelector'
import Pagination from '../../components/Pagination'
import { formatRupiahWithoutDecimal } from '../../utils/Number'
import FilterField from '@/components/app/FilterField'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

const ENDPOINT_URL = import.meta.env.VITE_BACKEND_URL

const KonfirmasiHutang = () => {
  // Load initial state from localStorage with fallbacks
  const [search, setSearch] = useState(() => localStorage.getItem('konfirmasiHutang_search') || '')
  const [page, setPage] = useState(() => {
    const saved = localStorage.getItem('konfirmasiHutang_page')
    return saved ? Math.max(1, parseInt(saved, 10)) : 1
  })
  const [perPage, setPerPage] = useState(() => {
    const saved = localStorage.getItem('konfirmasiHutang_perPage')
    return saved ? parseInt(saved, 10) : 10
  })
  const [selectedSupplier, setSelectedSupplier] = useState(() => {
    try {
      const raw = localStorage.getItem('konfirmasiHutang_selectedSupplier')
      return raw ? JSON.parse(raw) : []
    } catch (err) {
      return []
    }
  })
  const [hutangList, setHutangList] = useState([])
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(false)
  const [endDate, setEndDate] = useState(() => {
    // 1. Check localStorage first
    const savedDate = localStorage.getItem('konfirmasiHutang_endDate')

    // 2. If savedDate exists, use it; otherwise, use Jan 1st
    if (savedDate) {
      return savedDate
    } else {
      const defaultDate = `${new Date().getFullYear()}-12-01`
      // Optional: Save the default to localStorage immediately
      localStorage.setItem('konfirmasiHutang_endDate', defaultDate)
      return defaultDate
    }
  })
  const [selectorKey, setSelectorKey] = useState(0)

  const navigate = useNavigate()

  // Memoized params to avoid recreating object on every render
  const queryParams = useMemo(() => {
    const params = new URLSearchParams()
    params.append('page', page)
    params.append('per_page', perPage)

    if (search.trim()) params.append('search', search.trim())
    if (selectedSupplier.length > 0) params.append('vendor', selectedSupplier.join(','))

    if (endDate) {
      params.append('end_date', endDate)
    }

    return params.toString()
  }, [page, perPage, search, selectedSupplier, endDate])

  // Debounced fetch to prevent too many requests
  const fetchData = useCallback(async () => {
    if (!ENDPOINT_URL) return

    setLoading(true)
    try {
      const response = await axios.get(`${ENDPOINT_URL}hutang/konfirmasihutang?${queryParams}`)
      setHutangList(response.data.data || [])
      setTotalPages(response.data?.pagination?.totalPages || 1)
    } catch (error) {
      console.error('Error fetching hutang data:', error)
      setHutangList([])
      setTotalPages(1)
      // Optional: show toast notification
    } finally {
      setLoading(false)
    }
  }, [queryParams])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleEndDateChange = (value) => {
    const val = value || ''
    setEndDate(val)
    if (val) {
      localStorage.setItem('konfirmasiHutang_endDate', val)
    } else {
      localStorage.removeItem('konfirmasiHutang_endDate')
    }
    setPage(1)
  }

  const handleSearchChange = (e) => {
    const value = e.target.value
    setSearch(value)
    localStorage.setItem('konfirmasiHutang_search', value)
    setPage(1)
  }

  const handlePerPageChange = (e) => {
    const newPerPage = parseInt(e.target.value, 10)
    setPerPage(newPerPage)
    setPage(1)
    localStorage.setItem('konfirmasiHutang_perPage', newPerPage.toString())
    localStorage.setItem('konfirmasiHutang_page', '1')
  }

  const handlePageChange = (newPage) => {
    setPage(newPage)
    localStorage.setItem('konfirmasiHutang_page', newPage.toString())
  }

  const handleClearFilter = () => {
    setSelectedSupplier([])
    setSearch('')
    setEndDate('')
    setPage(1)
    setSelectorKey((prev) => prev + 1)

    localStorage.removeItem('konfirmasiHutang_search')
    localStorage.removeItem('konfirmasiHutang_endDate')
    localStorage.removeItem('konfirmasiHutang_selectedSupplier')
    localStorage.setItem('konfirmasiHutang_page', '1')
  }

  const handlePrint = () => {
    if (!endDate) {
      alert('Pilih tanggal mulai dan akhir terlebih dahulu untuk cetak!')
      return
    }
    const supplierParam = selectedSupplier.length > 0 ? selectedSupplier.join(',') : 'all'
    navigate(`/hutang/konfirmasihutang/${endDate}/${supplierParam}/print`)
  }

  const getRowKey = (item, index) => {
    // Combine multiple fields to ensure unique key, always include index as fallback
    const parts = [
      item.NoFaktur,
      item.NoFakturSupplier,
      item.TglTrn,
      item.NamaLgn,
      item.SupplierId || item.CustomerId || item.KodeLgn,
      index,
    ].filter(Boolean)
    return parts.join('-') || `row-${index}`
  }

  const headClass = 'text-xs font-semibold tracking-wide text-muted-foreground uppercase'

  return (
    <div data-slot="page" className="flex flex-col gap-6">
      <Card>
        <CardHeader className="border-b">
          <CardTitle>Data Konfirmasi Hutang Supplier</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          {/* Filter Row 1: Supplier, Dates, Actions */}
          <div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-12">
            <FilterField label="Supplier" className="lg:col-span-2">
              <SupplierSelector
                className="w-100"
                key={selectorKey}
                mode="all"
                selected={selectedSupplier}
                onSelect={(items) => {
                  setSelectedSupplier(items)
                  try {
                    localStorage.setItem('konfirmasiHutang_selectedSupplier', JSON.stringify(items))
                  } catch (err) {
                    // ignore storage errors
                  }
                  setPage(1)
                }}
              />
            </FilterField>
            {/* <CCol xs={12} md={2}>
              <DatePicker
                label="Tgl Mulai"
                value={startDate}
                onChange={handleStartDateChange}
                placeholder="Pilih tanggal mulai"
              />
            </CCol> */}
            <FilterField
              label="Tgl Akhir"
              htmlFor="konfirmasi-hutang-end"
              className="lg:col-span-2"
            >
              <Input
                id="konfirmasi-hutang-end"
                type="date"
                value={endDate}
                onChange={(e) => handleEndDateChange(e.target.value)}
              />
            </FilterField>
            <div className="lg:col-span-2">
              <Button className="w-full" onClick={handlePrint}>
                <FileText data-icon="inline-start" aria-hidden="true" />
                Cetak
              </Button>
            </div>
            <div className="lg:col-span-2">
              <Button variant="outline" className="w-full" onClick={handleClearFilter}>
                <RefreshCw data-icon="inline-start" aria-hidden="true" />
                Refresh
              </Button>
            </div>
          </div>

          {/* Search & Per Page */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
            <FilterField
              label="Tampilkan"
              htmlFor="konfirmasi-hutang-per-page"
              className="lg:col-span-2"
            >
              <Select
                value={String(perPage)}
                onValueChange={(value) => handlePerPageChange({ target: { value } })}
              >
                <SelectTrigger id="konfirmasi-hutang-per-page" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="25">25</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                    <SelectItem value="100">100</SelectItem>
                    <SelectItem value="10000">Semua</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </FilterField>
            <FilterField label="Cari" htmlFor="konfirmasi-hutang-search" className="lg:col-span-10">
              <InputGroup>
                <InputGroupAddon>
                  <Search aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  id="konfirmasi-hutang-search"
                  type="search"
                  placeholder="Cari nama supplier atau no faktur..."
                  value={search}
                  onChange={handleSearchChange}
                />
              </InputGroup>
            </FilterField>
          </div>

          {/* Table */}
          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader className="bg-muted/60">
                <TableRow>
                  <TableHead className={cn(headClass, 'text-center')}>No</TableHead>
                  <TableHead className={headClass}>Nama Langganan</TableHead>
                  <TableHead className={headClass}>No Faktur</TableHead>
                  <TableHead className={headClass}>No Faktur Supplier</TableHead>
                  <TableHead className={headClass}>Tanggal Transaksi</TableHead>
                  <TableHead className={headClass}>Jatuh Tempo</TableHead>
                  <TableHead className={headClass}>Overdue</TableHead>
                  <TableHead className={cn(headClass, 'text-right')}>Nominal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                      Loading...
                    </TableCell>
                  </TableRow>
                ) : hutangList.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8}>
                      <Empty className="border-0 p-6">
                        <EmptyHeader>
                          <EmptyTitle>Tidak ada data hutang yang ditemukan</EmptyTitle>
                        </EmptyHeader>
                      </Empty>
                    </TableCell>
                  </TableRow>
                ) : (
                  hutangList.map((item, idx) => (
                    <TableRow key={getRowKey(item, idx)}>
                      <TableCell className="text-center tabular-nums">
                        {idx + 1 + (page - 1) * perPage}
                      </TableCell>
                      <TableCell>{item.NamaLgn || '-'}</TableCell>
                      <TableCell>{item.NoFaktur || '-'}</TableCell>
                      <TableCell>{item.NoFakturSupplier || '-'}</TableCell>
                      <TableCell>{item.TglTrn || '-'}</TableCell>
                      <TableCell>{item.TglJthTmp || '-'}</TableCell>
                      <TableCell className="tabular-nums">{item.UmurHutang ?? '-'}</TableCell>
                      <TableCell className="text-right whitespace-nowrap tabular-nums">
                        {formatRupiahWithoutDecimal(item.Nominal)}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {!loading && hutangList.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm text-muted-foreground">
                Menampilkan {(page - 1) * perPage + 1} -{' '}
                {Math.min(page * perPage, (totalPages - 1) * perPage + hutangList.length)} dari{' '}
                {totalPages > 1 ? 'banyak' : hutangList.length} data
              </div>
              <Pagination page={page} totalPages={totalPages} setPage={handlePageChange} />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default KonfirmasiHutang
