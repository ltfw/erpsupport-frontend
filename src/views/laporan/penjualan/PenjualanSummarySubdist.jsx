import PenjualanSummaryTable, { isTotalRow } from './PenjualanSummaryTable'

const cabangName = (row) => `${row.KodeDept} - ${row.NamaDept}`

const GROUP_COLUMNS = [
  {
    header: 'Cabang',
    width: 24,
    value: (row) => {
      if (row.IsGrandTotal) return 'GRAND TOTAL'
      if (row.IsJenisTotal) return `Total ${row.Kelompok}`
      if (row.IsCabangTotal) return `Total ${cabangName(row)}`
      return cabangName(row)
    },
  },
  { header: 'Jenis', width: 12, value: (row) => (isTotalRow(row) ? '' : row.Kelompok) },
]

const rowKey = (row) =>
  `${row.NamaDept}-${row.Kelompok}-${row.IsCabangTotal}-${row.IsJenisTotal}-${row.IsGrandTotal}`

const renderNote = (response) =>
  `Subdist = customer group ${response?.subdistGroups?.join(', ') || 'FAS, SDP'}. Customer group lain masuk Reguler.`

const EXCEL = {
  sheetName: 'Summary Subdist',
  title: 'Laporan Penjualan per Subdist PT Satoria Distribusi Lestari',
  fileName: 'Laporan Penjualan per Subdist SDL',
}

const PenjualanSummarySubdist = (props) => (
  <PenjualanSummaryTable
    {...props}
    endpoint="sales/summary-subdist"
    groupColumns={GROUP_COLUMNS}
    rowKey={rowKey}
    renderNote={renderNote}
    excel={EXCEL}
  />
)

export default PenjualanSummarySubdist
