import type { Metadata } from 'next'

export const SITE_URL = 'https://sentinel-command.vercel.app'
export const SOURCE_URL = 'https://github.com/kishorep26/sentinel-command-frontend'
export const BACKEND_SOURCE_URL = 'https://github.com/kishorep26/sentinel-command-backend'
export const PORTFOLIO_URL = 'https://kishore-prashanth.vercel.app'

/** The title, description, address and sharing tags of one page. */
export function pageMetadata(title: string, description: string, path: string): Metadata {
  return {
    title: path === '/' ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      siteName: 'Sentinel Command',
      title: path === '/' ? title : `${title}, Sentinel Command`,
      description,
      url: path,
      images: [{ url: '/opengraph-image.png', width: 1200, height: 630, alt: 'Sentinel Command. An emergency-dispatch simulation.' }],
    },
  }
}
