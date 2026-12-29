import React from 'react'
import RekualifikasiAdd from './views/customer/RekualifikasiAdd'
import NavigationAdmin from './views/admin/NavigationAdmin'
const Customer = React.lazy(() => import('./views/customer/Customer'))
const CustomerEdit = React.lazy(() => import('./views/customer/CustomerEdit'))
const CustomerPrint = React.lazy(() => import('./views/customer/CustomerPrint'))
const ProtectedRoute = React.lazy(() => import('./components/ProtectedRoute'))
const Penjualan = React.lazy(() => import('./views/laporan/penjualan/Penjualan'))
const Persediaan = React.lazy(() => import('./views/laporan/persediaan/Persediaan'))
const ImportPajak = React.lazy(() => import('./views/tools/ImportPajak'))
const OpnameFaktur = React.lazy(() => import('./views/tools/OpnameFaktur'))
const Rekualifikasi = React.lazy(() => import('./views/customer/Rekualifikasi'))
const RayonCabang = React.lazy(() => import('./views/laporan/RayonCabang'))
const DaftarBarang = React.lazy(() => import('./views/laporan/persediaan/DaftarBarang'))
const KonfirmasiPiutang = React.lazy(() => import('./views/piutang/KonfirmasiPiutang'))
const KonfirmasiPiutangPrint = React.lazy(() => import('./views/piutang/KonfirmasiPiutangPrint'))
const UmurPiutang = React.lazy(() => import('./views/piutang/UmurPiutang'))
const EvaluasiAR = React.lazy(() => import('./views/piutang/EvaluasiAR'))
const PelunasanPiutang = React.lazy(() => import('./views/piutang/PelunasanPiutang'))
const AgingARCollection = React.lazy(() => import('./views/piutang/AgingARCollection'))
const KonfirmasiHutang = React.lazy(() => import('./views/hutang/KonfirmasiHutang'))
const KonfirmasiHutangPrint = React.lazy(() => import('./views/hutang/KonfirmasiHutangPrint'))
const ImportVA = React.lazy(() => import('./views/tools/ImportVA'))
const SalesInvoice = React.lazy(() => import('./views/tools/SalesInvoice'))
const ExpiredDate = React.lazy(() => import('./views/tools/ExpiredDate'))
const OutstandingSJ = React.lazy(() => import('./views/laporan/penjualan/OutstandingSJ'))
const OutstandingDT = React.lazy(() => import('./views/laporan/penjualan/OutstandingDT'))
const PenyaluranMasuk = React.lazy(() => import('./views/laporan/alkes/PenyaluranMasuk'))
const ReportFarmasi = React.lazy(() => import('./views/laporan/farmasi/ReportFarmasi'))
const ReportFarmasiTriwulan = React.lazy(
  () => import('./views/laporan/farmasi/ReportFarmasiTriwulan'),
)
const MasterAlkes = React.lazy(() => import('./views/master/MasterAlkes'))
const CabangAlkes = React.lazy(() => import('./views/master/CabangAlkes'))
const DPL = React.lazy(() => import('./views/laporan/penjualan/DPL'))
const PNL = React.lazy(() => import('./views/laporan/penjualan/PNL'))
const PNL2 = React.lazy(() => import('./views/laporan/penjualan/PNL2'))

// Dashboard
const Dashboard = React.lazy(() => import('./views/dashboard/Dashboard'))
const ChangePassword = React.lazy(() => import('./views/pages/ChangePassword'))

