'use client'
import { createContext, useState, type ReactNode } from 'react'
import { CheckCircle2, X } from 'lucide-react'
export const Notify = createContext<(message: string) => void>(() => {})
export function Feedback({ children }: { children: ReactNode }) {
  const [notice, set] = useState({ text: '', key: 0 })
  return (
    <Notify.Provider
      value={(text) => set((prev) => ({ text, key: prev.key + 1 }))}
    >
      {children}
      <div role="status" aria-live="polite" aria-atomic="true">
        {notice.text && (
          <div key={notice.key} className="toast good">
            <CheckCircle2 size={18} />
            {notice.text}
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => set({ ...notice, text: '' })}
            >
              <X size={16} />
            </button>
          </div>
        )}
      </div>
    </Notify.Provider>
  )
}
export function Badge({ text }: { text: string }) {
  const tone = /Rejected|Voided|Overdue/.test(text)
    ? 'bad'
    : /Submitted|Review|Reconciliation|Returned|Partially|Ordered|Issued/.test(
          text,
        )
      ? 'warn'
      : /^(Approved|Delivered|Closed|Active|Paid|Posted|Completed|Funds Released|Converted)$/.test(
            text,
          )
        ? 'good'
        : 'quiet'
  return <span className={'badge ' + tone}>{text}</span>
}
