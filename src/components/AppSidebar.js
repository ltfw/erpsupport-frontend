import React from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Check, ChevronRight } from 'lucide-react'

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

// sidebar nav config
import useNav from '../_nav'

// Orange bar on the left edge of the active item, the SDL accent
const activeMarker =
  'relative data-[active=true]:before:absolute data-[active=true]:before:inset-y-1.5 data-[active=true]:before:left-0 data-[active=true]:before:w-[3px] data-[active=true]:before:rounded-full data-[active=true]:before:bg-sidebar-primary'

const isActivePath = (pathname, to) => pathname === to || pathname.startsWith(`${to}/`)

const NavLinkItem = ({ item, pathname, onNavigate }) => {
  const Icon = item.icon
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        isActive={isActivePath(pathname, item.to)}
        tooltip={item.name}
        className={activeMarker}
      >
        <NavLink to={item.to} onClick={onNavigate}>
          {Icon && <Icon aria-hidden="true" />}
          <span>{item.name}</span>
        </NavLink>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

const NavGroupItem = ({ item, pathname, collapsed, onNavigate }) => {
  const Icon = item.icon
  const hasActive = item.items.some((sub) => isActivePath(pathname, sub.to))

  // Icon-only sidebar: sub-items open in a menu beside the icon
  if (collapsed) {
    return (
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton isActive={hasActive} tooltip={item.name} className={activeMarker}>
              {Icon && <Icon aria-hidden="true" />}
              <span>{item.name}</span>
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="right" align="start" className="min-w-56">
            <DropdownMenuLabel>{item.name}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              {item.items.map((sub) => (
                <DropdownMenuItem key={sub.to} asChild>
                  <Link
                    to={sub.to}
                    aria-current={isActivePath(pathname, sub.to) ? 'page' : undefined}
                  >
                    {sub.name}
                    {isActivePath(pathname, sub.to) && (
                      <Check aria-hidden="true" className="ml-auto" />
                    )}
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    )
  }

  return (
    <Collapsible asChild defaultOpen={hasActive} className="group/collapsible">
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton tooltip={item.name}>
            {Icon && <Icon aria-hidden="true" />}
            <span>{item.name}</span>
            <ChevronRight
              aria-hidden="true"
              className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90 motion-reduce:transition-none"
            />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarMenuSub className="border-sidebar-border">
            {item.items.map((sub) => (
              <SidebarMenuSubItem key={sub.to}>
                <SidebarMenuSubButton
                  asChild
                  isActive={isActivePath(pathname, sub.to)}
                  className={cn(
                    activeMarker,
                    'text-sidebar-foreground data-[active=true]:text-sidebar-accent-foreground',
                  )}
                >
                  <NavLink to={sub.to} onClick={onNavigate}>
                    <span>{sub.name}</span>
                  </NavLink>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  )
}

const AppSidebar = () => {
  const navItems = useNav()
  const { pathname } = useLocation()
  const { state, isMobile, setOpenMobile } = useSidebar()
  const collapsed = state === 'collapsed' && !isMobile
  // On phones the sidebar is a sheet: close it once a page is picked
  const onNavigate = isMobile ? () => setOpenMobile(false) : undefined

  const links = navItems.filter((item) => !item.items)
  const groups = navItems.filter((item) => item.items)

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild className="hover:bg-sidebar-accent">
              <Link to="/dashboard" onClick={onNavigate}>
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-white p-1">
                  <img src="/img/logo-sdl.png" alt="" className="h-auto w-full" />
                </span>
                <span className="grid flex-1 text-left leading-tight">
                  <span className="truncate text-sm font-semibold text-sidebar-accent-foreground">
                    ERP Support
                  </span>
                  <span className="truncate text-xs text-sidebar-muted">
                    PT Satoria Distribusi Lestari
                  </span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        {links.length > 0 && (
          <SidebarGroup>
            <SidebarMenu>
              {links.map((item) => (
                <NavLinkItem
                  key={item.to}
                  item={item}
                  pathname={pathname}
                  onNavigate={onNavigate}
                />
              ))}
            </SidebarMenu>
          </SidebarGroup>
        )}
        {groups.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel className="text-sidebar-muted uppercase tracking-wider">
              Menu
            </SidebarGroupLabel>
            <SidebarMenu>
              {groups.map((item) => (
                <NavGroupItem
                  key={item.name}
                  item={item}
                  pathname={pathname}
                  collapsed={collapsed}
                  onNavigate={onNavigate}
                />
              ))}
            </SidebarMenu>
          </SidebarGroup>
        )}
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  )
}

export default React.memo(AppSidebar)
