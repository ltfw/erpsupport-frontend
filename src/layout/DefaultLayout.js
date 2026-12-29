import React from 'react'

import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { AppContent, AppSidebar, AppFooter, AppHeader } from '../components/index'

// The sidebar remembers open/collapsed in the cookie shadcn's SidebarProvider writes
const sidebarOpenByDefault = () => !document.cookie.split('; ').includes('sidebar_state=false')

const DefaultLayout = () => {
  return (
    <SidebarProvider defaultOpen={sidebarOpenByDefault()}>
      <AppSidebar />
      <SidebarInset className="min-w-0 bg-canvas">
        <AppHeader />
        <div className="flex-1">
          <AppContent />
        </div>
        <AppFooter />
      </SidebarInset>
    </SidebarProvider>
  )
}

export default DefaultLayout
