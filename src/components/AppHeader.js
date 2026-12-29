import React from 'react'
import { Monitor, Moon, Sun } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Separator } from '@/components/ui/separator'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { useColorMode } from '@/hooks/use-color-mode'

import { AppBreadcrumb } from './index'
import { AppHeaderDropdown } from './header/index'
import { useAuth } from '../contexts/AuthContext'

const THEMES = [
  { value: 'light', label: 'Terang', icon: Sun },
  { value: 'dark', label: 'Gelap', icon: Moon },
  { value: 'auto', label: 'Ikuti sistem', icon: Monitor },
]

const ThemeMenu = () => {
  const { colorMode, setColorMode } = useColorMode()
  const current = THEMES.find((theme) => theme.value === colorMode) || THEMES[0]
  const CurrentIcon = current.icon

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Tema tampilan: ${current.label}`}>
          <CurrentIcon aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuRadioGroup value={colorMode} onValueChange={setColorMode}>
          {THEMES.map(({ value, label, icon: Icon }) => (
            <DropdownMenuRadioItem key={value} value={value}>
              <Icon aria-hidden="true" />
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

const AppHeader = () => {
  const { user } = useAuth()

  return (
    <header
      data-slot="app-header"
      className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/80 md:px-6"
    >
      <SidebarTrigger className="-ml-1" aria-label="Buka atau tutup menu" />
      <Separator
        orientation="vertical"
        className="mr-1 data-vertical:h-4 data-vertical:self-auto"
      />
      <AppBreadcrumb />
      <div className="ml-auto flex items-center gap-1">
        {user && (
          <span className="mr-2 hidden max-w-56 truncate text-sm font-medium text-muted-foreground md:inline">
            {user.FullName || user.UserName}
          </span>
        )}
        <ThemeMenu />
        <AppHeaderDropdown />
      </div>
    </header>
  )
}

export default AppHeader
