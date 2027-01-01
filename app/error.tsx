'use client'

import { useEffect } from 'react'
import Link from 'next/link'

export default function PageError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])
  return (
    <main className="max-w-2xl mx-auto px-6 py-24 text-slate-300">
      <h1 className="text-3xl font-bold text-white mb-3">This page stopped working</h1>
      <p className="mb-6">Something went wrong while showing the page.</p>
      <div className="flex items-center gap-4">
        <button onClick={() => retry()} className="bg-amber-500 hover:bg-amber-400 text-black font-bold px-5 py-2.5 rounded-lg">
          Try again
        </button>
        <Link href="/" className="underline text-white">Home page</Link>
      </div>
    </main>
  )
}
