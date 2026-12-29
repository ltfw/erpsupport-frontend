import React, { useState, useEffect } from 'react'
import axios from 'axios'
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

const CabangAlkes = () => {
  const [search, setSearch] = useState(() => {
    const saved = localStorage.getItem('cabangAlkes_search')
    return saved || ''
  })
  const [page, setPage] = useState(() => {
    const saved = localStorage.getItem('cabangAlkes_page')
    return saved ? parseInt(saved, 10) : 1
  })
  const [perPage, setPerPage] = useState(() => {
    const saved = localStorage.getItem('cabangAlkes_perPage')
    return saved ? parseInt(saved, 10) : 10
  })

  const [list, setList] = useState([])
  const [totalPages, setTotalPages] = useState(1)
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(false)
  const [data, setData] = useState({
    id: null,
    CabangSumber: '',
    NamaCabangSumber: '',
    CabangTarget: '',
    NamaCabangTarget: '',
    KodeUpline: '',
    NamaUpline: '',
  })

  // handle page change and save to localStorage
  const handlePageChange = (newPage) => {
    setPage(newPage)
    localStorage.setItem('cabangAlkes_page', newPage.toString())
  }

  const fetchData = async () => {
    console.log('Fetching data with', { page, perPage, search })
    const params = new URLSearchParams()
    params.append('page', page)
    params.append('per_page', perPage)
    if (search) params.append('search', search)

    try {
      const response = await axios.get(`${ENDPOINT_URL}master/cabangalkes?${params.toString()}`)
      setList(response.data.data || [])
      setTotalPages(response.data.pagination?.totalPages || 1)
    } catch (err) {
      console.error('Error fetching cabangalkes:', err)
    }
  }

  useEffect(() => {
    console.log('useEffect triggered with', { search, page, perPage })
    fetchData()
  }, [search, page, perPage])

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this mapping?')) return
    try {
      await axios.delete(`${ENDPOINT_URL}master/cabangalkes/${id}`)
      await fetchData()
    } catch (err) {
      console.error('Error deleting:', err)
      alert('Failed to delete')
    }
  }

  const handleCreate = async () => {
    try {
      await axios.post(`${ENDPOINT_URL}master/cabangalkes`, data)
      setModal(false)
      setData({
        id: null,
        CabangSumber: '',
        NamaCabangSumber: '',
        CabangTarget: '',
        NamaCabangTarget: '',
        KodeUpline: '',
        NamaUpline: '',
      })
      await fetchData()
    } catch (err) {
      console.error('Error creating:', err)
      alert('Failed to create')
    }
  }

  const handleUpdate = async () => {
    try {
      await axios.put(`${ENDPOINT_URL}master/cabangalkes/${data.id}`, data)
      setModal(false)
      setEditing(false)
      setData({
        id: null,
        CabangSumber: '',
        NamaCabangSumber: '',
        CabangTarget: '',
        NamaCabangTarget: '',
        KodeUpline: '',
        NamaUpline: '',
      })
      await fetchData()
    } catch (err) {
      console.error('Error updating:', err)
      alert('Failed to update')
    }
  }

  const handleEdit = (item) => {
    setData({
      id: item.id,
      CabangSumber: item.CabangSumber || '',
      NamaCabangSumber: item.NamaCabangSumber || '',
      CabangTarget: item.CabangTarget || '',
      NamaCabangTarget: item.NamaCabangTarget || '',
      KodeUpline: item.KodeUpline || '',
      NamaUpline: item.NamaUpline || '',
    })
    setEditing(true)
    setModal(true)
  }

  return (
    <div data-slot="page" className="flex flex-col gap-6">
      <Card>
        <CardHeader className="border-b">
          <CardTitle>Cabang Alkes Mapping</CardTitle>
          <CardAction>
            <Button
              size="sm"
              onClick={() => {
                setEditing(false)
                setData({
                  id: null,
                  CabangSumber: '',
                  NamaCabangSumber: '',
                  CabangTarget: '',
                  NamaCabangTarget: '',
                  KodeUpline: '',
                  NamaUpline: '',
                })
                setModal(true)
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
              htmlFor="cabang-alkes-per-page"
              className="lg:col-span-2"
            >
              <Select
                value={String(perPage)}
                onValueChange={(value) => {
                  const newPer = parseInt(value, 10)
                  setPerPage(newPer)
                  setPage(1)
                  localStorage.setItem('cabangAlkes_perPage', newPer.toString())
                  localStorage.setItem('cabangAlkes_page', '1')
                }}
              >
                <SelectTrigger id="cabang-alkes-per-page" className="w-full">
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
              label="Cari mapping"
              htmlFor="cabang-alkes-search"
              className="lg:col-span-4 lg:col-start-9"
            >
              <InputGroup>
                <InputGroupAddon>
                  <Search aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  id="cabang-alkes-search"
                  type="text"
                  placeholder="Search mapping..."
                  value={search}
                  onChange={(e) => {
                    const v = e.target.value
                    setSearch(v)
                    setPage(1)
                    localStorage.setItem('cabangAlkes_search', v)
                  }}
                />
              </InputGroup>
            </FilterField>
          </div>

          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader className="bg-muted/60">
                <TableRow>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    No
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Cabang Sumber
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Nama Cabang Sumber
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Cabang Target
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Nama Cabang Target
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Kode Upline
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Nama Upline
                  </TableHead>
                  <TableHead className="text-xs font-semibold tracking-wide text-muted-foreground uppercase text-right">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map((item, idx) => (
                  <TableRow key={item.id}>
                    <TableCell className="tabular-nums">{idx + 1 + (page - 1) * perPage}</TableCell>
                    <TableCell>{item.CabangSumber}</TableCell>
                    <TableCell>{item.NamaCabangSumber}</TableCell>
                    <TableCell>{item.CabangTarget}</TableCell>
                    <TableCell>{item.NamaCabangTarget}</TableCell>
                    <TableCell>{item.KodeUpline}</TableCell>
                    <TableCell>{item.NamaUpline}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => handleEdit(item)}>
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

      <Dialog open={modal} onOpenChange={(o) => !o && setModal(false)}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Mapping' : 'Add New Mapping'}</DialogTitle>
          </DialogHeader>
          <FieldGroup className="grid gap-4 md:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="cabang-alkes-CabangSumber">Cabang Sumber</FieldLabel>
              <Input
                id="cabang-alkes-CabangSumber"
                placeholder="Enter Cabang Sumber"
                value={data.CabangSumber}
                onChange={(e) => setData({ ...data, CabangSumber: e.target.value })}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="cabang-alkes-NamaCabangSumber">Nama Cabang Sumber</FieldLabel>
              <Input
                id="cabang-alkes-NamaCabangSumber"
                placeholder="Enter Nama Cabang Sumber"
                value={data.NamaCabangSumber}
                onChange={(e) => setData({ ...data, NamaCabangSumber: e.target.value })}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="cabang-alkes-CabangTarget">Cabang Target</FieldLabel>
              <Input
                id="cabang-alkes-CabangTarget"
                placeholder="Enter Cabang Target"
                value={data.CabangTarget}
                onChange={(e) => setData({ ...data, CabangTarget: e.target.value })}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="cabang-alkes-NamaCabangTarget">Nama Cabang Target</FieldLabel>
              <Input
                id="cabang-alkes-NamaCabangTarget"
                placeholder="Enter Nama Cabang Target"
                value={data.NamaCabangTarget}
                onChange={(e) => setData({ ...data, NamaCabangTarget: e.target.value })}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="cabang-alkes-KodeUpline">Kode Upline</FieldLabel>
              <Input
                id="cabang-alkes-KodeUpline"
                placeholder="Enter Kode Upline (optional)"
                value={data.KodeUpline}
                onChange={(e) => setData({ ...data, KodeUpline: e.target.value })}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="cabang-alkes-NamaUpline">Nama Upline</FieldLabel>
              <Input
                id="cabang-alkes-NamaUpline"
                placeholder="Enter Nama Upline (optional)"
                value={data.NamaUpline}
                onChange={(e) => setData({ ...data, NamaUpline: e.target.value })}
              />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button onClick={editing ? handleUpdate : handleCreate}>
              {editing ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default CabangAlkes
