import Link from 'next/link'
export default function Unavailable() {
  return (
    <main className="live login">
      <section>
        <h1>Page unavailable</h1>
        <p>This page does not exist or you do not have access.</p>
        <Link href="/">Return to workspace</Link>
      </section>
    </main>
  )
}
