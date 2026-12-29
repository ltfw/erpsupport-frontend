import React from 'react'
import axios from 'axios'

import MultiSelectDialog from '../../components/MultiSelectDialog'

const ENDPOINT_URL = import.meta.env.VITE_BACKEND_URL

const COLUMNS = [
  { key: 'KodeLgn', label: 'Kode Supplier' },
  { key: 'NamaLgn', label: 'Nama Supplier' },
]

// mode="all": every supplier, not only active ones
const SupplierSelector = ({ onSelect, mode = '', className = '' }) => {
  const fetchPage = async ({ page, perPage, search }) => {
    const path = mode === 'all' ? 'suppliers/all' : 'suppliers'
    const response = await axios.get(
      `${ENDPOINT_URL}${path}?page=${page}&per_page=${perPage}&search=${encodeURIComponent(search)}`,
    )
    return { items: response.data.data, totalPages: response.data.pagination.totalPages }
  }

  // Pages pass the CoreUI class "w-100" for a full-width button
  const fullWidth = /\bw-100\b/.test(className)
  const rest = className.replace(/\bw-100\b/, '').trim()

  return (
    <MultiSelectDialog
      noun="Supplier"
      columns={COLUMNS}
      rowKey="KodeLgn"
      fetchPage={fetchPage}
      onSelect={onSelect}
      fullWidth={fullWidth}
      className={rest || undefined}
    />
  )
}

export default SupplierSelector
