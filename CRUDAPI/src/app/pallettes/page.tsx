// /pallettes: Search Pallettes, which needs a login (4.9): it shows your own pallettes.
// Guests go to /login first, and come back here after.
import { RequireAuth } from '../../components/RouteGuards'
import PallettesPage from './PallettesPage'

export default function Page() {
  return (
    <RequireAuth>
      <PallettesPage />
    </RequireAuth>
  )
}
