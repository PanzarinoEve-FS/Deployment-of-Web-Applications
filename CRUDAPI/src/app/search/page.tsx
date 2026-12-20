// /search: Search, which needs a login (4.9), because the pallettes and colors are
// each user's own. Guests go to /login first, and come back here after.
import { RequireAuth } from '../../components/RouteGuards'
import SearchPage from './SearchPage'

export default function Page() {
  return (
    <RequireAuth>
      <SearchPage />
    </RequireAuth>
  )
}
