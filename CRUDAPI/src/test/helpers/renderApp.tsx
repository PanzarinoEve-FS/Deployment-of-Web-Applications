// Renders the whole app, starting on the page at this path.
import { render } from '@testing-library/react'
import Colors from '../../app/colors/page'
import Login from '../../app/login/page'
import Pallettes from '../../app/pallettes/page'
import Profile from '../../app/profile/page'
import Register from '../../app/register/page'
import Search from '../../app/search/page'
import Providers from '../../components/Providers'
import { CurrentPage } from './renderPages'

const pages = {
  '/login': Login,
  '/register': Register,
  '/search': Search,
  '/pallettes': Pallettes,
  '/colors': Colors,
  '/profile': Profile,
}

export function renderApp(path: string) {
  window.history.replaceState(null, '', path)
  return render(
    <Providers>
      <CurrentPage pages={pages} />
    </Providers>,
  )
}
