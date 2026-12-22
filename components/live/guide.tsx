'use client'
import { useState } from 'react'
import { labels } from '@/lib/live/model'
const instructions: Record<string, string> = {
  dashboard:
    'Choose a module from the navigation. On small screens swipe the navigation horizontally. Summary counts follow your filters.',
  clients:
    'Enter a unique reference and the registered company name. To rename a customer, open its reference and choose Edit. Existing projects keep the same customer ID.',
  projects:
    'Choose the customer, category and service. Record the target date and physical progress. Only enter a completion date at 100%. Billing is tracked separately.',
  'customer-orders':
    'Record one reference per customer order. Select its project to inherit the customer. This amount does not count as a collection.',
  'purchase-requests':
    'Use Add line for goods or services in the same batch. Save the draft, open its reference and submit. Start a separate request for another batch.',
  'purchase-orders':
    'Open an approved purchase request and choose Convert to supplier PO. Check the supplier, quantities and prices before saving. Deliver updates order status only.',
  assignments:
    'Choose a project and subcontractor and record the contract ceiling. Allocate the personnel breakdown separately.',
  'personnel-allocations':
    'Select the project and its assignment. Enter the worker and allocation. The total cannot exceed the assignment.',
  budgets:
    'Save a draft, attach supporting documents, then submit. A separate reviewer may approve a different amount, reject or return for revision. After spending, reconcile the released funds.',
  releases:
    'Choose the approved budget, enter the release reference, method and amount. Record partial releases separately.',
  expenses:
    'Choose your funded budget and enter a unique receipt reference. Add evidence from the saved expense. Review any negative balance before settlement.',
  returns:
    'Record unused money against the funded budget. Close the budget when expenses plus returns equal the released amount.',
  billing:
    'Choose down payment, progress or final billing. Confirm the project, customer PO and due date before opening the draft and choosing Issue.',
  collections:
    'Choose the project and issued billing. Use a unique payment reference for each collection. Check the outstanding balance on the billing.',
  'subcontractor-billing':
    'Link the invoice to an assignment. Check the amount against the unbilled contract before issuing.',
  'subcontractor-payments':
    'Choose an issued subcontractor billing. Enter one reference for each partial or full payment.',
  accounting:
    'Filter by date or module. Review outstanding issued billings separately from collections, approved requests and releases.',
  reports:
    'Choose a date range and a module. Search by project, company or status and verify the filtered rows before sharing.',
  notifications:
    'Open a reference to review its current status. Use Mark read or Mark all as read to clear unread notices.',
}
export function Guide({
  pages,
  canExport,
}: {
  pages: string[]
  canExport: boolean
}) {
  const steps = pages.filter((p) => instructions[p])
  const [index, move] = useState(0)
  const page = steps[index]
  return (
    <section>
      <small>
        Read-only walkthrough · {index + 1} / {steps.length}
      </small>
      <h2>{labels[page]}</h2>
      <p>
        {instructions[page]}{' '}
        {page === 'reports' && canExport ? 'Choose Excel, CSV or Print.' : ''}
      </p>
      <div className="tools">
        <button disabled={!index} onClick={() => move(index - 1)}>
          Previous
        </button>
        <button onClick={() => move((index + 1) % steps.length)}>
          {index === steps.length - 1 ? 'Start again' : 'Next'}
        </button>
        <a href={'/' + page}>Open {labels[page]}</a>
      </div>
    </section>
  )
}