const routes = [
  // { path: '/', exact: true, name: 'Home' },
  {
    path: '/dashboard',
    name: 'Dashboard',
    element: (
      <ProtectedRoute>
        <Dashboard />
      </ProtectedRoute>
    ),
  },
  {
    path: '/change-password',
    name: 'Change Password',
    element: (
      <ProtectedRoute>
        <ChangePassword />
      </ProtectedRoute>
    ),
  },
  {
    path: '/customer/customers',
    name: 'Customer',
    element: (
      <ProtectedRoute>
        <Customer />
      </ProtectedRoute>
    ),
  },
  {
    path: '/customer/:id/edit',
    name: 'CustomerEdit',
    element: (
      <ProtectedRoute>
        <CustomerEdit />
      </ProtectedRoute>
    ),
  },
  {
    path: '/customer/:id/print',
    name: 'CustomerPrint',
    element: (
      <ProtectedRoute>
        <CustomerPrint />
      </ProtectedRoute>
    ),
  },
  {
    path: '/report/sales',
    name: 'Penjualan',
    element: (
      <ProtectedRoute>
        <Penjualan />
      </ProtectedRoute>
    ),
  },
  {
    path: '/report/stock',
    name: 'Persediaan Barang',
    element: (
      <ProtectedRoute>
        <Persediaan />
      </ProtectedRoute>
    ),
  },
  {
    path: '/tools/importpajak',
    name: 'Import Faktur Pajak',
    element: (
      <ProtectedRoute>
        <ImportPajak />
      </ProtectedRoute>
    ),
  },
  {
    path: '/tools/opnamefaktur',
    name: 'Opname Faktur',
    element: (
      <ProtectedRoute>
        <OpnameFaktur />
      </ProtectedRoute>
    ),
  },
  {
    path: '/tools/importva',
    name: 'Import VA',
    element: (
      <ProtectedRoute>
        <ImportVA />
      </ProtectedRoute>
    ),
  },
  {
    path: '/tools/salesinvoice',
    name: 'Sales Invoice',
    element: (
      <ProtectedRoute>
        <SalesInvoice />
      </ProtectedRoute>
    ),
  },
  {
    path: '/tools/expireddate',
    name: 'Ubah Expired Date',
    element: (
      <ProtectedRoute>
        <ExpiredDate />
      </ProtectedRoute>
    ),
  },
  {
    path: '/customer/requalify',
    name: 'Rekualifikasi Customer',
    element: (
      <ProtectedRoute>
        <Rekualifikasi />
      </ProtectedRoute>
    ),
  },
  {
    path: '/customer/requalify/add',
    name: 'Form Rekualifikasi Customer',
    element: (
      <ProtectedRoute>
        <RekualifikasiAdd />
      </ProtectedRoute>
    ),
  },
  {
    path: '/admin/navigation',
    name: 'Navigation',
    element: (
      <ProtectedRoute>
        <NavigationAdmin />
      </ProtectedRoute>
    ),
  },
  {
    path: '/report/rayon',
    name: 'Rayon Cabang',
    element: (
      <ProtectedRoute>
        <RayonCabang />
      </ProtectedRoute>
    ),
  },
  {
    path: '/report/daftarbarang',
    name: 'Rayon Cabang',
    element: (
      <ProtectedRoute>
        <DaftarBarang />
      </ProtectedRoute>
    ),
  },
  {
    path: '/piutang/konfirmasipiutang',
    name: 'Konfirmasi Piutang',
    element: (
      <ProtectedRoute>
        <KonfirmasiPiutang />
      </ProtectedRoute>
    ),
  },
  {
    path: '/piutang/umurpiutang',
    name: 'Umur Piutang',
    element: (
      <ProtectedRoute>
        <UmurPiutang />
      </ProtectedRoute>
    ),
  },
  {
    path: '/piutang/evaluasiar',
    name: 'Evaluasi AR',
    element: (
      <ProtectedRoute>
        <EvaluasiAR />
      </ProtectedRoute>
    ),
  },
  {
    path: '/piutang/pelunasanpiutang',
    name: 'Laporan Pelunasan Piutang',
    element: (
      <ProtectedRoute>
        <PelunasanPiutang />
      </ProtectedRoute>
    ),
  },
  {
    path: '/piutang/agingarcollection',
    name: 'Aging AR & Collection',
    element: (
      <ProtectedRoute>
        <AgingARCollection />
      </ProtectedRoute>
    ),
  },
  {
    path: '/piutang/konfirmasipiutang/:customerId/print',
    name: 'Cetak Konfirmasi Piutang',
    element: (
      <ProtectedRoute>
        <KonfirmasiPiutangPrint />
      </ProtectedRoute>
    ),
  },
  {
    path: '/hutang/konfirmasihutang',
    name: 'Konfirmasi Hutang',
    element: (
      <ProtectedRoute>
        <KonfirmasiHutang />
      </ProtectedRoute>
    ),
  },
  {
    path: '/hutang/konfirmasihutang/:endDate/:selectedSupplier/print',
    name: 'Cetak Konfirmasi Hutang',
    element: (
      <ProtectedRoute>
        <KonfirmasiHutangPrint />
      </ProtectedRoute>
    ),
  },
  {
    path: '/report/outstandingsj/',
    name: 'Outstanding SJ',
    element: (
      <ProtectedRoute>
        <OutstandingSJ />
      </ProtectedRoute>
    ),
  },
  {
    path: '/report/outstandingdt/',
    name: 'Outstanding DT',
    element: (
      <ProtectedRoute>
        <OutstandingDT />
      </ProtectedRoute>
    ),
  },
  {
    path: '/alkes/penyaluranmasuk/',
    name: 'Penyaluran Masuk',
    element: (
      <ProtectedRoute>
        <PenyaluranMasuk />
      </ProtectedRoute>
    ),
  },
  {
    path: '/farmasi/report/',
    name: 'Report Farmasi',
    element: (
      <ProtectedRoute>
        <ReportFarmasi />
      </ProtectedRoute>
    ),
  },
  {
    path: '/farmasi/reporttriwulan',
    name: 'Report Farmasi Triwulan',
    element: (
      <ProtectedRoute>
        <ReportFarmasiTriwulan />
      </ProtectedRoute>
    ),
  },
  {
    path: '/master/alkes/',
    name: 'Master Alkes',
    element: (
      <ProtectedRoute>
        <MasterAlkes />
      </ProtectedRoute>
    ),
  },
  {
    path: '/master/cabangalkes/',
    name: 'Cabang Alkes',
    element: (
      <ProtectedRoute>
        <CabangAlkes />
      </ProtectedRoute>
    ),
  },
  {
    path: '/report/dpl/',
    name: 'DPL',
    element: (
      <ProtectedRoute>
        <DPL />
      </ProtectedRoute>
    ),
  },
  {
    path: '/report/pnl/',
    name: 'PNL',
    element: (
      <ProtectedRoute>
        <PNL />
      </ProtectedRoute>
    ),
  },
  {
    path: '/report/pnl2/',
    name: 'PNL2',
    element: (
      <ProtectedRoute>
        <PNL2 />
      </ProtectedRoute>
    ),
  },
  {
    path: '/master/alkes',
    name: 'Master Alkes',
    element: (
      <ProtectedRoute>
        <MasterAlkes />
      </ProtectedRoute>
    ),
  },
]

export default routes
