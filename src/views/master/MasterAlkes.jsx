import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import CabangSelector from '../modals/CabangSelector'
import { Plus, Search } from 'lucide-react'
import Pagination from '../../components/Pagination'
import FilterField from '@/components/app/FilterField'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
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
const INITIAL_ALKES_STATE = {
  id: null,
  KodeMas: '',
  NamaProdukKemenkes: '',
  KodeCabang: '',
  NamaCabang: '',
  IdProdukKemenkes: '',
  Nie: '',
  NamaProduk: '',
  TipeUkuran: '',
}

const MasterAlkes = () => {
  // --- State ---
  const [search, setSearch] = useState(() => localStorage.getItem('masterAlkes_search') || '')
  const [page, setPage] = useState(
    () => parseInt(localStorage.getItem('masterAlkes_page'), 10) || 1,
  )
  const [perPage, setPerPage] = useState(
    () => parseInt(localStorage.getItem('masterAlkes_perPage'), 10) || 10,
  )
  const [selectedCabang, setSelectedCabang] = useState([])
  const [alkesList, setAlkesList] = useState([])
  const [totalPages, setTotalPages] = useState(1)
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(false)
  const [alkesData, setAlkesData] = useState(INITIAL_ALKES_STATE)

  // --- Memoized Values ---
  const queryParams = useMemo(() => {
    const params = new URLSearchParams()
    params.append('page', page)
    params.append('per_page', perPage)
    if (search) params.append('search', search)
    if (selectedCabang.length > 0) params.append('cabang', selectedCabang.join(','))
    return params.toString()
  }, [page, perPage, search, selectedCabang])

  // --- Callbacks ---
  const fetchData = useCallback(async () => {
    try {
      const response = await axios.get(`${ENDPOINT_URL}master/alkes?${queryParams}`)
      setAlkesList(response.data.data)
      setTotalPages(response.data.pagination.totalPages)
    } catch (error) {
      console.error('Error fetching alkes data:', error)
    }
  }, [queryParams])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handlePageChange = useCallback((newPage) => {
    setPage(newPage)
    localStorage.setItem('masterAlkes_page', newPage.toString())
  }, [])

  const handleSearchChange = useCallback((e) => {
    const val = e.target.value
    setSearch(val)
    setPage(1)
    localStorage.setItem('masterAlkes_search', val)
    localStorage.setItem('masterAlkes_page', '1')
  }, [])

  const handleCreateOrUpdate = useCallback(async () => {
    try {
      const url = `${ENDPOINT_URL}master/alkes${editing ? `/${alkesData.id}` : ''}`
      const method = editing ? 'put' : 'post'

      await axios[method](url, alkesData)
      setModal(false)
      setAlkesData(INITIAL_ALKES_STATE)
      fetchData() // Refresh list
    } catch (error) {
      console.error(`Error ${editing ? 'updating' : 'creating'} alkes:`, error)
      alert('Action failed. Please try again.')
    }
  }, [editing, alkesData, fetchData])

  const handleDelete = useCallback(
    async (id) => {
      if (!window.confirm('Are you sure?')) return
      try {
        await axios.delete(`${ENDPOINT_URL}master/alkes/${id}`)
        fetchData()
      } catch (error) {
        console.error('Error deleting alkes:', error)
      }
    },
    [fetchData],
  )

  const handleEditOpen = useCallback((item) => {
    setAlkesData({
      id: item.id,
      KodeMas: item.KodeMas || '',
      NamaProdukKemenkes: item.NamaProdukKemenkes || '',
      KodeCabang: item.KodeCabang || '',
      NamaCabang: item.NamaCabang || '',
      IdProdukKemenkes: item.IdProdukKemenkes || '',
      Nie: item.Inventory?.Nie || '',
      NamaProduk: item.Inventory?.NamaBarang || '',
      TipeUkuran: item.Inventory?.TipeUkuran || '',
    })
    setEditing(true)
    setModal(true)
  }, [])

  const handleAddNewOpen = useCallback(() => {
    setEditing(false)
    setAlkesData(INITIAL_ALKES_STATE)
    setModal(true)
  }, [])

  return (
    <div data-slot="page" className="flex flex-col gap-6">
      <Card>
        <CardHeader className="border-b">
          <CardTitle>Master Data Alkes</CardTitle>
          <CardAction>
            <Button size="sm" onClick={handleAddNewOpen}>
              <Plus data-icon="inline-start" aria-hidden="true" />
              Add New
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          {/* Filter Controls */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
            <FilterField label="Cabang" className="lg:col-span-2">
              <CabangSelector onSelect={setSelectedCabang} fullWidth />
            </FilterField>
            <FilterField
              label="Tampilkan"
              htmlFor="master-alkes-per-page"
              className="lg:col-span-2"
            >
              <Select
                value={String(perPage)}
                onValueChange={(value) => {
                  const val = parseInt(value, 10)
                  setPerPage(val)
                  setPage(1)
                  localStorage.setItem('masterAlkes_perPage', val.toString())
                }}
              >
                <SelectTrigger id="master-alkes-per-page" className="w-full">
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
            <FilterField label="Cari alkes" htmlFor="master-alkes-search" className="lg:col-span-8">
              <InputGroup>
                <InputGroupAddon>
                  <Search aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  id="master-alkes-search"
                  placeholder="Search Alkes..."
                  value={search}
                  onChange={handleSearchChange}
                />
              </InputGroup>
            </FilterField>
          </div>

          {/* Table Section */}
          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader className="bg-muted/60">
                <TableRow>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    No
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Kode MAS
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Nama Produk Alkes MAS
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Kode Cabang
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Nama Cabang
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    ID KEMENKES
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    NIE
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Nama Produk
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Tipe & Ukuran
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase text-right">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {alkesList.map((item, idx) => (
                  <TableRow key={item.id}>
                    <TableCell className="tabular-nums">{idx + 1 + (page - 1) * perPage}</TableCell>
                    <TableCell>{item.KodeMas}</TableCell>
                    <TableCell className="whitespace-normal">{item.NamaProdukKemenkes}</TableCell>
                    <TableCell>{item.KodeCabang}</TableCell>
                    <TableCell>{item.NamaCabang}</TableCell>
                    <TableCell>{item.IdProdukKemenkes}</TableCell>
                    <TableCell>{item.Inventory?.Nie}</TableCell>
                    <TableCell className="whitespace-normal">
                      {item.Inventory?.NamaBarang}
                    </TableCell>
                    <TableCell className="whitespace-normal">
                      {item.Inventory?.TipeUkuran}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => handleEditOpen(item)}>
                          Edit
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDelete(item.id)}
                        >
                          Delete
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <Pagination page={page} totalPages={totalPages} setPage={handlePageChange} />
        </CardContent>
      </Card>

      {/* Shared Modal for Create/Update */}
      <Dialog open={modal} onOpenChange={(o) => !o && setModal(false)}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Alkes' : 'Add New Alkes'}</DialogTitle>
          </DialogHeader>
          <FieldGroup className="grid gap-4 md:grid-cols-2">
            {[
              { label: 'Kode MAS', key: 'KodeMas' },
              { label: 'Nama Produk Alkes MAS', key: 'NamaProdukKemenkes' },
              { label: 'Kode Cabang', key: 'KodeCabang' },
              { label: 'Nama Cabang', key: 'NamaCabang' },
              { label: 'ID Produk Kemenkes', key: 'IdProdukKemenkes' },
              { label: 'NIE', key: 'Nie', disabled: true },
              { label: 'Nama Produk', key: 'NamaProduk', disabled: true },
              { label: 'Tipe dan Ukuran', key: 'TipeUkuran', disabled: true },
            ].map((field) => (
              <Field key={field.key} data-disabled={field.disabled || undefined}>
                <FieldLabel htmlFor={`master-alkes-${field.key}`}>{field.label}</FieldLabel>
                <Input
                  id={`master-alkes-${field.key}`}
                  disabled={field.disabled}
                  value={alkesData[field.key]}
                  onChange={(e) => setAlkesData({ ...alkesData, [field.key]: e.target.value })}
                />
              </Field>
            ))}
          </FieldGroup>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateOrUpdate}>{editing ? 'Update' : 'Create'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default MasterAlkes
