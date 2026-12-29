import React from 'react'

const AppFooter = () => {
  return (
    <footer
      data-slot="app-footer"
      className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t bg-background px-4 py-3 text-xs text-muted-foreground md:px-6"
    >
      <span>© {new Date().getFullYear()} PT Satoria Distribusi Lestari</span>
      <span className="sm:ml-auto">Dibuat oleh IT Satoria Group</span>
    </footer>
  )
}

export default React.memo(AppFooter)
