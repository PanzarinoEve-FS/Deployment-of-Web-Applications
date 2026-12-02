// /login: Login, for guests only. Someone who's logged in goes on to the page they wanted.
import { Suspense } from 'react'
import LoadingScreen from '../../components/LoadingScreen'
import { GuestOnly } from '../../components/RouteGuards'
import LoginPage from './LoginPage'

export default function Page() {
  // The guard and the page read the address (like ?from=), which needs a Suspense boundary.
  return (
    <Suspense fallback={<LoadingScreen />}>
      <GuestOnly>
        <LoginPage />
      </GuestOnly>
    </Suspense>
  )
}
