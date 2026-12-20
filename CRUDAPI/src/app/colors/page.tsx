// /colors: Search Colors, which needs a login (4.9): it shows your own colors.
// Guests go to /login first, and come back here after.
import { RequireAuth } from '../../components/RouteGuards'
import ColorsPage from './ColorsPage'

export default function Page() {
  return (
    <RequireAuth>
      <ColorsPage />
    </RequireAuth>
  )
}
