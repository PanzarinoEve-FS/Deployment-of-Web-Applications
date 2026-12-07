// /profile: Profile, which needs a login. Guests go to /login first, and come back here after.
import { RequireAuth } from '../../components/RouteGuards'
import ProfilePage from './ProfilePage'

export default function Page() {
  return (
    <RequireAuth>
      <ProfilePage />
    </RequireAuth>
  )
}
