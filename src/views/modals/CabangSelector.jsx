import React from 'react'
import axios from 'axios'

import MultiSelectDialog from '../../components/MultiSelectDialog'
import { useAuth } from '../../contexts/AuthContext'

const ENDPOINT_URL = import.meta.env.VITE_BACKEND_URL

const COLUMNS = [
  { key: 'KodeDept', label: 'Kode Cabang' },
  { key: 'NamaDept', label: 'Nama Cabang' },
]

const CabangSelector = ({ onSelect, selectedItems = [], fullWidth = false }) => {
  const { user } = useAuth()

  const fetchPage = async ({ page, perPage, search }) => {
    // If user has no access to all branches, filter by user's branch
    const userBranch = user?.KodeDept || ''
    const accessFilter = userBranch ? `&cabang=${userBranch}` : ''
    const response = await axios.get(
      `${ENDPOINT_URL}departments?page=${page}&per_page=${perPage}&search=${encodeURIComponent(search)}${accessFilter}`,
    )
    return { items: response.data.data, totalPages: response.data.pagination.totalPages }
  }

  return (
    <MultiSelectDialog
      noun="Cabang"
      columns={COLUMNS}
      rowKey="KodeDept"
      fetchPage={fetchPage}
      onSelect={onSelect}
      initialSelected={selectedItems}
      fullWidth={fullWidth}
    />
  )
}

export default CabangSelector
