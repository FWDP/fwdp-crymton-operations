'use client'
export default function ErrorView({ reset }: { reset: () => void }) {
  return (
    <main className="live login">
      <section>
        <h1>Workspace unavailable</h1>
        <p>
          Check your connection or contact the administrator. Verify recent
          entries before resubmitting.
        </p>
        <button onClick={reset}>Try again</button>
      </section>
    </main>
  )
}
