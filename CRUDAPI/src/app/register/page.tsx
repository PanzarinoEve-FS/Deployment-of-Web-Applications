// /register: Register, for guests only. Someone who's logged in goes on to the search page.
import { Suspense } from 'react'
import LoadingScreen from '../../components/LoadingScreen'
import { GuestOnly } from '../../components/RouteGuards'
import RegisterPage from './RegisterPage'

export default function Page() {
  // The guard and the page read the address (like ?from=), which needs a Suspense boundary.
  return (
    <Suspense fallback={<LoadingScreen />}>
      <GuestOnly>
        <RegisterPage />
      </GuestOnly>
    </Suspense>
  )
}
