import React, { useState, useEffect, usenav } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { Pencil, Plus, Search } from 'lucide-react'
import { formatISODateToDDMMYYYY } from '../../utils/Date'
import Pagination from '../../components/Pagination'
import FilterField from '@/components/app/FilterField'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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

const ENDPOINT_URL = import.meta.env.VITE_BACKEND_URL

const Rekualifikasi = ({ onSelect }) => {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [customerList, setCustomerList] = useState([])
  const [totalPages, setTotalPages] = useState(1)

  const navigate = useNavigate()

  // Fetch Customer data
  useEffect(() => {
    const fetchData = async () => {
      const response = await axios.get(
        `${ENDPOINT_URL}customers/requalify?page=${page}&per_page=${perPage}&search=${encodeURIComponent(search)}`,
      )
      console.log('response.data', response.data)
      setCustomerList(response.data.data)
      setTotalPages(response.data.pagination.totalPages)
    }
    fetchData()
  }, [search, page, perPage])

  return (
    <div data-slot="page" className="flex flex-col gap-6">
      <Card>
        <CardHeader className="border-b">
          <CardTitle>Data Customers</CardTitle>
          <CardAction>
            <Button
              size="sm"
              onClick={() => {
                navigate('/customer/requalify/add')
              }}
            >
              <Plus data-icon="inline-start" aria-hidden="true" />
              Add New
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
            <FilterField
              label="Tampilkan"
              htmlFor="rekualifikasi-per-page"
              className="lg:col-span-2"
            >
              <Select
                value={String(perPage)}
                onValueChange={(value) => {
                  setPage(1)
                  setPerPage(parseInt(value, 10))
                }}
              >
                <SelectTrigger id="rekualifikasi-per-page" className="w-full">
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
              label="Cari customer"
              htmlFor="rekualifikasi-search"
              className="lg:col-span-6"
            >
              <InputGroup>
                <InputGroupAddon>
                  <Search aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  id="rekualifikasi-search"
                  type="text"
                  placeholder="Search Customer..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value)
                    setPage(1)
                  }}
                />
              </InputGroup>
            </FilterField>
          </div>

          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader className="bg-muted/60">
                <TableRow>
                  <TableHead
                    scope="col"
                    className="text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                  >
                    No Transaksi
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                  >
                    Tgl Transaksi
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                  >
                    Cabang
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                  >
                    Rayon
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                  >
                    Salesman
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="text-xs font-semibold tracking-wide text-muted-foreground uppercase text-right"
                  >
                    Edit
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customerList.map((item) => (
                  <TableRow key={item.NoTransaksi}>
                    <TableCell>{item.NoTransaksi}</TableCell>
                    <TableCell className="tabular-nums">
                      {formatISODateToDDMMYYYY(item.TglInput)}
                    </TableCell>
                    <TableCell>{item.NamaDept}</TableCell>
                    <TableCell>{item.Rayon}</TableCell>
                    <TableCell>{item.Salesman}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="icon-sm"
                        aria-label={`Edit ${item.NoTransaksi}`}
                        title="Edit"
                        onClick={() => navigate(`/customer/requalify/edit/${item.NoTransaksi}`)}
                      >
                        <Pencil aria-hidden="true" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <Pagination page={page} totalPages={totalPages} setPage={setPage} />
        </CardContent>
      </Card>
    </div>
  )
}

export default Rekualifikasi
