// /search: Search, open to guests too. It waits for a saved login to be checked first.
import { CheckLogin } from '../../components/RouteGuards'
import SearchPage from './SearchPage'

export default function Page() {
  return (
    <CheckLogin>
      <SearchPage />
    </CheckLogin>
  )
}
