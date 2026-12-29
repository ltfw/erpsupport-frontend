import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileText, Search } from 'lucide-react'
import axios from 'axios'
import CabangSelector from '../modals/CabangSelector'
import FilterField from '@/components/app/FilterField'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
import Pagination from '../../components/Pagination'
import { formatRupiah } from '../../utils/Number'

const ENDPOINT_URL = import.meta.env.VITE_BACKEND_URL

const KonfirmasiPiutang = () => {
  // Persisted filter states
  const [search, setSearch] = useState(() => {
    const saved = localStorage.getItem('konfirmasiPiutang_search')
    return saved || ''
  })

  const [page, setPage] = useState(() => {
    const saved = localStorage.getItem('konfirmasiPiutang_page')
    return saved ? parseInt(saved, 10) : 1
  })

  const [perPage, setPerPage] = useState(() => {
    const saved = localStorage.getItem('konfirmasiPiutang_perPage')
    return saved ? parseInt(saved, 10) : 10
  })

  const [selectedCabang, setSelectedCabang] = useState(() => {
    const saved = localStorage.getItem('konfirmasiPiutang_cabang')
    return saved ? JSON.parse(saved) : []
  })

  const [customerList, setCustomerList] = useState([])
  const [totalPages, setTotalPages] = useState(1)

  const navigate = useNavigate()

  // Stable callback for cabang selection
  const handleCabangSelect = useCallback((items) => {
    setSelectedCabang((prev) => {
      if (JSON.stringify(prev) === JSON.stringify(items)) {
        return prev // prevent re-render loop
      }

      localStorage.setItem('konfirmasiPiutang_cabang', JSON.stringify(items))
      localStorage.setItem('konfirmasiPiutang_page', '1')
      setPage(1)

      return items
    })
  }, [])

  const handlePageChange = useCallback((newPage) => {
    setPage(newPage)
    localStorage.setItem('konfirmasiPiutang_page', newPage.toString())
  }, [])

  const handleSearchChange = useCallback((e) => {
    const value = e.target.value
    setSearch(value)
    localStorage.setItem('konfirmasiPiutang_search', value)
    setPage(1)
    localStorage.setItem('konfirmasiPiutang_page', '1')
  }, [])

  const handlePerPageChange = useCallback((e) => {
    const newPerPage = parseInt(e.target.value, 10)
    setPerPage(newPerPage)
    localStorage.setItem('konfirmasiPiutang_perPage', newPerPage.toString())
    setPage(1)
    localStorage.setItem('konfirmasiPiutang_page', '1')
  }, [])

  // Fetch data whenever page, perPage, search, or selectedCabang changes
  // We use a ref to track previous values and avoid unnecessary fetches
  useEffect(() => {
    let mounted = true

    const fetchData = async () => {
      const params = new URLSearchParams()
      params.append('page', page)
      params.append('per_page', perPage)
      if (search.trim()) params.append('search', search.trim())
      if (selectedCabang.length > 0) {
        // Adjust this line based on your backend expectation
        // If backend expects cabang IDs as strings/numbers:
        const cabangValues = selectedCabang.map((item) =>
          typeof item === 'object' ? item.id || item.value || item : item,
        )
        params.append('cabang', cabangValues.join(','))
      }

      try {
        const response = await axios.get(
          `${ENDPOINT_URL}piutang/konfirmasipiutang?${params.toString()}`,
        )

        if (mounted) {
          setCustomerList(response.data.data || [])
          setTotalPages(response.data.pagination?.totalPages || 1)
        }
      } catch (error) {
        console.error('Error fetching data:', error)
        if (mounted) {
          setCustomerList([])
          setTotalPages(1)
        }
      }
    }

    fetchData()

    return () => {
      mounted = false
    }
  }, [page, perPage, search, selectedCabang])

  return (
    <div data-slot="page" className="flex flex-col gap-6">
      <Card>
        <CardHeader className="border-b">
          <CardTitle>Data Customers</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
            <FilterField label="Cabang" className="lg:col-span-2">
              <CabangSelector onSelect={handleCabangSelect} fullWidth />
            </FilterField>
            <FilterField
              label="Tampilkan"
              htmlFor="konfirmasi-piutang-per-page"
              className="lg:col-span-2"
            >
              <Select
                value={String(perPage)}
                onValueChange={(value) => handlePerPageChange({ target: { value } })}
              >
                <SelectTrigger id="konfirmasi-piutang-per-page" className="w-full">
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
              label="Search Customer"
              htmlFor="konfirmasi-piutang-search"
              className="lg:col-span-8"
            >
              <InputGroup>
                <InputGroupAddon>
                  <Search aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  id="konfirmasi-piutang-search"
                  type="text"
                  placeholder="Search Customer..."
                  value={search}
                  onChange={handleSearchChange}
                />
              </InputGroup>
            </FilterField>
          </div>

          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader className="bg-muted/60">
                <TableRow>
                  {[
                    'No',
                    'Nama Cabang',
                    'Kode Customer',
                    'Nama Customer',
                    'Badan Usaha',
                    'Salesman',
                    'Nominal Piutang',
                    'Action',
                  ].map((label) => (
                    <TableHead
                      key={label}
                      scope="col"
                      className={cn(
                        'text-xs font-semibold tracking-wide text-muted-foreground uppercase',
                        label === 'Nominal Piutang' && 'text-right',
                        label === 'Action' && 'text-center',
                      )}
                    >
                      {label}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {customerList.map((item, idx) => (
                  <TableRow key={item.CustomerId}>
                    <TableCell className="tabular-nums">{idx + 1 + (page - 1) * perPage}</TableCell>
                    <TableCell>{item.NamaDept}</TableCell>
                    <TableCell>{item.KodeLgn}</TableCell>
                    <TableCell>{item.NamaLgn}</TableCell>
                    <TableCell>{item.BusinessEntityName}</TableCell>
                    <TableCell>{item.NamaSales}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatRupiah(item.nominal)}
                    </TableCell>
                    <TableCell className="text-center">
                      <Button
                        size="icon-sm"
                        aria-label="Cetak konfirmasi piutang"
                        onClick={() =>
                          navigate(`/piutang/konfirmasipiutang/${item.CustomerId}/print`)
                        }
                      >
                        <FileText aria-hidden="true" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="flex justify-between">
            <div>
              <Pagination page={page} totalPages={totalPages} setPage={handlePageChange} />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default KonfirmasiPiutang
