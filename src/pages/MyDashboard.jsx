import { useWorkspace } from '../lib/WorkspaceContext'
import AdminCommandCenter from '../components/AdminCommandCenter'
import MemberDashboard from '../components/MemberDashboard'
import { WorkspaceSkeleton } from '../components/PageSkeleton'

export default function MyDashboard() {
  const { isAdmin, isOwner, loadingWorkspace } = useWorkspace()

  if (loadingWorkspace) {
    return <WorkspaceSkeleton showHeader={false} />
  }

  return isAdmin || isOwner ? <AdminCommandCenter /> : <MemberDashboard />
}
