import { Workspace } from '@/components/workspace'
import { PhaseWorkspace } from '@/components/phase1/workspace'
import { edition, editionRoutes } from '@/lib/edition'
import { notFound } from 'next/navigation'

export default async function Page({
  params,
}: {
  params: Promise<{ route?: string[] }>
}) {
  const { route = [] } = await params
  const [module = 'dashboard', id] = route
  if (route.length > 2 || !editionRoutes.has(module)) notFound()
  if (
    edition === 'phase1' &&
    id &&
    ['dashboard', 'reports', 'settings', 'help', 'demo'].includes(module)
  )
    notFound()
  const App = edition === 'full' ? Workspace : PhaseWorkspace
  return <App route={module} id={id} />
}
