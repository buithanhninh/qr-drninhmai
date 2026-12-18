'use client'

import { Suspense } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'

type NavLink = { href: string; label: string; isActive: (pathname: string, type: string | null) => boolean }

const LINKS: NavLink[] = [
  { href: '/', label: 'Trang chủ', isActive: (path, type) => path === '/' && type?.toUpperCase() !== 'VCARD' },
  { href: '/?type=VCARD', label: 'Danh thiếp', isActive: (path, type) => path === '/' && type?.toUpperCase() === 'VCARD' },
  { href: '/dashboard', label: 'Dự án', isActive: path => path === '/dashboard' || path.startsWith('/dashboard/') },
  { href: '/events', label: 'Sự kiện', isActive: path => path === '/events' || path.startsWith('/events/') },
  { href: '/gioi-thieu', label: 'Tác giả', isActive: path => path === '/gioi-thieu' },
]

function Links({ pathname, type }: { pathname: string | null; type: string | null }) {
  return (
    <>
      {LINKS.map(link => {
        const active = pathname !== null && link.isActive(pathname, type)
        return (
          <a
            key={link.href}
            href={link.href}
            aria-current={active ? 'page' : undefined}
            className="site-nav-link whitespace-nowrap text-[13px] font-semibold"
          >
            {link.label}
          </a>
        )
      })}
    </>
  )
}

function ActiveLinks() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  return <Links pathname={pathname} type={searchParams.get('type')} />
}

/** Desktop header links; marks the current page with aria-current and an underline. */
export function NavLinks() {
  return (
    <Suspense fallback={<Links pathname={null} type={null} />}>
      <ActiveLinks />
    </Suspense>
  )
}
