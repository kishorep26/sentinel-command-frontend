import { Analytics } from '@vercel/analytics/next'
import './globals.css'
import type { Metadata, Viewport } from 'next'
import { Outfit } from 'next/font/google'
import { ClerkProvider } from '@clerk/nextjs'
import { Toaster } from 'sonner'

export const metadata: Metadata = {
  title: 'Sentinel Command',
  description: 'Multi-Agent AI Emergency Response System',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    title: 'Sentinel',
    statusBarStyle: 'black-translucent',
  },
}

export const viewport: Viewport = {
  themeColor: '#02040a',
}

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
})

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body className={`${outfit.className} antialiased text-gray-100`}>
        <ClerkProvider>
          {children}
          <Toaster
            theme="dark"
            position="bottom-left"
            toastOptions={{
              style: {
                background: 'rgba(15, 23, 42, 0.95)',
                border: '1px solid rgba(255,255,255,0.08)',
                color: '#e2e8f0',
                fontFamily: 'ui-monospace, monospace',
                fontSize: '13px',
              },
            }}
          />
        </ClerkProvider>
        <Analytics />
      </body>
    </html>
  )
}
