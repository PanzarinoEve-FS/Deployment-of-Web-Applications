// /profile: Profile, which needs a login. Guests go to /login first, and come back here after.
import { Suspense } from 'react'
import LoadingScreen from '../../components/LoadingScreen'
import { RequireAuth } from '../../components/RouteGuards'
import ProfilePage from './ProfilePage'

export default function Page() {
  // The guard and the page read the address (like ?from=), which needs a Suspense boundary.
  return (
    <Suspense fallback={<LoadingScreen />}>
      <RequireAuth>
        <ProfilePage />
      </RequireAuth>
    </Suspense>
  )
}
