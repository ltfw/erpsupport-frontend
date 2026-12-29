import { useRef, useState } from 'react'
import * as XLSX from 'xlsx'
import { toast } from 'sonner'
import axios from 'axios'
import { Eye, Send } from 'lucide-react'
import FilterField from '@/components/app/FilterField'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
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

const headClass = 'text-xs font-semibold tracking-wide text-muted-foreground uppercase'

const ENDPOINT_URL = import.meta.env.VITE_BACKEND_URL

const OpnameFaktur = () => {
  const [excelFile, setExcelFile] = useState(null)
  const [parsedData, setParsedData] = useState([])
  const fileInputRef = useRef()

  const statusOptions = [
    'Lunas',
    'Fisik Ada',
    'Tanda Terima Faktur',
    'Potongan Retur',
    'SSP',
    'Fisik Tidak Ada',
  ]

  const handleFileChange = (e) => {
    setExcelFile(e.target.files[0])
  }

  const handleParseExcel = async (e) => {
    if (!excelFile) return

    const file = excelFile
    const data = await file.arrayBuffer()
    const workbook = XLSX.read(data)

    const worksheet = workbook.Sheets[workbook.SheetNames[0]]
    const jsonData = XLSX.utils.sheet_to_json(worksheet, {
      defval: '',
      header: 4, // 1-indexed, row 4 contains headers, data starts from row 5
    })

    // Extract desired columns
    const cleanedData = jsonData.map((row) => ({
      NoFaktur: row['No. Faktur'] || '',
      NamaCustomer: row['Nama Customer'] || '',
      NominalSystem: row['Nilai Piutang'] || '',
      NominalOpname: '',
      Status: '',
    }))

    console.log('Parsed Data:', cleanedData)
    setParsedData(cleanedData)
  }

  const handleUpload = async () => {
    try {
      await axios.post(`${ENDPOINT_URL}others/opnamefaktur`, {
        data: parsedData,
      })
      toast.success('Data imported successfully')
      setExcelFile(null)
      setParsedData([])
      fileInputRef.current.value = null
    } catch (err) {
      console.error(err)
      toast.error('Failed to import data')
    }
  }

  return (
    <div data-slot="page" className="flex flex-col gap-6">
      <Card>
        <CardHeader className="border-b">
          <CardTitle>Opname Faktur</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="flex flex-wrap items-end gap-4">
            <FilterField label="Pilih EXCEL" htmlFor="formFile" className="w-full sm:w-80">
              <Input
                type="file"
                id="formFile"
                accept=".xlsx"
                onChange={handleFileChange}
                ref={fileInputRef}
              />
            </FilterField>
            <Button onClick={handleParseExcel}>
              <Eye data-icon="inline-start" aria-hidden="true" />
              Preview EXCEL
            </Button>
          </div>

          {parsedData.length > 0 && (
            <>
              <div className="overflow-hidden rounded-lg border">
                <Table>
                  <TableHeader className="bg-muted/60">
                    <TableRow>
                      <TableHead className={headClass}>No Faktur</TableHead>
                      <TableHead className={headClass}>Nama Customer</TableHead>
                      <TableHead className={`${headClass} text-right`}>Nominal System</TableHead>
                      <TableHead className={headClass}>Nominal Opname</TableHead>
                      <TableHead className={headClass}>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {parsedData.map((item, idx) => (
                      <TableRow key={idx}>
                        <TableCell>
                          <Input
                            aria-label="No Faktur"
                            value={item.NoFaktur}
                            onChange={(e) => {
                              const newData = [...parsedData]
                              newData[idx].NoFaktur = e.target.value
                              setParsedData(newData)
                            }}
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            aria-label="Nama Customer"
                            value={item.NamaCustomer}
                            onChange={(e) => {
                              const newData = [...parsedData]
                              newData[idx].NamaCustomer = e.target.value
                              setParsedData(newData)
                            }}
                          />
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {item.NominalSystem}
                        </TableCell>
                        <TableCell>
                          <Input
                            aria-label="Nominal Opname"
                            value={item.NominalOpname}
                            onChange={(e) => {
                              const newData = [...parsedData]
                              newData[idx].NominalOpname = e.target.value
                              setParsedData(newData)
                            }}
                          />
                        </TableCell>
                        <TableCell>
                          <Select
                            value={item.Status || ''}
                            onValueChange={(value) => {
                              const newData = [...parsedData]
                              newData[idx].Status = value
                              setParsedData(newData)
                            }}
                          >
                            <SelectTrigger aria-label="Status" className="w-full">
                              <SelectValue placeholder="Pilih Status" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectGroup>
                                {statusOptions.map((option) => (
                                  <SelectItem key={option} value={String(option)}>
                                    {option}
                                  </SelectItem>
                                ))}
                              </SelectGroup>
                            </SelectContent>
                          </Select>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div>
                <Button onClick={handleUpload}>
                  <Send data-icon="inline-start" aria-hidden="true" />
                  Submit
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default OpnameFaktur
