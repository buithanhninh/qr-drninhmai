import type { MetadataRoute } from 'next'
import { articles } from '../data/articles'
import { SITE_URL } from './_components/site'

/** Article dates are written as "14 Tháng 4, 2026". */
function articleDate(value: string): Date | undefined {
  const match = /^(\d{1,2})\s+Tháng\s+(\d{1,2}),\s*(\d{4})$/.exec(value.trim())
  if (!match) return undefined
  const [, day, month, year] = match
  return new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)))
}

const STATIC_PAGES: { path: string; changeFrequency: 'weekly' | 'monthly' | 'yearly'; priority: number }[] = [
  { path: '/', changeFrequency: 'weekly', priority: 1 },
  { path: '/instructions', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/faq', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/articles', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/cases', changeFrequency: 'monthly', priority: 0.6 },
  { path: '/gioi-thieu', changeFrequency: 'yearly', priority: 0.5 },
  { path: '/ung-ho', changeFrequency: 'yearly', priority: 0.4 },
  { path: '/contact', changeFrequency: 'yearly', priority: 0.4 },
  { path: '/login', changeFrequency: 'yearly', priority: 0.3 },
  { path: '/register', changeFrequency: 'yearly', priority: 0.3 },
  { path: '/privacy', changeFrequency: 'yearly', priority: 0.2 },
  { path: '/terms', changeFrequency: 'yearly', priority: 0.2 },
]

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: MetadataRoute.Sitemap = STATIC_PAGES.map(page => ({
    url: `${SITE_URL}${page.path === '/' ? '' : page.path}`,
    changeFrequency: page.changeFrequency,
    priority: page.priority,
  }))

  const posts: MetadataRoute.Sitemap = articles.map(article => ({
    url: `${SITE_URL}/articles/${article.slug}`,
    lastModified: articleDate(article.date),
    changeFrequency: 'yearly',
    priority: 0.6,
  }))

  return [...pages, ...posts]
}
