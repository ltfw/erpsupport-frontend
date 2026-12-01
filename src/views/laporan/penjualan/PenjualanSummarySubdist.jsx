import { useEffect, useRef, useState } from 'react'
import {
  CAlert,
  CButton,
  CSpinner,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilSpreadsheet } from '@coreui/icons'
import axios from 'axios'
import ExcelJS from 'exceljs'
import { saveAs } from 'file-saver'
import { formatRupiah } from '../../../utils/Number'
import { formatDateToDDMMYYYY, getCurrentDateTimeFormatted } from '../../../utils/Date'

const ENDPOINT_URL = import.meta.env.VITE_BACKEND_URL

// Percent columns are that value as a share of Value HNA Jual in the same row.
const COLUMNS = [
  { id: 'hna', key: 'ValueHNA', header: 'Value HNA Jual' },
  { id: 'dist', key: 'ValueDiscDist', header: 'Disc Distributor' },
  { id: 'distPct', key: 'ValueDiscDist', header: '% Disc Distributor', percent: true },
  { id: 'princ', key: 'ValueDiscPrinc', header: 'Disc Principle' },
  { id: 'princPct', key: 'ValueDiscPrinc', header: '% Disc Principle', percent: true },
  { id: 'disc', key: 'TotalValueDisc', header: 'Total Disc' },
  { id: 'discPct', key: 'TotalValueDisc', header: '% Total Disc', percent: true },
]

const isTotalRow = (row) => row.IsCabangTotal || row.IsJenisTotal || row.IsGrandTotal

const cabangLabel = (row) => {
  if (row.IsGrandTotal) return 'GRAND TOTAL'
  if (row.IsJenisTotal) return `Total ${row.Kelompok}`
  if (row.IsCabangTotal) return `Total ${row.NamaDept}`
  return row.NamaDept
}

const jenisLabel = (row) => (isTotalRow(row) ? '' : row.Kelompok)

// Share of Value HNA Jual for the row; null when there is no sales value.
const ratioOfHna = (row, key) => {
  const hna = parseFloat(row.ValueHNA)
  if (!hna) return null
  return parseFloat(row[key] || 0) / hna
}

const formatPercent = (ratio) =>
  ratio == null
    ? '-'
    : `${(ratio * 100).toLocaleString('id-ID', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}%`

const rowColor = (row) => {
  if (row.IsGrandTotal) return 'dark'
  if (row.IsJenisTotal) return 'secondary'
  if (row.IsCabangTotal) return 'light'
  return undefined
}

// A branch total only adds information when the branch has both Subdist and Reguler rows.
const visibleRows = (rows) =>
  rows.filter(
    (row) =>
      !row.IsCabangTotal ||
      rows.filter((r) => !isTotalRow(r) && r.NamaDept === row.NamaDept).length > 1,
  )

