// /pallettes: Search Pallettes, open to guests too. It waits for a saved login to be checked first.
import { Suspense } from 'react'
import LoadingScreen from '../../components/LoadingScreen'
import { CheckLogin } from '../../components/RouteGuards'
import PallettesPage from './PallettesPage'

export default function Page() {
  // The page reads the address (a link can send it a search), which needs a Suspense boundary.
  return (
    <Suspense fallback={<LoadingScreen />}>
      <CheckLogin>
        <PallettesPage />
      </CheckLogin>
    </Suspense>
  )
}
