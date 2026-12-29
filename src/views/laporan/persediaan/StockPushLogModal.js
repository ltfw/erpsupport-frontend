import { useEffect, useState } from 'react'
import { AlertCircle, RefreshCw } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import axios from 'axios'
import { DataTable } from 'src/components'
const ENDPOINT_URL = import.meta.env.VITE_BACKEND_URL

const STATUS_VARIANT = { SUCCESS: 'success', FAILED: 'destructive', SKIPPED: 'secondary' }

const formatDateTime = (value) => {
  if (!value) return '-'
  const [date, time] = value.split(' ')
  const [year, month, day] = date.split('-')
  return `${day}/${month}/${year} ${time}`
}

const formatDate = (value) => (value ? formatDateTime(value).split(' ')[0] : '-')

const LogDetail = ({ data }) => (
  <div className="flex flex-col gap-2 text-sm">
    {data.Branches?.length > 0 && (
      <div>
        <strong>Per cabang:</strong>{' '}
        {data.Branches.map((b) => `${b.distributor_code}: ${b.items} item`).join(', ')}
      </div>
    )}
    {data.HttpStatus && (
      <div>
        <strong>HTTP status:</strong> {data.HttpStatus}
      </div>
    )}
    {data.Message && (
      <div>
        <strong>Pesan:</strong> {data.Message}
      </div>
    )}
    {data.ResponseBody && (
      <div>
        <strong>Respon Stock API:</strong>
        <pre className="mt-1 rounded-md bg-muted p-2 font-mono text-xs whitespace-pre-wrap">
          {data.ResponseBody}
        </pre>
      </div>
    )}
  </div>
)

const StockPushLogModal = ({ visible, onClose }) => {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [totalRows, setTotalRows] = useState(0)
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [error, setError] = useState('')

  const loadLogs = async (page, perPage) => {
    setLoading(true)
    setError('')
    try {
      const response = await axios.get(`${ENDPOINT_URL}stocks/perbatch/push-logs`, {
        params: { page, per_page: perPage },
      })
      setData(response.data.data)
      setTotalRows(response.data.pagination.total)
    } catch (err) {
      console.error('Error fetching push logs:', err)
      setError(err.response?.data?.message || err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (visible) loadLogs(page, perPage)
  }, [visible, page, perPage])

  const columns = [
    {
      name: 'Waktu',
      selector: (row) => formatDateTime(row.StartedAt),
      width: '160px',
    },
    {
      name: 'Pemicu',
      selector: (row) =>
        row.TriggerBy === 'cron' ? 'Otomatis' : row.TriggerBy.replace('manual:', 'Manual: '),
      wrap: true,
    },
    {
      name: 'Tgl Stok',
      selector: (row) => formatDate(row.StockDate),
      width: '110px',
    },
    {
      name: 'Request ID',
      selector: (row) => row.RequestId || '-',
      wrap: true,
    },
    {
      name: 'Status',
      cell: (row) => (
        <Badge variant={STATUS_VARIANT[row.Status] || 'secondary'}>{row.Status}</Badge>
      ),
      width: '100px',
    },
    {
      name: 'Total Item',
      selector: (row) => row.TotalItems ?? '-',
      right: true,
      width: '100px',
    },
  ]

  return (
    <Dialog open={visible} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="flex max-h-[90vh] flex-col sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle>Log Push Stok</DialogTitle>
        </DialogHeader>
        <div className="flex min-h-0 flex-col gap-3 overflow-y-auto">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              Push otomatis setiap hari jam 09:00 WIB (kecuali Minggu). Klik baris untuk melihat
              detail.
            </p>
            <Button variant="outline" size="sm" onClick={() => loadLogs(page, perPage)}>
              <RefreshCw data-icon="inline-start" aria-hidden="true" />
              Refresh
            </Button>
          </div>
          {error && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>Gagal memuat log: {error}</AlertDescription>
            </Alert>
          )}
          <DataTable
            dense
            columns={columns}
            data={data}
            progressPending={loading}
            pagination
            paginationServer
            paginationTotalRows={totalRows}
            onChangePage={setPage}
            onChangeRowsPerPage={(newPerPage, newPage) => {
              setPerPage(newPerPage)
              setPage(newPage)
            }}
            expandableRows
            expandableRowsComponent={LogDetail}
            expandOnRowClicked
            noDataComponent={
              <Empty className="border-0 p-6">
                <EmptyHeader>
                  <EmptyTitle>Belum ada log push stok</EmptyTitle>
                </EmptyHeader>
              </Empty>
            }
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default StockPushLogModal