const PenjualanSummarySubdist = ({ active, filters, rangeError }) => {
  const [rows, setRows] = useState([])
  const [subdistGroups, setSubdistGroups] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const loadedKey = useRef(null)

  const { cabang, supplier, barang, search, startDate, endDate } = filters
  const [debouncedSearch, setDebouncedSearch] = useState(search)

  // The summary query is heavy, so typing in the search box waits for a pause.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 500)
    return () => clearTimeout(t)
  }, [search])

  const buildParams = () => {
    const params = new URLSearchParams()
    params.append('start_date', startDate)
    params.append('end_date', endDate)
    if (debouncedSearch) params.append('search', debouncedSearch)
    if (cabang.length > 0) params.append('cabang', cabang.join(','))
    if (supplier.length > 0) params.append('vendor', supplier.join(','))
    if (barang.length > 0) params.append('barang', barang.join(','))
    return params.toString()
  }

  const queryKey = rangeError ? null : buildParams()

  // Load only while the tab is open, and only when the filters changed since the last load.
  useEffect(() => {
    if (!active || !queryKey || loadedKey.current === queryKey) return
    let cancelled = false
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const response = await axios.get(`${ENDPOINT_URL}sales/summary-subdist?${queryKey}`)
        if (cancelled) return
        setRows(visibleRows(response.data.data))
        setSubdistGroups(response.data.subdistGroups || [])
        loadedKey.current = queryKey
      } catch (err) {
        if (cancelled) return
        console.error('Error fetching sales summary per subdist:', err)
        setRows([])
        setError(err.response?.data?.error || 'Gagal memuat summary per subdist')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [active, queryKey])

  const exportToExcel = async () => {
    if (rangeError) return alert(rangeError)
    const userData = JSON.parse(localStorage.getItem('user'))
    try {
      const workbook = new ExcelJS.Workbook()
      const worksheet = workbook.addWorksheet('Summary Subdist')
      const headers = ['Cabang', 'Jenis', ...COLUMNS.map((c) => c.header)]
      const lastCol = worksheet.getColumn(headers.length).letter

      const titleRows = [
        [
          'A2',
          'Laporan Penjualan per Subdist PT Satoria Distribusi Lestari',
          { size: 16, bold: true },
        ],
        [
          'A3',
          `Periode ${formatDateToDDMMYYYY(startDate)} s.d. ${formatDateToDDMMYYYY(endDate)}`,
          { size: 12, bold: true },
        ],
        [
          'A4',
          `Exported at ${getCurrentDateTimeFormatted()} by ${userData?.UserName || '-'}`,
          { italic: true, size: 10 },
        ],
      ]
      titleRows.forEach(([cell, value, font]) => {
        const row = cell.slice(1)
        worksheet.mergeCells(`A${row}:${lastCol}${row}`)
        worksheet.getCell(cell).value = value
        worksheet.getCell(cell).font = font
        worksheet.getCell(cell).alignment = { horizontal: row === '4' ? 'right' : 'center' }
      })

      worksheet.columns = [
        { width: 24 },
        { width: 12 },
        ...COLUMNS.map((c) =>
          c.percent
            ? { width: 14, style: { numFmt: '0.00%' } }
            : { width: 20, style: { numFmt: '#,##0.00' } },
        ),
      ]

      const headerRow = worksheet.getRow(6)
      headerRow.values = headers
      headerRow.font = { bold: true }

      rows.forEach((row) => {
        const added = worksheet.addRow([
          cabangLabel(row),
          jenisLabel(row),
          ...COLUMNS.map((c) =>
            c.percent
              ? ratioOfHna(row, c.key)
              : Math.round(parseFloat(row[c.key] || 0) * 100) / 100,
          ),
        ])
        if (isTotalRow(row)) added.font = { bold: true }
      })

      worksheet.views = [{ state: 'frozen', ySplit: 6 }]

      const buffer = await workbook.xlsx.writeBuffer()
      saveAs(new Blob([buffer]), `Laporan Penjualan per Subdist SDL ${startDate} - ${endDate}.xlsx`)
    } catch (err) {
      alert('Gagal mengunduh data!')
      console.error('Error exporting summary to Excel:', err)
    }
  }

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-2">
        <div className="text-body-secondary small">
          Subdist = customer group {subdistGroups.join(', ') || 'FAS, SDP'}. Customer group lain
          masuk Reguler.
        </div>
        <CButton
          color="warning"
          size="sm"
          onClick={exportToExcel}
          disabled={loading || rows.length === 0}
        >
          <CIcon icon={cilSpreadsheet} className="me-2" />
          Excel
        </CButton>
      </div>

      {error && <CAlert color="danger">{error}</CAlert>}

      <CTable bordered hover responsive small>
        <CTableHead>
          <CTableRow>
            <CTableHeaderCell>Cabang</CTableHeaderCell>
            <CTableHeaderCell>Jenis</CTableHeaderCell>
            {COLUMNS.map((c) => (
              <CTableHeaderCell key={c.id} className="text-end">
                {c.header}
              </CTableHeaderCell>
            ))}
          </CTableRow>
        </CTableHead>
        <CTableBody>
          {loading && (
            <CTableRow>
              <CTableDataCell colSpan={COLUMNS.length + 2} className="text-center">
                <CSpinner size="sm" className="me-2" />
                Memuat data...
              </CTableDataCell>
            </CTableRow>
          )}
          {!loading && rows.length === 0 && (
            <CTableRow>
              <CTableDataCell colSpan={COLUMNS.length + 2} className="text-center">
                Tidak ada data
              </CTableDataCell>
            </CTableRow>
          )}
          {!loading &&
            rows.map((row) => (
              <CTableRow
                key={`${row.NamaDept}-${row.Kelompok}-${row.IsCabangTotal}-${row.IsJenisTotal}-${row.IsGrandTotal}`}
                color={rowColor(row)}
                className={isTotalRow(row) ? 'fw-bold' : undefined}
              >
                <CTableDataCell>{cabangLabel(row)}</CTableDataCell>
                <CTableDataCell>{jenisLabel(row)}</CTableDataCell>
                {COLUMNS.map((c) => (
                  <CTableDataCell key={c.id} className="text-end text-nowrap">
                    {c.percent ? formatPercent(ratioOfHna(row, c.key)) : formatRupiah(row[c.key])}
                  </CTableDataCell>
                ))}
              </CTableRow>
            ))}
        </CTableBody>
      </CTable>
    </>
  )
}

export default PenjualanSummarySubdist
