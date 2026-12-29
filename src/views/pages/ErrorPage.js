import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

import { Button } from '@/components/ui/button'

// Full-screen error page (outside the app layout): status code, short message, way back
const ErrorPage = ({ code, title, message }) => (
  <main
    data-slot="page"
    className="flex min-h-svh items-center justify-center bg-canvas px-6 py-12 text-foreground"
  >
    <div className="flex max-w-md flex-col items-center gap-6 text-center">
      <img src="/img/logo-sdl.png" alt="SDL" className="h-10 w-auto" />
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold tracking-wider text-primary">{code}</p>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-muted-foreground">{message}</p>
      </div>
      <Button asChild>
        <Link to="/dashboard">
          <ArrowLeft aria-hidden="true" />
          Kembali ke Dashboard
        </Link>
      </Button>
    </div>
  </main>
)

export default ErrorPage
