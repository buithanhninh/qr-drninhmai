import type { MetadataRoute } from 'next'
import { SITE_URL } from './_components/site'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/api/',
        '/q/',
        '/a/',
        '/mo-app',
        '/scan',
        '/ticket/',
        '/checkin/',
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
