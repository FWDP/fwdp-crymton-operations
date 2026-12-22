import '@fontsource/open-sans/latin-400.css'
import '@fontsource/red-hat-display/latin-700.css'
import './live.css'
import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'CRYMTON | Operations Workspace',
  description: 'CRYMTON Comtech Sales and Services operations.',
}

export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
