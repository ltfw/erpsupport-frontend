import { useRef, useState } from 'react'
import * as XLSX from 'xlsx'
import { toast } from 'sonner'
import axios from 'axios'
import { Eye, Upload } from 'lucide-react'
import FilterField from '@/components/app/FilterField'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Field, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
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

const ImportPajak = () => {
  const [excelFile, setExcelFile] = useState(null)
  const [parsedData, setParsedData] = useState([])
  const [selectedGeneration, setSelectedGeneration] = useState('2026')
  const fileInputRef = useRef()

  // Props for radio buttons
  const radioOptions = [
    { id: 'radio1', label: 'Penjualan', value: 'penjualan' },
    { id: 'radio2', label: 'Retur', value: 'retur' },
    { id: 'radio3', label: 'Pembelian', value: 'pembelian' },
  ]
  const [selectedRadio, setSelectedRadio] = useState(radioOptions[0].value)

  const handleFileChange = (e) => {
    setExcelFile(e.target.files[0])
  }

  const handleParseExcel = async (e) => {
    if (!excelFile) return

    const file = excelFile
    const data = await file.arrayBuffer()
    const workbook = XLSX.read(data)

    const worksheet = workbook.Sheets[workbook.SheetNames[0]]
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: '' })
    // Only keep desired columns
    if (selectedRadio === 'penjualan' || selectedRadio === 'pembelian') {
      const cleanedData = jsonData
        .filter((row) => row['Status Faktur'] === 'APPROVED' || row['Status Faktur'] === 'CREDITED')
        .map((row) => ({
          TaxInvoiceNumber: row['Nomor Faktur Pajak'] || '',
          TaxStatus: row['Status Faktur'] || '',
          TaxReference: row['Referensi'] || '',
        }))
      console.log('Parsed Data:', cleanedData)
      setParsedData(cleanedData)
    } else if (selectedRadio === 'retur') {
      const cleanedData = jsonData
        .filter((row) => row['Status'] === 'APPROVED')
        .map((row) => ({
          TaxInvoiceNumber: row['Nomor Faktur'] || '',
          TaxStatus: row['Status'] || '',
          TaxReturNumber: row['Nomor Retur'] || '',
        }))
      console.log('Parsed Data:', cleanedData)
      setParsedData(cleanedData)
    }
  }

  const handleUpload = async () => {
    try {
      await axios.post(`${ENDPOINT_URL}others/importcoretax`, {
        data: parsedData,
        tipe: selectedRadio,
        generation: selectedGeneration,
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
          <CardTitle>Import Pajak</CardTitle>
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
            <FieldSet className="w-auto">
              <FieldLegend className="sr-only">Tipe</FieldLegend>
              <div role="radiogroup" className="flex h-8 items-center gap-4">
                {radioOptions.map((option) => (
                  <Field key={option.id} orientation="horizontal" className="w-auto">
                    <input
                      type="radio"
                      id={option.id}
                      name="radioType"
                      value={option.value}
                      checked={selectedRadio === option.value}
                      onChange={() => setSelectedRadio(option.value)}
                      className="size-4 accent-primary"
                    />
                    <FieldLabel htmlFor={option.id}>{option.label}</FieldLabel>
                  </Field>
                ))}
              </div>
            </FieldSet>
            <Select value={String(selectedGeneration)} onValueChange={setSelectedGeneration}>
              <SelectTrigger aria-label="Data">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {[
                    { label: 'Data 2025', value: '2025' },
                    { label: 'Data 2026', value: '2026' },
                  ].map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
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
                      <TableHead className={headClass}>Tax Invoice Number</TableHead>
                      <TableHead className={headClass}>Status</TableHead>
                      <TableHead className={headClass}>
                        {selectedRadio === 'penjualan' ? 'No Invoice' : 'No Retur'}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {parsedData.map((item, idx) => (
                      <TableRow key={idx}>
                        <TableCell>
                          <Input
                            aria-label="Tax Invoice Number"
                            value={item.TaxInvoiceNumber}
                            onChange={(e) => {
                              const newData = [...parsedData]
                              newData[idx].TaxInvoiceNumber = e.target.value
                              setParsedData(newData)
                            }}
                          />
                        </TableCell>
                        <TableCell>{item.TaxStatus}</TableCell>
                        <TableCell>
                          {selectedRadio === 'penjualan' || selectedRadio === 'pembelian' ? (
                            <Input
                              aria-label={selectedRadio === 'penjualan' ? 'No Invoice' : 'No Retur'}
                              value={item.TaxReference}
                              onChange={(e) => {
                                const newData = [...parsedData]
                                newData[idx].TaxReference = e.target.value
                                setParsedData(newData)
                              }}
                            />
                          ) : (
                            <Input
                              aria-label="No Retur"
                              value={item.TaxReturNumber}
                              onChange={(e) => {
                                const newData = [...parsedData]
                                newData[idx].TaxReturNumber = e.target.value
                                setParsedData(newData)
                              }}
                            />
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div>
                <Button onClick={handleUpload}>
                  <Upload data-icon="inline-start" aria-hidden="true" />
                  Import ke Server
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default ImportPajak
