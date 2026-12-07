// /colors: Search Colors, open to guests too. It waits for a saved login to be checked first.
import { CheckLogin } from '../../components/RouteGuards'
import ColorsPage from './ColorsPage'

export default function Page() {
  return (
    <CheckLogin>
      <ColorsPage />
    </CheckLogin>
  )
}
