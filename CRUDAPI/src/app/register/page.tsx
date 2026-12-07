// /register: Register, for guests only. Someone who's logged in goes on to the search page.
import { GuestOnly } from '../../components/RouteGuards'
import RegisterPage from './RegisterPage'

export default function Page() {
  return (
    <GuestOnly>
      <RegisterPage />
    </GuestOnly>
  )
}
