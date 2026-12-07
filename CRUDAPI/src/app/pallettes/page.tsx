// /pallettes: Search Pallettes, open to guests too. It waits for a saved login to be checked first.
import { CheckLogin } from '../../components/RouteGuards'
import PallettesPage from './PallettesPage'

export default function Page() {
  return (
    <CheckLogin>
      <PallettesPage />
    </CheckLogin>
  )
}
