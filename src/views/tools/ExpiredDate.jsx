import { useCallback, useEffect, useState } from 'react'
import {
  CAlert,
  CButton,
  CCard,
  CCardBody,
  CCardHeader,
  CCol,
  CFormCheck,
  CFormInput,
  CFormSelect,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CRow,
  CSpinner,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilCalendar, cilClone } from '@coreui/icons'
import axios from 'axios'
import { toast, ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import Pagination from '../../components/Pagination'
import { formatDateToDDMMYYYY } from '../../utils/Date'

const ENDPOINT_URL = import.meta.env.VITE_BACKEND_URL
const MIN_SEARCH_LENGTH = 3

const formatEd = (date) => (date ? formatDateToDDMMYYYY(date) : '(kosong)')

const batchKey = (b) => `${b.KodeItem}|${b.BatchNumber}`

const batchTotal = (b) => b.expiredDates.reduce((sum, e) => sum + e.JmlTransaksi, 0)

const ExpiredDate = () => {
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [totalRows, setTotalRows] = useState(0)
  const [perPage, setPerPage] = useState(20)
  const [page, setPage] = useState(1)
  const [reloadToken, setReloadToken] = useState(0)

  const [modalOpen, setModalOpen] = useState(false)
  const [batches, setBatches] = useState([])
  const [batchesTruncated, setBatchesTruncated] = useState(false)
  const [loadingBatches, setLoadingBatches] = useState(false)
  const [selectedBatchKey, setSelectedBatchKey] = useState('')
  const [selectedEd, setSelectedEd] = useState('')
  const [saving, setSaving] = useState(false)

  const [doubleOpen, setDoubleOpen] = useState(false)
  const [doubleRows, setDoubleRows] = useState([])
  const [loadingDouble, setLoadingDouble] = useState(false)

  const canEdit = JSON.parse(localStorage.getItem('user'))?.UserRoleCode === 'ADM'
  const searchReady = debouncedSearch.length >= MIN_SEARCH_LENGTH

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(1)
    }, 400)
    return () => clearTimeout(t)
  }, [search])

  const loadTransactions = useCallback(async () => {
    if (!searchReady) {
      setData([])
      setTotalRows(0)
      return
    }
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({
        search: debouncedSearch,
        page,
        per_page: perPage,
      })
      const response = await axios.get(`${ENDPOINT_URL}tools/expireddate?${params.toString()}`)
      setData(response.data.data)
      setTotalRows(response.data.pagination.total)
    } catch (err) {
      console.error('Error fetching batch transactions:', err)
      setData([])
      setTotalRows(0)
      setError(err.response?.data?.error || 'Gagal memuat data transaksi batch')
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, page, perPage, searchReady])

  useEffect(() => {
    loadTransactions()
  }, [loadTransactions, reloadToken])

  const openModal = async () => {
    setModalOpen(true)
    setBatches([])
    setSelectedBatchKey('')
    setSelectedEd('')
    setLoadingBatches(true)
    try {
      const response = await axios.get(
        `${ENDPOINT_URL}tools/expireddate/batches?search=${encodeURIComponent(debouncedSearch)}`,
      )
      // Batches whose transactions disagree on the expiry date are the ones to fix, so list them first.
      const list = [...response.data.data].sort(
        (a, b) => (b.expiredDates.length > 1) - (a.expiredDates.length > 1),
      )
      setBatches(list)
      setBatchesTruncated(response.data.truncated)
      if (list.length > 0) setSelectedBatchKey(batchKey(list[0]))
    } catch (err) {
      console.error('Error fetching batches:', err)
      toast.error(err.response?.data?.error || 'Gagal memuat daftar batch')
      setModalOpen(false)
    } finally {
      setLoadingBatches(false)
    }
  }

  const openDoubleModal = async () => {
    setDoubleOpen(true)
    setDoubleRows([])
    setLoadingDouble(true)
    try {
      const response = await axios.get(`${ENDPOINT_URL}tools/expireddate/double`)
      setDoubleRows(response.data.data)
    } catch (err) {
      console.error('Error fetching double expired dates:', err)
      toast.error(err.response?.data?.error || 'Gagal memuat data double ED')
      setDoubleOpen(false)
    } finally {
      setLoadingDouble(false)
    }
  }

  const doubleBatchCount = new Set(doubleRows.map(batchKey)).size

  const selectedBatch = batches.find((b) => batchKey(b) === selectedBatchKey)
  const singleEd = selectedBatch?.expiredDates.length === 1
  const changedCount =
    selectedBatch && selectedEd
      ? selectedBatch.expiredDates
          .filter((e) => e.TglExpired !== selectedEd)
          .reduce((sum, e) => sum + e.JmlTransaksi, 0)
      : 0

  const saveEd = async () => {
    setSaving(true)
    try {
      const response = await axios.post(`${ENDPOINT_URL}tools/expireddate/update`, {
        kodeItem: selectedBatch.KodeItem,
        batchNumber: selectedBatch.BatchNumber,
        tglExpired: selectedEd,
      })
      const { batchTransactions, proofOfReceipts, purchaseBills, inventoryTransactions } =
        response.data.updated
      const documents = proofOfReceipts + purchaseBills + inventoryTransactions
      toast.success(
        `ED batch ${selectedBatch.BatchNumber} (${selectedBatch.KodeItem}) berhasil diubah menjadi ${formatEd(selectedEd)}: ${batchTransactions} transaksi batch` +
          (documents > 0 ? ` dan ${documents} baris dokumen sumber` : ''),
      )
      setModalOpen(false)
      setReloadToken((t) => t + 1)
    } catch (err) {
      console.error('Error updating expired date:', err)
      toast.error(
        `Gagal mengubah ED batch ${selectedBatch.BatchNumber}: ${err.response?.data?.error || err.message}`,
      )
    } finally {
      setSaving(false)
    }
  }

  const totalPages = Math.max(1, Math.ceil(totalRows / perPage))

  return (
    <CRow>
      <ToastContainer />
      <CCol xs>
        <CCard className="mb-4">
          <CCardHeader>Ubah Expired Date</CCardHeader>
          <CCardBody>
            <CRow className="g-2 mb-3">
              <CCol xs={12} sm={1}>
                <CFormSelect
                  aria-label="Jumlah baris"
                  value={perPage}
                  onChange={(e) => {
                    setPerPage(parseInt(e.target.value, 10))
                    setPage(1)
                  }}
                >
                  <option value="20">20</option>
                  <option value="50">50</option>
                  <option value="100">100</option>
                  <option value="1000">All</option>
                </CFormSelect>
              </CCol>
              <CCol xs={12} sm={canEdit ? 7 : 9}>
                <CFormInput
                  type="text"
                  placeholder="Cari kode barang, nama barang, atau batch number..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </CCol>
              <CCol xs={12} sm={2} className="d-grid">
                <CButton color="warning" onClick={openDoubleModal} disabled={loadingDouble}>
                  <CIcon icon={cilClone} className="me-2" />
                  Cek Double ED
                </CButton>
              </CCol>
              {canEdit && (
                <CCol xs={12} sm={2} className="d-grid">
                  <CButton
                    color="danger"
                    onClick={openModal}
                    disabled={!searchReady || loading || totalRows === 0}
                  >
                    <CIcon icon={cilCalendar} className="me-2" />
                    Ganti ED
                  </CButton>
                </CCol>
              )}
            </CRow>

            {error && <CAlert color="danger">{error}</CAlert>}
            {!searchReady && (
              <CAlert color="info">
                Ketik minimal {MIN_SEARCH_LENGTH} karakter kode barang, nama barang, atau batch
                number.
              </CAlert>
            )}

            <CTable hover striped bordered responsive small>
              <CTableHead>
                <CTableRow>
                  <CTableHeaderCell>No</CTableHeaderCell>
                  <CTableHeaderCell>No Transaksi</CTableHeaderCell>
                  <CTableHeaderCell>Tgl Transaksi</CTableHeaderCell>
                  <CTableHeaderCell>Kode Item</CTableHeaderCell>
                  <CTableHeaderCell>Nama Barang</CTableHeaderCell>
                  <CTableHeaderCell>Batch Number</CTableHeaderCell>
                  <CTableHeaderCell>ED</CTableHeaderCell>
                </CTableRow>
              </CTableHead>
              <CTableBody>
                {loading && (
                  <CTableRow>
                    <CTableDataCell colSpan={7} className="text-center">
                      <CSpinner size="sm" className="me-2" />
                      Memuat data...
                    </CTableDataCell>
                  </CTableRow>
                )}
                {!loading && searchReady && data.length === 0 && !error && (
                  <CTableRow>
                    <CTableDataCell colSpan={7} className="text-center">
                      Tidak ada data
                    </CTableDataCell>
                  </CTableRow>
                )}
                {!loading &&
                  data.map((item, idx) => (
                    <CTableRow key={item.BatchNumberTransactionId}>
                      <CTableDataCell>{idx + 1 + (page - 1) * perPage}</CTableDataCell>
                      <CTableDataCell className="text-nowrap">{item.NoTransaksi}</CTableDataCell>
                      <CTableDataCell className="text-nowrap">
                        {formatEd(item.TglTransaksi)}
                      </CTableDataCell>
                      <CTableDataCell className="text-nowrap">{item.KodeItem}</CTableDataCell>
                      <CTableDataCell>{item.NamaBarang}</CTableDataCell>
                      <CTableDataCell className="text-nowrap">{item.BatchNumber}</CTableDataCell>
                      <CTableDataCell className="text-nowrap">
                        {formatEd(item.TglExpired)}
                      </CTableDataCell>
                    </CTableRow>
                  ))}
              </CTableBody>
            </CTable>

            <div className="d-flex justify-content-between mt-3">
              <Pagination page={page} totalPages={totalPages} setPage={setPage} />
              <div className="text-body-secondary small">Total {totalRows} transaksi</div>
            </div>
          </CCardBody>
        </CCard>
      </CCol>

      <CModal
        visible={doubleOpen}
        onClose={() => setDoubleOpen(false)}
        alignment="center"
        size="xl"
        scrollable
      >
        <CModalHeader>
          <CModalTitle>Cek Double ED</CModalTitle>
        </CModalHeader>
        <CModalBody>
          {loadingDouble && (
            <div className="text-center">
              <CSpinner size="sm" className="me-2" />
              Memuat data...
            </div>
          )}
          {!loadingDouble && doubleRows.length === 0 && (
            <CAlert color="success" className="mb-0">
              Tidak ada batch dengan ED lebih dari satu.
            </CAlert>
          )}
          {!loadingDouble && doubleRows.length > 0 && (
            <>
              <div className="mb-2">
                {doubleBatchCount} batch punya ED lebih dari satu. Klik baris untuk menampilkan
                transaksi batch tersebut.
              </div>
              <CTable hover bordered responsive small className="mb-0">
                <CTableHead>
                  <CTableRow>
                    <CTableHeaderCell>Kode Item</CTableHeaderCell>
                    <CTableHeaderCell>Nama Barang</CTableHeaderCell>
                    <CTableHeaderCell>Batch Number</CTableHeaderCell>
                    <CTableHeaderCell>Tgl Expired</CTableHeaderCell>
                  </CTableRow>
                </CTableHead>
                <CTableBody>
                  {doubleRows.map((row) => (
                    <CTableRow
                      key={`${batchKey(row)}|${row.TglExpired ?? ''}`}
                      role="button"
                      onClick={() => {
                        setSearch(row.BatchNumber)
                        setDoubleOpen(false)
                      }}
                    >
                      <CTableDataCell className="text-nowrap">{row.KodeItem}</CTableDataCell>
                      <CTableDataCell>{row.NamaBarang}</CTableDataCell>
                      <CTableDataCell className="text-nowrap">{row.BatchNumber}</CTableDataCell>
                      <CTableDataCell className="text-nowrap">
                        {formatEd(row.TglExpired)}
                      </CTableDataCell>
                    </CTableRow>
                  ))}
                </CTableBody>
              </CTable>
            </>
          )}
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" variant="outline" onClick={() => setDoubleOpen(false)}>
            Tutup
          </CButton>
        </CModalFooter>
      </CModal>

      <CModal
        visible={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        alignment="center"
        size="lg"
      >
        <CModalHeader>
          <CModalTitle>Ganti ED</CModalTitle>
        </CModalHeader>
        <CModalBody>
          {loadingBatches && (
            <div className="text-center">
              <CSpinner size="sm" className="me-2" />
              Memuat daftar batch...
            </div>
          )}
          {!loadingBatches && batches.length > 0 && (
            <>
              <CFormSelect
                label="Barang dan batch"
                value={selectedBatchKey}
                onChange={(e) => {
                  setSelectedBatchKey(e.target.value)
                  setSelectedEd('')
                }}
                disabled={saving}
                className="mb-1"
              >
                {batches.map((b) => (
                  <option key={batchKey(b)} value={batchKey(b)}>
                    {b.KodeItem} - {b.NamaBarang} - Batch {b.BatchNumber}
                    {b.expiredDates.length > 1 ? ` (${b.expiredDates.length} ED berbeda)` : ''}
                  </option>
                ))}
              </CFormSelect>
              {batchesTruncated && (
                <div className="text-body-secondary small mb-2">
                  Hanya sebagian batch yang ditampilkan. Perjelas pencarian untuk menemukan batch
                  lain.
                </div>
              )}

              {selectedBatch && (
                <div className="mt-3">
                  <div className="mb-2">
                    Pilih ED yang benar untuk batch <strong>{selectedBatch.BatchNumber}</strong>.
                    Semua {batchTotal(selectedBatch)} transaksi batch ini akan memakai ED yang
                    dipilih.
                  </div>
                  {selectedBatch.expiredDates.map((e) => (
                    <CFormCheck
                      key={e.TglExpired ?? 'kosong'}
                      type="radio"
                      name="tglExpired"
                      id={`ed-${e.TglExpired ?? 'kosong'}`}
                      value={e.TglExpired ?? ''}
                      label={`${formatEd(e.TglExpired)} (dipakai ${e.JmlTransaksi} transaksi)`}
                      checked={selectedEd === e.TglExpired}
                      onChange={() => setSelectedEd(e.TglExpired)}
                      disabled={saving || !e.TglExpired}
                    />
                  ))}
                  {singleEd && (
                    <CAlert color="info" className="mt-3 mb-0">
                      Semua transaksi batch ini sudah memakai ED yang sama.
                    </CAlert>
                  )}
                  {selectedEd && changedCount > 0 && (
                    <CAlert color="warning" className="mt-3 mb-0">
                      {changedCount} transaksi akan diubah menjadi ED{' '}
                      <strong>{formatEd(selectedEd)}</strong>. ED di dokumen sumber (penerimaan
                      barang, purchase bill, transaksi persediaan) untuk batch ini juga ikut diubah.
                    </CAlert>
                  )}
                </div>
              )}
            </>
          )}
        </CModalBody>
        <CModalFooter>
          <CButton
            color="secondary"
            variant="outline"
            onClick={() => setModalOpen(false)}
            disabled={saving}
          >
            Batal
          </CButton>
          <CButton
            color="danger"
            onClick={saveEd}
            disabled={!selectedEd || singleEd || changedCount === 0 || saving}
          >
            {saving ? 'Menyimpan...' : 'Simpan'}
          </CButton>
        </CModalFooter>
      </CModal>
    </CRow>
  )
}

export default ExpiredDate
