import PenjualanSummaryTable from './PenjualanSummaryTable'

const GROUP_COLUMNS = [
  {
    header: 'Cabang',
    width: 24,
    value: (row) => {
      if (row.IsGrandTotal) return 'GRAND TOTAL'
      if (row.IsCabangTotal) return `Total ${row.NamaDept}`
      return row.NamaDept
    },
  },
  {
    header: 'Salesman',
    width: 30,
    value: (row) => (row.IsCabangTotal || row.IsGrandTotal ? '' : row.NamaSales),
  },
]

const rowKey = (row) => `${row.NamaDept}-${row.KodeSales}-${row.IsCabangTotal}-${row.IsGrandTotal}`

const EXCEL = {
  sheetName: 'Per Cabang Per Salesman',
  title: 'Laporan Penjualan per Cabang per Salesman PT Satoria Distribusi Lestari',
  fileName: 'Laporan Penjualan per Cabang per Salesman SDL',
}

const PenjualanSummarySalesman = (props) => (
  <PenjualanSummaryTable
    {...props}
    endpoint="sales/summary-salesman"
    groupColumns={GROUP_COLUMNS}
    rowKey={rowKey}
    excel={EXCEL}
  />
)

export default PenjualanSummarySalesman
