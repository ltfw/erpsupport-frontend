import React from 'react'
import axios from 'axios'

import MultiSelectDialog from '../../components/MultiSelectDialog'

const ENDPOINT_URL = import.meta.env.VITE_BACKEND_URL

const COLUMNS = [
  { key: 'KodeItem', label: 'Kode' },
  { key: 'NamaBarang', label: 'Nama Barang' },
  { key: 'Keterangan', label: 'Keterangan' },
]

const BarangSelector = ({ onSelect, fullWidth = false }) => {
  const fetchPage = async ({ page, perPage, search }) => {
    const response = await axios.get(
      `${ENDPOINT_URL}stocks?page=${page}&per_page=${perPage}&search=${encodeURIComponent(search)}`,
    )
    return { items: response.data.data, totalPages: response.data.pagination.totalPages }
  }

  return (
    <MultiSelectDialog
      noun="Barang"
      columns={COLUMNS}
      rowKey="KodeItem"
      fetchPage={fetchPage}
      onSelect={onSelect}
      fullWidth={fullWidth}
    />
  )
}

export default BarangSelector
