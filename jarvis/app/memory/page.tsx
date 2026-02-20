import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth/session'
import { AppShell } from '@/components/layout/app-shell'
import { MemoryView } from '@/components/memory/memory-view'

export default async function MemoryPage() {
  const session = await getServerSession()
  if (!session) redirect('/login')
  return <AppShell activeTab="memory" userId={session.userId}><MemoryView userId={session.userId} /></AppShell>
}
