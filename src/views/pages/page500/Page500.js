import React from 'react'

import ErrorPage from '../ErrorPage'

const Page500 = () => (
  <ErrorPage
    code="500"
    title="Terjadi gangguan"
    message="Halaman ini sedang tidak dapat dimuat. Coba lagi beberapa saat lagi."
  />
)

export default Page500
