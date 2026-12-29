import React, { useState, useEffect } from 'react'
import Select from 'react-select'
import selectStyles from '@/lib/react-select-styles'
import { toast } from 'sonner'
import axios from 'axios'
import { Download, Save } from 'lucide-react'
import FilterField from '@/components/app/FilterField'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

const ENDPOINT_URL = import.meta.env.VITE_BACKEND_URL

const RekualifikasiAdd = () => {
  const [customerData, setCustomerData] = useState([])
  const [rayonOptions, setRayonOptions] = useState([])
  const [selectedRayon, setSelectedRayon] = useState(null)
  const [groupOptions, setGroupOptions] = useState([])
  const [selectedGroup, setSelectedGroup] = useState(null)

  const fetchRayonCustomer = async () => {
    const params = new URLSearchParams()

    if (selectedRayon) {
      params.append('rayon', selectedRayon.value)
      console.log('selectedRayon', selectedRayon.value)
    }

    if (selectedGroup) {
      params.append('group', selectedGroup.map((item) => item.value).join(','))
    }

    // console.log('params', selectedGroup.map(item => item.value).join(','))

    const response = await axios.get(`${ENDPOINT_URL}customers/rayoncustomer?${params.toString()}`)
    const dataWithDefaults = response.data.data.map((item) => ({
      ...item,
      BawaSalesman: item.BawaSalesman || false,
      SudahBalik: item.SudahBalik || false,
      SudahUpdate: item.SudahUpdate || false,
      SudahLengkap: item.SudahLengkap || false,
    }))
    console.log('dataWithDefaults', dataWithDefaults)
    console.log('First item:', dataWithDefaults[0]) // Log the first item specifically
    setCustomerData(dataWithDefaults)
  }

  const fetchSalesman = async () => {
    const response = await axios.get(`${ENDPOINT_URL}others/rayonsalesman`)
    const options = response.data.data.map((item) => ({
      value: item.RayonCode,
      label: item.RayonCode + ' - ' + item.NamaSales,
    }))
    setRayonOptions(options)
  }

  const fetchGroup = async () => {
    const response = await axios.get(`${ENDPOINT_URL}others/customergroups`)
    const options = response.data.data.map((item) => ({
      value: item.CustomerGroupId,
      label: item.CustomerGroupCode + ' - ' + item.CustomerGroupName,
    }))

    // Add "All Group" at the beginning
    options.unshift({
      value: '',
      label: 'All Group',
    })

    setGroupOptions(options)
  }

  const handleSave = async () => {
    try {
      console.log('Saving customerData:', customerData)
      await axios.post(`${ENDPOINT_URL}customers/rayoncustomer`, {
        header: {
          KodeDept: customerData[0].KodeDept,
          RayonName: customerData[0].RayonName,
          NamaSales: customerData[0].NamaSales,
        },
        detail: customerData,
      })
      toast.success('Data saved successfully')
      // setCustomerData([])
      // navigate(-1)
    } catch (err) {
      console.error(err)
      toast.error('Failed to save data')
    }
  }

  useEffect(() => {
    fetchSalesman()
    fetchGroup()
  }, [])

  return (
    <div data-slot="page" className="flex flex-col gap-6">
      <Card>
        <CardHeader className="border-b">
          <CardTitle>Form Rekualifikasi Control</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-12">
            <FilterField label="Rayon" htmlFor="rekualifikasi-rayon" className="lg:col-span-4">
              <Select
                inputId="rekualifikasi-rayon"
                options={rayonOptions}
                value={selectedRayon}
                onChange={setSelectedRayon}
                styles={selectStyles}
              />
            </FilterField>
            <FilterField
              label="Customer Group"
              htmlFor="rekualifikasi-group"
              className="lg:col-span-4"
            >
              <Select
                inputId="rekualifikasi-group"
                options={groupOptions}
                value={selectedGroup}
                onChange={setSelectedGroup}
                styles={selectStyles}
                isMulti
              />
            </FilterField>
            <Button variant="outline" className="w-full lg:col-span-2" onClick={fetchRayonCustomer}>
              <Download data-icon="inline-start" aria-hidden="true" />
              Load Data
            </Button>
            <Button className="w-full lg:col-span-2" onClick={handleSave}>
              <Save data-icon="inline-start" aria-hidden="true" />
              Save Data
            </Button>
          </div>

          <div className="overflow-hidden rounded-lg border" style={{ fontSize: 12 }}>
            <Table className="text-xs">
              <TableHeader className="bg-muted/60">
                <TableRow>
                  <TableHead
                    scope="col"
                    className="whitespace-normal text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                  >
                    Cabang
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="whitespace-normal text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                  >
                    Rayon
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="whitespace-normal text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                  >
                    Salesman
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="whitespace-normal text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                  >
                    Kode Customer
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="whitespace-normal text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                  >
                    Nama Customer
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="whitespace-normal text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                  >
                    Badan Usaha
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="whitespace-normal text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                  >
                    Customer Group
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="whitespace-normal text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                  >
                    Dibawa Salesman
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="whitespace-normal text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                  >
                    Sudah Dikembalikan
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="whitespace-normal text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                  >
                    Sudah Update
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="whitespace-normal text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                  >
                    Dokumen Sudah Lengkap / Tidak Ada Perubahan
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customerData.map((item, idx) => (
                  <TableRow key={idx}>
                    <TableCell>{item.NamaDept}</TableCell>
                    <TableCell>{item.RayonName}</TableCell>
                    <TableCell>{item.NamaSales}</TableCell>
                    <TableCell>{item.KodeLgn}</TableCell>
                    <TableCell className="whitespace-normal">
                      {item.NamaLgn}, {item.BusinessEntityName}
                    </TableCell>
                    <TableCell>{item.BusinessEntityName}</TableCell>
                    <TableCell>{item.CustomerGroupName}</TableCell>
                    <TableCell className="text-center">
                      <Checkbox
                        aria-label="Dibawa Salesman"
                        onCheckedChange={(checked) => {
                          console.log('e.target.checked', checked)

                          const updatedData = [...customerData]
                          updatedData[idx].BawaSalesman = checked === true
                          setCustomerData(updatedData)
                        }}
                        checked={customerData[idx].BawaSalesman || false}
                      />
                    </TableCell>
                    <TableCell className="text-center">
                      <Checkbox
                        aria-label="Sudah Dikembalikan"
                        onCheckedChange={(checked) => {
                          const updatedData = [...customerData]
                          updatedData[idx].SudahBalik = checked === true
                          setCustomerData(updatedData)
                        }}
                        checked={customerData[idx].SudahBalik || false}
                      />
                    </TableCell>
                    <TableCell className="text-center">
                      <Checkbox
                        aria-label="Sudah Update"
                        onCheckedChange={(checked) => {
                          const updatedData = [...customerData]
                          updatedData[idx].SudahUpdate = checked === true
                          setCustomerData(updatedData)
                        }}
                        checked={customerData[idx].SudahUpdate || false}
                      />
                    </TableCell>
                    <TableCell className="text-center">
                      <Checkbox
                        aria-label="Dokumen Sudah Lengkap / Tidak Ada Perubahan"
                        onCheckedChange={(checked) => {
                          const updatedData = [...customerData]
                          updatedData[idx].SudahLengkap = checked === true
                          setCustomerData(updatedData)
                        }}
                        checked={customerData[idx].SudahLengkap || false}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default RekualifikasiAdd
