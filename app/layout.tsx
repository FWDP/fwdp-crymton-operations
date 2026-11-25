import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'CRYMTON | Operations Workspace',
  description: 'Projects, procurement, finance and inventory in one workspace.',
}

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>
}
