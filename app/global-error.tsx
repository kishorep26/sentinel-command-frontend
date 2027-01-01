'use client'

/** Shown when the layout itself fails, so it cannot rely on the site's styles. */
export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ colorScheme: 'dark', fontFamily: 'system-ui, sans-serif', margin: '64px 16px' }}>
        <title>Sentinel Command stopped working</title>
        <h1>Sentinel Command stopped working</h1>
        <p>Something went wrong while loading the site.</p>
        <button type="button" onClick={() => retry()}>Try again</button>
      </body>
    </html>
  )
}
