import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth/session'
import { AppShell } from '@/components/layout/app-shell'
import { VoiceView } from '@/components/voice/voice-view'

export default async function VoicePage() {
  const session = await getServerSession()
  if (!session) redirect('/login')
  return <AppShell activeTab="voice" userId={session.userId}><VoiceView /></AppShell>
}
