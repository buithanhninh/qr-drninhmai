import type { Metadata } from 'next'

/** Public origin of the site, used for canonical URLs, Open Graph, sitemap and robots. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://qr.drninhmai.io.vn').replace(/\/+$/, '');

export const SITE_NAME = 'QR.DrNinhMai';

export const SITE_DESCRIPTION =
  'Tạo mã QR tĩnh và động, danh thiếp điện tử và vé check-in sự kiện. Miễn phí, không giới hạn, không quảng cáo.';

export const OG_IMAGE = {
  url: '/og-image.png',
  width: 1200,
  height: 630,
  alt: 'QR.DrNinhMai – tạo mã QR, danh thiếp điện tử và check-in sự kiện',
} as const;

type PageMetadataInput = {
  /** Page title without the site name; the root layout template appends " | QR.DrNinhMai". */
  title: string
  description: string
  /** Private or per-user pages: keep them out of search results. */
  noindex?: boolean
}

/** Title, description, Open Graph and Twitter card for one route, consistent with the root layout. */
export function pageMetadata({ title, description, noindex = false }: PageMetadataInput): Metadata {
  const fullTitle = `${title} | ${SITE_NAME}`
  return {
    title,
    description,
    openGraph: {
      type: 'website',
      locale: 'vi_VN',
      siteName: SITE_NAME,
      url: './',
      title: fullTitle,
      description,
      images: [OG_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [{ url: OG_IMAGE.url, alt: OG_IMAGE.alt }],
    },
    ...(noindex ? { robots: { index: false, follow: false } } : {}),
  }
}
