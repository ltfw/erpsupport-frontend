import React from 'react'
import { Link, useLocation } from 'react-router-dom'

import routes from '../routes'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'

const getRouteName = (pathname) => routes.find((route) => route.path === pathname)?.name || false

const getBreadcrumbs = (location) => {
  const breadcrumbs = []
  location.split('/').reduce((prev, curr, index, array) => {
    const currentPathname = `${prev}/${curr}`
    const routeName = getRouteName(currentPathname)
    routeName &&
      breadcrumbs.push({
        pathname: currentPathname,
        name: routeName,
        active: index + 1 === array.length,
      })
    return currentPathname
  })
  return breadcrumbs
}

const AppBreadcrumb = () => {
  const breadcrumbs = getBreadcrumbs(useLocation().pathname)

  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList className="flex-nowrap">
        <BreadcrumbItem className="hidden sm:inline-flex">
          <BreadcrumbLink asChild>
            <Link to="/">Home</Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        {breadcrumbs.map((breadcrumb) => (
          <React.Fragment key={breadcrumb.pathname}>
            <BreadcrumbSeparator className="hidden sm:block" />
            <BreadcrumbItem className={breadcrumb.active ? 'min-w-0' : 'hidden sm:inline-flex'}>
              {breadcrumb.active ? (
                <BreadcrumbPage className="truncate font-medium">{breadcrumb.name}</BreadcrumbPage>
              ) : (
                <BreadcrumbLink asChild>
                  <Link to={breadcrumb.pathname}>{breadcrumb.name}</Link>
                </BreadcrumbLink>
              )}
            </BreadcrumbItem>
          </React.Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  )
}

export default React.memo(AppBreadcrumb)
