// Run this after `expo export`.
//
// GitHub Pages can only send files, so this copies dist/index.html once for
// each route: colors.html, pallettes.html, login.html and so on.
// Then a link or a refresh on /my-app/colors opens the Colors screen.
// The paths match PAGES in src/navigation/routes.ts, and OTHER_PATHS in src/navigation/linking.ts.
//
// To use another folder instead of dist:  node scripts/web-routes.mjs out
import { copyFileSync } from 'node:fs';
import { join } from 'node:path';

const folder = process.argv[2] ?? 'dist';

const lists = ['colors', 'pallettes', 'users', 'geo-data'];
const others = ['new-pallette', 'edit-pallette', 'new-color', 'edit-color', 'login', 'register', 'profile'];

for (const path of [...lists, ...others]) {
  copyFileSync(join(folder, 'index.html'), join(folder, `${path}.html`));
  console.log(join(folder, `${path}.html`));
}
