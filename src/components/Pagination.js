import React from 'react'
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'

import {
  Pagination as PaginationRoot,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
} from '@/components/ui/pagination'
import { cn } from '@/lib/utils'

const MAX_VISIBLE = 5 // how many page numbers to show (excluding first & last)

// Middle page numbers around the current page; first and last are always shown
const getPageNumbers = (page, totalPages) => {
  const half = Math.floor(MAX_VISIBLE / 2)
  let startPage = Math.max(2, page - half)
  let endPage = Math.min(totalPages - 1, page + half)

  // adjust if close to start or end
  if (page <= half) {
    startPage = 2
    endPage = Math.min(totalPages - 1, MAX_VISIBLE)
  }
  if (page > totalPages - half) {
    startPage = Math.max(2, totalPages - MAX_VISIBLE + 1)
    endPage = totalPages - 1
  }

  const pages = []
  for (let i = startPage; i <= endPage; i++) pages.push(i)
  return pages
}

// Page links are client-side only: href keeps them focusable links, the click is handled here.
const PageLink = ({ target, disabled, onGo, children, ...props }) => (
  <PaginationLink
    href="#"
    size="icon-sm"
    aria-disabled={disabled || undefined}
    tabIndex={disabled ? -1 : undefined}
    className={cn(disabled && 'pointer-events-none opacity-50')}
    onClick={(e) => {
      e.preventDefault()
      if (!disabled) onGo(target)
    }}
    {...props}
  >
    {children}
  </PaginationLink>
)

const Pagination = ({ page, totalPages, setPage, className }) => {
  const pageNumbers = getPageNumbers(page, totalPages)
  const first = page <= 1
  const last = page >= totalPages

  const number = (n) => (
    <PaginationItem key={n}>
      <PageLink
        target={n}
        onGo={setPage}
        isActive={page === n}
        aria-label={`Halaman ${n}`}
        className="tabular-nums"
      >
        {n}
      </PageLink>
    </PaginationItem>
  )

  return (
    <PaginationRoot aria-label="Halaman" className={cn('mx-0 w-auto justify-start', className)}>
      <PaginationContent className="flex-wrap">
        <PaginationItem>
          <PageLink target={1} disabled={first} onGo={setPage} aria-label="Halaman pertama">
            <ChevronsLeft aria-hidden="true" />
          </PageLink>
        </PaginationItem>
        <PaginationItem>
          <PageLink
            target={page - 1}
            disabled={first}
            onGo={setPage}
            aria-label="Halaman sebelumnya"
          >
            <ChevronLeft aria-hidden="true" />
          </PageLink>
        </PaginationItem>

        {number(1)}
        {pageNumbers[0] > 2 && (
          <PaginationItem>
            <PaginationEllipsis />
          </PaginationItem>
        )}
        {pageNumbers.map(number)}
        {pageNumbers[pageNumbers.length - 1] < totalPages - 1 && (
          <PaginationItem>
            <PaginationEllipsis />
          </PaginationItem>
        )}
        {totalPages > 1 && number(totalPages)}

        <PaginationItem>
          <PageLink
            target={page + 1}
            disabled={last}
            onGo={setPage}
            aria-label="Halaman berikutnya"
          >
            <ChevronRight aria-hidden="true" />
          </PageLink>
        </PaginationItem>
        <PaginationItem>
          <PageLink
            target={totalPages}
            disabled={last}
            onGo={setPage}
            aria-label="Halaman terakhir"
          >
            <ChevronsRight aria-hidden="true" />
          </PageLink>
        </PaginationItem>
      </PaginationContent>
    </PaginationRoot>
  )
}

export default Pagination
