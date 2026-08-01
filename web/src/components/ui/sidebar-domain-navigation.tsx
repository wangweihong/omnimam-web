import type { LucideIcon } from "lucide-react"
import { ArrowRight } from "lucide-react"
import { NavLink, useLocation } from "react-router-dom"

import {
  NavigationItem,
  NavigationItemDescription,
  NavigationItemIcon,
  NavigationItemLabel,
  NavigationItemTail,
  NavigationItemTitle,
} from "./navigation-item"

interface SidebarDomainSubmodule {
  path: string
  label: string
  description: string
  icon: LucideIcon
}

interface SidebarDomain {
  id: string
  basePath: string
  path: string
  label: string
  description: string
  icon: LucideIcon
  submodules: SidebarDomainSubmodule[]
}

interface SidebarDomainNavigationProps {
  domains: SidebarDomain[]
  activeDomain?: SidebarDomain
  collapsed: boolean
  homeSectionLabel: string
  domainSectionLabel: string
  crossDomainSectionLabel: string
  navigationLabel: string
  onNavigate: () => void
}

function SidebarDomainNavigation({
  domains,
  activeDomain,
  collapsed,
  homeSectionLabel,
  domainSectionLabel,
  crossDomainSectionLabel,
  navigationLabel,
  onNavigate,
}: SidebarDomainNavigationProps) {
  const location = useLocation()

  return (
    <nav className="nav-list" aria-label={navigationLabel}>
      <div className="nav-section-label">
        {activeDomain ? domainSectionLabel : homeSectionLabel}
      </div>
      {activeDomain
        ? activeDomain.submodules.map((submodule) => (
            <DomainLink
              key={submodule.path}
              {...submodule}
              active={isSubmoduleActive(location.pathname, activeDomain, submodule)}
              collapsed={collapsed}
              onNavigate={onNavigate}
            />
          ))
        : domains.map((domain) => (
            <DomainLink
              key={domain.id}
              {...domain}
              active={false}
              collapsed={collapsed}
              onNavigate={onNavigate}
            />
          ))}
      {activeDomain ? (
        <>
          <div className="nav-section-label nav-section-label-secondary">{crossDomainSectionLabel}</div>
          {domains.filter((domain) => domain.id !== activeDomain.id).map((domain) => (
            <DomainLink
              key={domain.id}
              {...domain}
              active={false}
              collapsed={collapsed}
              onNavigate={onNavigate}
              trailing
            />
          ))}
        </>
      ) : null}
    </nav>
  )
}

function DomainLink({
  path,
  label,
  description,
  icon: Icon,
  active,
  collapsed,
  trailing = false,
  onNavigate,
}: {
  path: string
  label: string
  description: string
  icon: LucideIcon
  active: boolean
  collapsed: boolean
  trailing?: boolean
  onNavigate: () => void
}) {
  return (
    <NavigationItem asChild active={active} collapsed={collapsed}>
      <NavLink end to={path} title={label} onClick={onNavigate}>
        <NavigationItemIcon><Icon /></NavigationItemIcon>
        <NavigationItemLabel>
          <NavigationItemTitle>{label}</NavigationItemTitle>
          <NavigationItemDescription>{description}</NavigationItemDescription>
        </NavigationItemLabel>
        {trailing ? <NavigationItemTail><ArrowRight /></NavigationItemTail> : null}
      </NavLink>
    </NavigationItem>
  )
}

function isSubmoduleActive(pathname: string, domain: SidebarDomain, submodule: SidebarDomainSubmodule) {
  const activePath = domain.submodules
    .filter((candidate) => pathname === candidate.path || pathname.startsWith(`${candidate.path}/`))
    .sort((left, right) => right.path.length - left.path.length)[0]?.path
  return activePath === submodule.path
}

export { SidebarDomainNavigation }
export type { SidebarDomain, SidebarDomainNavigationProps, SidebarDomainSubmodule }
