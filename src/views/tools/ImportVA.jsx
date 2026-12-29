import { useRef, useState } from 'react'
import { toast } from 'sonner'
import axios from 'axios'
import { Eye, Upload } from 'lucide-react'
import FilterField from '@/components/app/FilterField'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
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

const ImportVA = () => {
  const [textFile, setTextFile] = useState(null)
  const [parsedData, setParsedData] = useState([])
  const fileInputRef = useRef()

  const handleFileChange = (e) => {
    setTextFile(e.target.files[0])
  }

  const handleParseFile = async () => {
    if (!textFile) return toast.error('Please select a file')

    try {
      const text = await textFile.text()
      const lines = text.split(/\r?\n/)

      const cleanedData = lines
        .filter((line) => line.startsWith('1'))
        .map((line) => {
          const originalNo = line.substring(0, 12).trim() // keep the original 12-digit number

          // No VA = remove first char, then trim
          const noVA = originalNo.substring(1).trim()

          // Customer Name = from position 12 onward, remove leading zeros and trim
          const customerNameRaw = line.substring(12, 42).trim()
          const customerName = customerNameRaw.replace(/^0+/, '').trim()

          // kodelgn = last 6 digits of originalNo + "C" in front
          const kodelgn = 'C' + originalNo.slice(-6)

          return { noVA, customerName, kodelgn }
        })

      setParsedData(cleanedData)
      toast.info('File loaded successfully')
    } catch (err) {
      console.error(err)
      toast.error('Failed to parse file')
    }
  }

  const handleUpload = async () => {
    if (parsedData.length === 0) return toast.error('No data to upload')

    try {
      await axios.post(`${ENDPOINT_URL}others/importva`, { data: parsedData })
      toast.success('Data imported successfully')
      setTextFile(null)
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
          <CardTitle>Import VA</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="flex flex-wrap items-end gap-4">
            <FilterField label="Pilih TXT" htmlFor="formFile" className="w-full sm:w-80">
              <Input
                type="file"
                id="formFile"
                accept=".txt"
                onChange={handleFileChange}
                ref={fileInputRef}
              />
            </FilterField>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={handleParseFile}>
                <Eye data-icon="inline-start" aria-hidden="true" />
                Preview File
              </Button>
              <Button onClick={handleUpload}>
                <Upload data-icon="inline-start" aria-hidden="true" />
                Import ke Server
              </Button>
            </div>
          </div>

          {parsedData.length > 0 && (
            <>
              <div className="overflow-hidden rounded-lg border">
                <Table>
                  <TableHeader className="bg-muted/60">
                    <TableRow>
                      <TableHead className={headClass}>No VA</TableHead>
                      <TableHead className={headClass}>Customer Name</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {parsedData.map((item, idx) => (
                      <TableRow key={idx}>
                        <TableCell>
                          <Input
                            aria-label="No VA"
                            value={item.noVA}
                            onChange={(e) => {
                              const newData = [...parsedData]
                              newData[idx].noVA = e.target.value
                              setParsedData(newData)
                            }}
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            aria-label="Customer Name"
                            value={item.customerName}
                            onChange={(e) => {
                              const newData = [...parsedData]
                              newData[idx].customerName = e.target.value
                              setParsedData(newData)
                            }}
                          />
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

export default ImportVA
