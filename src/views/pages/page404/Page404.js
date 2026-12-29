import React from 'react'

import ErrorPage from '../ErrorPage'

const Page404 = () => (
  <ErrorPage
    code="404"
    title="Halaman tidak ditemukan"
    message="Alamat yang Anda buka tidak ada atau sudah dipindahkan."
  />
)

export default Page404
