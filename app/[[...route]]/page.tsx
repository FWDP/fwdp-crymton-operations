import { Workspace } from '@/components/workspace'
import { navigation, knownRoutes } from '@/lib/navigation'
import { notFound } from 'next/navigation'

export function generateStaticParams() {
  return [{ route: [] }, ...navigation.flatMap(group => group.links.map(link => ({ route: [link.route] })))]
}

export default async function Page({ params }: { params: Promise<{ route?: string[] }> }) {
  const { route = [] } = await params
  if (route.length > 2 || (route[0] && !knownRoutes.has(route[0]))) notFound()
  return <Workspace route={route[0] ?? 'dashboard'} id={route[1]} />
}
