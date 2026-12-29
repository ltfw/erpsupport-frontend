import React, { Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'

import { Spinner } from '@/components/ui/spinner'

// routes config
import routes from '../routes'

const PageLoading = () => (
  <div data-slot="page-loading" className="flex min-h-[40vh] items-center justify-center">
    <Spinner aria-label="Memuat halaman" />
  </div>
)

const AppContent = () => {
  return (
    <div className="px-4 py-6 md:px-6">
      <Suspense fallback={<PageLoading />}>
        <Routes>
          {routes.map((route, idx) => {
            return (
              route.element && (
                <Route
                  key={idx}
                  path={route.path}
                  exact={route.exact}
                  name={route.name}
                  element={route.element}
                />
              )
            )
          })}
          <Route path="/" element={<Navigate to="dashboard" replace />} />
        </Routes>
      </Suspense>
    </div>
  )
}

export default React.memo(AppContent)
