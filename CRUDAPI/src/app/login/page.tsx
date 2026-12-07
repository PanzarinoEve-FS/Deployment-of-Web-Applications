// /login: Login, for guests only. Someone who's logged in goes on to the page they wanted.
import { GuestOnly } from '../../components/RouteGuards'
import LoginPage from './LoginPage'

export default function Page() {
  return (
    <GuestOnly>
      <LoginPage />
    </GuestOnly>
  )
}
