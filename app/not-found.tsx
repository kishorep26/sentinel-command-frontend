import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Page not found',
  description: 'This address does not exist on the Sentinel Command site.',
}

export default function NotFound() {
  return (
    <main className="max-w-2xl mx-auto px-6 py-24 text-slate-300">
      <h1 className="text-3xl font-bold text-white mb-3">Page not found</h1>
      <p>
        There is nothing at this address. Go to the{' '}
        <Link href="/" className="underline text-white">home page</Link> or the{' '}
        <Link href="/dashboard" className="underline text-white">dashboard</Link>.
      </p>
    </main>
  )
}
