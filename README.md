# Deployment-of-Web-Applications

A bare-bones static site built with [Next.js](https://nextjs.org) and served under `/app/`, next to a [Jekyll](https://jekyllrb.com) blog at the main URL. Both are deployed to GitHub Pages. The MERN app in `CRUDAPI/` is deployed to [Heroku](https://www.heroku.com), with its database on [MongoDB Atlas](https://www.mongodb.com/atlas). The React Native app in `my-app/`, made with [Expo](https://expo.dev), runs on iPhone and Android in the Expo Go app, and its web version is on GitHub Pages too.

| Apps                 | URLs                                                                     |
| -------------------- | ------------------------------------------------------------------------ |
| **Next.js site**     | https://panzarinoeve-fs.github.io/Deployment-of-Web-Applications/app/    |
| **Jekyll blog**      | https://panzarinoeve-fs.github.io/Deployment-of-Web-Applications/        |
| **MERN app**         | https://deployment-of-web-applications-5bcb18db45cd.herokuapp.com/       |
| **React Native app** | https://panzarinoeve-fs.github.io/Deployment-of-Web-Applications/my-app/ |

## Module 1

| Work                                         | URLs                                                                                          |
| -------------------------------------------- | --------------------------------------------------------------------------------------------- |
| **Module 1 page**                            | https://panzarinoeve-fs.github.io/Deployment-of-Web-Applications/module-1/                    |
| **1.6 Exercise: Deploying A Static Website** | https://panzarinoeve-fs.github.io/Deployment-of-Web-Applications/app/                         |
| **1.7 Discussion: Solving Hard Problems**    | https://panzarinoeve-fs.github.io/Deployment-of-Web-Applications/posts/solving-hard-problems/ |
| **1.9 Assignment: Memory Lane**              | https://panzarinoeve-fs.github.io/Deployment-of-Web-Applications/                             |

## Module 2

| Work                                                           | URLs                                                                                                                 |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| **Module 2 page**                                              | https://panzarinoeve-fs.github.io/Deployment-of-Web-Applications/module-2/                                           |
| **2.6 Exercise: Deploying an API to Heroku and MongoDB Atlas** | https://panzarinoeve-fs.github.io/Deployment-of-Web-Applications/posts/deploying-an-api-to-heroku-and-mongodb-atlas/ |
| **2.6 Exercise: My Homepage and Portfolio**                    | https://panzarinoeve-fs.github.io/Deployment-of-Web-Applications/posts/my-homepage-and-portfolio/                    |
| **2.7 Discussion: How We Got Here**                            | https://panzarinoeve-fs.github.io/Deployment-of-Web-Applications/posts/how-we-got-here/                              |
| **2.9 Assignment: CRUD API Deployment**                        | https://deployment-of-web-applications-5bcb18db45cd.herokuapp.com/                                                   |

## Module 3

| Work                                                                | URLs                                                                                                                         |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| **Module 3 page**                                                   | https://panzarinoeve-fs.github.io/Deployment-of-Web-Applications/module-3/                                                   |
| **3.5 Exercise: Platforms and Connection Status**                   | https://panzarinoeve-fs.github.io/Deployment-of-Web-Applications/my-app/                                                     |
| **3.6 Exercise: React Native App for iPhone, Android and the Web**  | https://panzarinoeve-fs.github.io/Deployment-of-Web-Applications/posts/one-react-native-app-for-iphone-android-and-the-web/ |
| **3.9 Assignment: A Mobile List**                                   | https://github.com/PanzarinoEve-FS/Deployment-of-Web-Applications/tree/production (see [Run it locally](#run-it-locally-1)) |

## Module 4

| Work                                                                | URLs                                                                                                                               |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| **Module 4 page**                                                   | https://panzarinoeve-fs.github.io/Deployment-of-Web-Applications/module-4/                                                         |
| **4.1: Signing Up Users - API**                                     | https://github.com/PanzarinoEve-FS/Deployment-of-Web-Applications/blob/main/CRUDAPI/server/controllers/authController.ts (see [Accounts and logins](#accounts-and-logins-41-to-43)) |
| **4.2: Protecting Routes - API**                                    | https://github.com/PanzarinoEve-FS/Deployment-of-Web-Applications/blob/main/CRUDAPI/server/middleware/requireAuth.ts              |
| **4.3: Signing Users In - API**                                     | https://github.com/PanzarinoEve-FS/Deployment-of-Web-Applications/blob/main/CRUDAPI/server/services/passport.ts                   |
| **4.4: Front-End Authentication - React Web**                       | https://github.com/PanzarinoEve-FS/Deployment-of-Web-Applications/blob/main/CRUDAPI/src/services/auth.service.ts (see [Front-end authentication](#front-end-authentication-44)) |
| **4.9: Users, Relationships, And Authentication**                   | https://github.com/PanzarinoEve-FS/Deployment-of-Web-Applications/tree/production (see [Users, relationships and authentication](#users-relationships-and-authentication-49) and [Run it locally](#run-it-locally-1)). Live: https://panzarinoeve-fs.github.io/Deployment-of-Web-Applications/my-app/ and https://deployment-of-web-applications-5bcb18db45cd.herokuapp.com/ |
| **Updating Your Static Website: Password Hashing**                  | https://panzarinoeve-fs.github.io/Deployment-of-Web-Applications/posts/password-hashing-why-my-api-never-saves-your-password/     |

## What's where

| Path                           | What it is                                                        |
| ------------------------------ | ----------------------------------------------------------------- |
| `app/page.tsx`                 | The Next.js home page                                             |
| `app/layout.tsx`               | The layout around every Next.js page, including the page title    |
| `app/globals.css`              | Global styles for the Next.js site, using Tailwind CSS            |
| `public/`                      | Images and other files the Next.js site serves as they are        |
| `next.config.ts`               | Next.js settings: static export and the `/app/` base path         |
| `jekyll/_posts/`               | Blog and module posts, one Markdown file each                     |
| `jekyll/_layouts/`             | The blog's page layouts: default (shared shell), home, post, page |
| `jekyll/_includes/`            | Header, footer, post list item and the GitHub icon                |
| `jekyll/archive.html`          | The All Posts page, at `/posts/`                                  |
| `jekyll/assets/css/style.css`  | The blog's CSS, with light and dark themes                        |
| `jekyll/assets/js/main.js`     | The theme switch and the All Posts search and filters             |
| `jekyll/assets/image.png`      | The logo in the header                                            |
| `jekyll/assets/favicon.ico`    | The browser-tab icon, made from the logo, with `favicon-32x32.png` and `apple-touch-icon.png` |
| `jekyll/_config.yml`           | Blog settings: title, menu, footer content, post addresses        |
| `.github/workflows/deploy.yml` | Builds the blog, the Next.js site and the React Native app's web version, and deploys them to GitHub Pages on every push |
| `CRUDAPI/src/app/`             | The MERN app's pages (React with Next.js)                         |
| `CRUDAPI/src/services/`        | The pages' login calls (4.4): `auth.service.ts`, `auth-header.ts` and `users.service.ts` |
| `CRUDAPI/server/`              | The MERN app's API: Express routes, controllers and Mongoose models |
| `CRUDAPI/server.ts`            | Starts one Node server for the API and the pages                  |
| `my-app/`                      | The React Native app. Its files are listed in [The React Native app](#the-react-native-app) |

## The blog

The Jekyll site is a blog with its own layouts, CSS and JavaScript, and no theme.

- **All Posts** (`/posts/`) lists every post, grouped by month, with a search box and Blog / Modules filters. The filters also work from the address, for example `/posts/?category=blog` or `/posts/?q=ruby`.
- **Each post** uses `post.html`: category, date and reading time, then Previous / All posts / Next links to the posts around it in the same category.
- **The home page** lists the blog posts, newest first, then Modules 1 to 4.
- **The header** links Home, All Posts and About, and has a light/dark switch that remembers your choice. The site is light, like its original look, until someone picks dark.

## The MERN app

Color Pallettes is the colors and pallettes app from my Server-Side Languages class, rebuilt in TypeScript with MongoDB, Express, React (Next.js) and Node. One server runs everything: the API is under `/api`, and every other address is a page, so the two never clash.

| Page         | What it does                                                          |
| ------------ | --------------------------------------------------------------------- |
| `/search`    | Send a GET, POST, PUT or DELETE to the API, like in Postman (needs a login) |
| `/pallettes` | Search, create, edit and delete your pallettes (needs a login)       |
| `/colors`    | Search, create, edit and delete your colors (needs a login)          |
| `/login`, `/register`, `/profile` | Make an account, log in, and edit or delete your account |

| API route                                             | What it does                             |
| ----------------------------------------------------- | ---------------------------------------- |
| `GET /api/pallettes`                                  | Your pallettes. Query strings filter, sort, select and page, like `?sort=-name&limit=5` |
| `GET /api/pallettes/:id`                              | One of your pallettes, with its colors   |
| `POST /api/pallettes`                                 | Create a pallette, which belongs to you  |
| `PUT /api/pallettes/:id`                              | Change one of your pallettes             |
| `DELETE /api/pallettes/:id`                           | Delete one of your pallettes and its colors |

`/api/colors` has the same five. Every pallette and color route needs a login, and each user only gets their own (see [Users, relationships and authentication](#users-relationships-and-authentication-49)). `/api/users` has the same five too: anyone can sign up with `POST`, reading the users needs a login, and changing or deleting a user needs that user's login.

### Accounts and logins (4.1 to 4.3)

| API route                               | What it does                                                                     |
| --------------------------------------- | -------------------------------------------------------------------------------- |
| `POST /api/auth/signup`                 | Make an account and log in at once. The answer has a token (a JWT) and `user_id` |
| `POST /api/auth/login` (or `/signin`)   | Log in with a username (or email) and a password, and get a token and `user_id`  |
| `GET /api/auth/me`                      | The logged in user. Send the token as `Authorization: Bearer <token>`            |
| `POST /api/auth/logout` (or `/signout`) | Log out. That token stops working right away                                     |

- **The authentication controller** (`server/controllers/authController.ts`) has `signup`, `signin`, `getMe` and `signout`, and `server/routes/auth.ts` connects them to the routes above. `/signin` and `/signout` are the class video's names, and they work the same as `/login` and `/logout`.
- **The User model** (`server/models/User.ts`) only saves an email that matches `/^\S+@\S+\.\S+$/`: some text, an @, more text, a dot and more text, with no spaces.
- **A password needs at least 6 characters** (and at most 128). The API checks it when you sign up or change it (`server/utils/userRules.ts`), and the Register and Profile pages check it first, with the same message.
- **Passwords are never saved as plain text.** Right before a user is saved, the model's `pre('save')` hook salts and hashes a new or changed password with [bcrypt](https://www.npmjs.com/package/bcrypt) (`server/utils/password.ts`). Logging in checks a password with `bcrypt.compare()`.
- **The password never leaves the server.** It has `select: false`, so queries leave it out, and a user turned into JSON drops it too.
- **[Passport](https://www.passportjs.org) checks every login** (`server/services/passport.ts`), with two strategies:
  - **JWT (4.2)** reads the token from the `Authorization` header, as `Bearer <token>` or just the token (the way the class video's code reads it), checks its signature and that its session is still on the server, and finds its user. `requireAuth` (`server/middleware/requireAuth.ts`) runs it before `GET /api/auth/me`, `POST /api/auth/logout`, every pallette and color route, and every users route except signing up. A missing or bad token gets a 401, and `ownAccountOnly` sends a 403 when the token is for someone else's account.
  - **Local (4.3)** finds the user by username or email and checks the password with bcrypt. `requireSignin` runs it before `signin`, which sends back the token and `user_id`, like the class video's `signin`. A missing username or password gets a 400, and a wrong one gets a 401. It only reads the body, so a password never ends up in a web address. A username that doesn't exist still gets a bcrypt check, against a hash of a password nobody knows, so it takes as long as a wrong password, and the time doesn't give away which usernames exist.
- **Logging out (4.3).** A JWT keeps working until it runs out, so logging out has to tell the server. `POST /api/auth/logout` deletes that login's session file (see [Sessions on the server](#sessions-on-the-server-no-cookies)), and its token stops working right away.
  - Only that one login is logged out. Another login, like on a phone, keeps working.
  - The pages' Log out button calls it too. You're logged out on the page right away, even if the server can't be reached.
  - A token from before the sessions has no session file, so it's turned away, and that user logs in once more.
- **The token's secret** is `JWT_SECRET` in `.env.local` (Config Vars on Heroku), so it's not in the code or on GitHub.
- Accounts made before bcrypt have an older scrypt hash. They still log in, and that login saves a bcrypt hash in its place.

### Sessions on the server (no cookies)

Every login has a session, and the server keeps it in a file, so it isn't kept in the browser. Each one is `CRUDAPI/sessions/<session id>.json`:

```json
{
  "sid": "0b7c1f8e-5d2a-4c3e-9f6a-1e2d3c4b5a69",
  "user_id": 3,
  "created_at": "2026-12-19T21:00:00.000Z",
  "expires_at": "2026-12-19T23:00:00.000Z"
}
```

- **Signing up or logging in** makes a new session file (`server/services/sessionService.ts`). The session's id is the token's id (its `jti`), and the session ends when the token runs out.
- **A token only works while its session file is there.** On every request that needs a login, the JWT strategy reads the file and checks it's for the same user as the token.
- **Logging out deletes the file**, and deleting an account deletes all of its sessions. A session that ran out is deleted the next time it's read, and about once an hour a login clears out the rest that ran out.
- **No cookies.** The browser only keeps the token, in localStorage, and sends it in the `Authorization` header. It doesn't keep the user: after a reload, `GET /api/auth/me` says who's logged in.
- **Where the files are.** The folder is `sessions/` in the folder the server starts in, or `SESSIONS_DIR` in `.env.local`. Only the account the server runs as can open it, and `.gitignore` keeps it off GitHub.
- **On Heroku** the files are deleted whenever the app restarts or deploys, which happens at least once a day, so anyone logged in then logs in again. A token only lasts 2 hours anyway. Saving the sessions in MongoDB instead would keep them through a restart.
- When a browser blocks all cookies, it usually blocks localStorage too. Logging in still works then, but only until the page reloads.

### Front-end authentication (4.4)

The pages log in the way the class video's React app does, with three services in `CRUDAPI/src/services/`:

| File               | What it does                                                                                                                          |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| `auth.service.ts`  | `signup`, `login`, `logout` and `getCurrentUser`, plus `getMe`. Signing up or logging in saves the token in localStorage              |
| `auth-header.ts`   | `authHeader()`: `{ Authorization: 'Bearer <token>' }` while someone is logged in, and `{}` when no one is                             |
| `users.service.ts` | `updateUser` and `deleteUser` for the Profile page. Both send `authHeader()`                                                          |

- **Signing up** (`/register`) sends all five fields to `POST /api/auth/signup`. Its answer has the token, so you're logged in right away, with no second request.
- **Logging in** (`/login`) sends the username (or email) and the password to `POST /api/auth/signin`.
- **The current user.** When the app opens, `AuthProvider` (`src/context/AuthProvider.tsx`) loads the token saved in localStorage and starts with `AuthService.getCurrentUser()`, like the `currentUser` hook in the video's `App.js`. Only the token is saved, so `GET /api/auth/me` checks it and says who's logged in before a page shows. It reads the token before the first render, so a page never shows you logged out for a moment first.
  - If the server can't be reached then, you're a guest until the next reload, and the token stays saved for it.
- **Requests that need a login** send `authHeader()`: your profile, changing or deleting your account, and the Search page, which sends the token like Postman's Authorization tab.
- **Logging out** forgets the saved login and has the API delete its session (`POST /api/auth/logout`), so the token stops working.
- **Logged in or logged out.** The navbar shows Login and Register, or Profile, your username and Log out. A hidden status also reads out "Logged in as @username" or "Logged out" to screen readers when it changes.
- Next.js has its own router, so there's no `<BrowserRouter>`. `src/app/layout.tsx` and `src/components/Providers.tsx` do the job of the video's `index.js` and `App.js`.

### Users, relationships and authentication (4.9)

Every pallette and color belongs to the user who made it. The API only lets you see and change your own, and both front ends (the pages here and the React Native app) need a login to show them.

**The User model and its relationships** (`server/models/`):

- A user has many pallettes and many colors. `Pallette.ts` and `Color.ts` each have a `user` field, the owner's `id` (the same number `GET /api/users` shows), and it's required.
- `User.ts` has two virtuals, `pallettes` and `colors`, so `User.findOne({ id }).populate('pallettes')` finds a user's pallettes. A pallette's `color` virtual finds its colors, and a color's `pallette` is the `_id` of its pallette.
- A color's pallette has to be one of the same user's pallettes. Someone else's pallette gets the same 400 as one that doesn't exist (`pallette <id> does not exist`).
- Pallette names are unique for each user, with an index on `{ name, user }`. Using one of your own names again is a 409, but two users can each have a "Sunset".

**Protected routes in the API:**

| Routes | Without a token | With a token |
| ------ | --------------- | ------------ |
| All 5 `/api/pallettes` and `/api/colors` routes | 401 | Only your own. Someone else's ID is a 404, the same as an ID nobody has |
| `GET /api/users` and `GET /api/users/:id` | 401 | Every user, without passwords |
| `PUT` and `DELETE /api/users/:id` | 401 | Only your own account (403 for anyone else's) |
| `POST /api/users`, `POST /api/auth/signup`, `POST /api/auth/login` | Open, to sign up and log in | |
| `/api/geo-data` and `/api/books` | Open: shared data that isn't anyone's own | |

- `router.use(requireAuth)` puts the login check in front of every route in `server/routes/pallettes.ts` and `colors.ts`, before the ID check, so a guest gets a 401 even for a bad ID.
- The owner always comes from the token (`currentUserId(req)` in `requireAuth.ts`), never from the body, so a `"user"` in a POST or PUT is ignored and nobody can hand a pallette to someone else.
- Every query only looks at your own documents: the controllers find by `{ _id, user }`, and `GET` all puts a `user` filter before the query string's steps (`server/services/palletteService.ts`), so even `?user=2` can't find someone else's.
- Deleting your account deletes your pallettes and colors too (`server/services/userService.ts`).

**The front ends:**

- **The pages** (`CRUDAPI/src/app/`): Search, Pallettes, Colors and Profile are wrapped in `RequireAuth` (`src/components/RouteGuards.tsx`). A guest goes to `/login`, and comes back to the same page after logging in. Login and Register are the only pages for guests.
- **The React Native app** (on the `production` branch) does the same for its lists, forms and Profile. See [Logging in](#logging-in-assignments-39-and-49).

**Tests:** `server/tests/ownership.test.ts` checks all of the above, from the 401s to the cascade when an account is deleted. The Postman collections for pallettes and colors start with a Log in folder that signs up a test account and saves its token, send it with every request, and end with a Log out folder that deletes the account. `server/routes/localroutes.rest` logs in as `eve` before its pallette and color requests.

### Run it locally

Requires Node.js 24 and MongoDB running on your computer. From the repo root:

```bash
cd CRUDAPI
npm install
cp .env.example .env.local
npm run seed
npm run dev
```

Then open http://localhost:3000. The seed adds the demo accounts `eve` and `bob` (both with the password `password123`), and 7 pallettes and 105 colors that belong to `eve`, so log in as `eve` to see them.

Already seeded your database before 4.9? Run `npm run seed` once after pulling. It gives the pallettes and colors that have no owner to `eve`, and drops the old index that kept two users from using the same pallette name.

`npm test` runs the automated tests, which are also from that class. They use their own MongoDB databases and session folders, and delete them afterwards.

## The React Native app

`my-app/` is a phone app for the same CRUD API as the MERN app, made with React Native and [Expo](https://expo.dev) (Expo SDK 58, React Native 0.88, React 19 and TypeScript). It shows the colors, color pallettes, users and geo data from the API on Heroku, and it can add, change and delete pallettes and colors, like the MERN app. Since 4.9, every account has its own pallettes and colors, and the app needs a login to show them. The same code runs on iPhone and Android in the Expo Go app, and on the web at `/my-app/` on GitHub Pages.

- **Home and four lists:** Colors, Color Pallettes, Users and Geo Data. Each list is a grid of cards, 12 to a page, with page links under it.
- **Add, change and delete (3.9):** Color Pallettes and Colors each have a **+ New** button that opens a form, which sends a POST. Each card has **Edit**, which opens the same form filled in and sends a PUT, and **Delete**, which asks first and sends a DELETE. A pallette's **Colors** button shows the colors in it. After a save, the list shows the API's answer, like "POST /pallettes: 201 Created. Pallette created", and loads again.
- **Searches like the MERN app's (3.9):** quick searches like "Z to A" and "Most see-through first", and on Colors, "Show the colors in" with a chip for each pallette.
- **Accounts (3.9):** Log in, Create an account, and Profile, where you can change your account, delete it or log out. The app stays logged in after it's closed, until the token runs out.
- **Your own data (4.9):** Colors, Color Pallettes, Users, the forms and Profile need a login. A guest who opens one goes to Log in, and it opens once the login works. The lists only show your own pallettes and colors, and Profile counts them. Home and Geo Data work without a login.
- **A query bar like Postman's** at the top of Home and every list. Pick GET, POST, PUT or DELETE, type a path like `colors?sort=-name&page=2`, and press Search or Send. A GET opens the results on a new screen. A POST, PUT or DELETE shows the API's answer under the bar: the status, the time, the message and any field errors.
- **Geo Data** shows Orlando's live weather while nothing is saved, with a button that saves it to the database.
- **A status bar at the bottom** shows the platform (iOS, Android or Web) and whether the app is online. When it's offline, the bar turns red, and the buttons that need the internet turn off.

### Run it locally

Requires Node.js 22.13 or newer (the deploy uses 24). Install the [Expo Go](https://expo.dev/go) app on your phone. Assignments 3.9 and 4.9 are on the `production` branch:

```bash
git clone https://github.com/PanzarinoEve-FS/Deployment-of-Web-Applications.git
cd Deployment-of-Web-Applications
git checkout production
cd my-app
npm install
npx expo start
```

Scan the QR code with your phone's camera (iPhone) or with Expo Go (Android). The phone and the computer need to be on the same Wi-Fi. The app uses the API on Heroku, so nothing else needs to run. Log in with the demo account, `eve` / `password123`, to see the pallettes and colors from the seed, or make your own account, which starts with none.

Press `w` to open the web version at http://localhost:8081. Keep the web version on port 8081: the API only lets browsers on `localhost:8081`, `localhost:5173` and GitHub Pages read its answers (CORS). That list is the `CLIENT_URL` config var on Heroku. Phones aren't affected, because CORS only applies to browsers.

| Command                      | What it does                                                           |
| ---------------------------- | ---------------------------------------------------------------------- |
| `npx expo start`             | Start the dev server for phones and the web                            |
| `npm run lint`               | Check the code with ESLint                                             |
| `npx tsc --noEmit`           | Check the TypeScript types                                             |
| `npm run export:web`         | Build the web version into `dist/`, with an `.html` copy for each screen |
| `npx expo install <package>` | Add a package, at the version that works with Expo SDK 58              |

### What's where in `my-app/`

| Path                     | What it is                                                                                         |
| ------------------------ | -------------------------------------------------------------------------------------------------- |
| `App.tsx`                | The root of the app: the stack navigator, the header, the status bar, the offline check, and the login and keyboard handling |
| `AppStyles.tsx`          | `App.tsx`'s styles, with the platform checks for exercise 3.5                                      |
| `index.ts`               | Starts the app                                                                                     |
| `app.json`               | Expo settings: the name, icons, link scheme, web output and plugins                                |
| `app.config.ts`          | Puts the web version at `/my-app/` on GitHub Pages                                                 |
| `src/navigation/`        | The routes and the four lists (`routes.ts`), web addresses (`linking.ts`), and focus on each new page's heading (`focus.ts`) |
| `src/screens/`           | One file per screen: Home, the four lists, the pallette and color forms, Log in, Create an account and Profile |
| `src/components/`        | The header and its links, headings, the query bar, method menu, JSON box, card grid, the lists' New buttons and quick searches (`ListTools.tsx`), page links, messages (`Notice.tsx`), live weather, skip link, route announcer, and loading and error messages |
| `src/components/forms/`  | The form parts: text fields, chips, the hex code list, the opacity picker, buttons and the page around a form |
| `src/components/cards/`  | A card for each list, and the parts they share: the frame, buttons, color swatches and label/value rows |
| `src/auth/`              | Who's logged in (`AuthProvider.tsx`), the guard around the screens that need a login (`RequireLogin.tsx`), and where the login is saved: secure storage on phones (`sessionStore.ts`) and localStorage on the web (`sessionStore.web.ts`) |
| `src/hooks/`             | `useApi` and `useApiList` load data from the API. `useChanges` reloads the lists after a save and holds their messages. `useDelete` is the cards' Delete button. `usePalletteNames` lists the pallettes to pick from. `useOffline` tells each button when the app is offline |
| `src/constants/`         | The API address, the methods and their colors, the fonts, the color types, example bodies, page margins and the icons |
| `src/utils/`             | Helpers for requests, form checks (`validation.ts`), the Delete question (`confirm.ts` and `confirm.web.ts`), closing the keyboard (`keyboard.ts`), paths and query strings, page numbers, formatting and accessibility |
| `public/icons/`          | The search and send icons                                                                          |
| `scripts/web-routes.mjs` | Runs after the web build and copies `index.html` for each screen, so GitHub Pages can open `/my-app/colors` or `/my-app/login` |

### How I built it

#### Components instead of HTML

React Native uses React components, state and hooks, like my Next.js apps, but there's no HTML. Screens are built from `View`, `Text`, `Pressable`, `TextInput` and `FlatList`, which turn into real iPhone and Android views. On the web, React Native for Web turns the same components into HTML.

Styles are JavaScript objects made with `StyleSheet.create`, and every `View` is a flexbox. The colors and fonts are shared constants in `src/constants/theme.ts`, taken from the MERN app's CSS. There's no CSS grid, so `ResourceGrid.tsx` measures the screen and fits as many columns as it can, with each card at least 240px wide and 16px gaps between them. It hands that number to a `FlatList` as `numColumns`. The header's four links are a `FlatList` with four columns.

#### Navigation: a stack of screens

I used React Navigation's native stack navigator. Each new screen opens on top of the last one, and Back shows the one underneath: the browser's Back button, Android's back button, or a swipe on an iPhone. Here's the navigator in `App.tsx`, shortened:

```tsx
<Stack.Navigator initialRouteName="Home" screenOptions={{ headerShown: false }}>
  <Stack.Screen name="Home" component={HomeScreen} />
  <Stack.Screen name="GeoData" component={GeoDataScreen} />
  <Stack.Screen name="Login" component={LoginScreen} />
  <Stack.Screen name="Register" component={RegisterScreen} />
  {/* The screens that need a login (4.9). */}
  <Stack.Group screenLayout={requireLogin}>
    <Stack.Screen name="Colors" component={ColorsScreen} />
    <Stack.Screen name="Pallettes" component={PallettesScreen} />
    <Stack.Screen name="Users" component={UsersScreen} />
    <Stack.Screen name="PalletteForm" component={PalletteFormScreen} />
    <Stack.Screen name="ColorForm" component={ColorFormScreen} />
    <Stack.Screen name="Profile" component={ProfileScreen} />
  </Stack.Group>
</Stack.Navigator>
```

- `headerShown: false` turns off the stack's own title bar, because the app has its own header.
- A search opens its results as a new screen with `StackActions.push`, so Back goes to the screen before it. **+ New** and **Edit** open their form the same way, and the form goes back with `goBack()` after a save.
- The page links and the quick searches change the open screen's `query` with `CommonActions.setParams`, instead of adding a screen.
- The screens in the `Stack.Group` need a login (4.9). Its `screenLayout` wraps each one in `RequireLogin` (`src/auth/RequireLogin.tsx`), which shows a spinner until the login is checked, so nothing loads as a guest. For a guest, `StackActions.replace` puts Log in in the screen's place, with `from`: the screen and its params, like `{ screen: 'Colors', params: { query: 'sort=-name' } }`. Log in puts that screen back once the login works, and says "Colors needs a login" until then.
- The name in the header goes back down the stack to Home with `StackActions.popTo('Home')`.
- `src/navigation/routes.ts` has the route names, their types, and a `PAGES` table with each list's title, web path and API route.
- The header and the status bar are outside the stack, so they can't ask the navigator which screen is open. A `navigationRef` on the `NavigationContainer` lets `App.tsx` read the route after every move, and the header marks its link.

#### Web addresses

On the web, every screen has its own address, like `/my-app/colors?sort=-name&page=2`. You can share it, refresh it or open it in a new tab, and the tab's title follows along ("Colors, page 2 · Eve Panzarino"). The forms are at `/new-pallette`, `/edit-pallette?id=…`, `/new-color` and `/edit-color?id=…`, and the accounts at `/login`, `/register` and `/profile`.

- `src/navigation/linking.ts` turns an address into screens and back. It keeps the query string exactly as typed, because the API runs `sort`, `limit` and the rest in the order they're written. A list opened from its address has Home under it, so Back leads home from there too. A form has its list under it, and the account screens have Home.
- GitHub Pages can only send files that exist, and the web build is a single `index.html`. So `npm run export:web` runs `scripts/web-routes.mjs` after the build, which copies `index.html` to `colors.html`, `pallettes.html`, `login.html` and one for each other screen. Pages serves `/my-app/colors` from `colors.html`, and the app opens the Colors screen.
- `app.config.ts` sets the web build's base URL to the Pages path plus `/my-app`, so every file loads from the right place. The deploy passes the path in `PAGES_BASE_PATH`, like it does for the Next.js site.

#### Data from the API

- `API_URL` in `src/constants/api.ts` is the Heroku API. To use another copy of the API, set `EXPO_PUBLIC_API_URL` before `npx expo start`. On a phone, use your computer's address instead of `localhost` (like `http://192.168.1.5:3000/api`), because `localhost` on a phone is the phone itself. For the web version, that API's `CLIENT_URL` has to include `http://localhost:8081`.
- When the app opens, `App.tsx` checks that the API answers and logs its answer to the console.
- The `useApi` hook calls `fetch` in a `useEffect` and keeps track of loading, errors and the last data that loaded. When the address changes, it cancels the old request with an `AbortController`, so an old answer can't show up over a new one. `retry()` loads it again.
- Each list screen gives `ResourceGrid` its path and query string. `ResourceGrid` shows the cards, a count like "12 of 105 colors", the page links, or a loading or error message with a Try again button.
- Each list has its own card. A color has a swatch, with a checkerboard behind it when it's see-through. A pallette has a strip of its colors, a user has their initials, and a place has its weather.

#### The query bar and the method menu

- The method button opens a dropdown: GET in green, POST in yellow, PUT in blue and DELETE in orange. The shades are dark enough for WCAG AA contrast (4.5:1) on white. The menu is a transparent `Modal`. The button finds where it is with `measureInWindow`, and the menu opens right under it.
- Before anything is sent, the bar checks the path. It has to start with a list, PUT and DELETE need an ID, and GET and POST can't have one. A mistake shows in red under the bar.
- A GET opens the results on a new screen. A POST, PUT or DELETE is sent with `fetch`, with a JSON body for POST and PUT. The answer shows under the bar with a colored edge: green for 2xx, brown for 4xx, and red for 5xx or no connection. If the change was to the list on screen, the list reloads.
- POST and PUT get a JSON box with "Use an example" and "Format" buttons, and a warning when the JSON isn't valid. It turns curly quotes into straight ones as you type, because an iPhone keyboard types curly quotes and JSON only accepts straight ones.
- On a phone, press and hold an ID on a card to copy it for a PUT or DELETE. The values are `selectable` text.

#### Adding, changing and deleting (assignment 3.9)

This follows the MERN app's pallette and color pages, with the same fields, rules and messages.

- **One form for each:** `PalletteFormScreen.tsx` and `ColorFormScreen.tsx`. With no `id`, the form is empty and sends `POST /pallettes`. From a card's Edit, it gets the `id`, loads the pallette with `GET /pallettes/<id>`, fills itself in, and sends `PUT /pallettes/<id>` with every field.
- **Checks before sending:** `src/utils/validation.ts` has the MERN app's rules, like "Name must be 30 characters or fewer". Each mistake shows in red under its field, and the message over the buttons counts them down as they're fixed. If the API still says no, its messages go under the fields too. A name that's taken (409) goes under Name.
- **Picking things:** React Native has no `<select>`, checkboxes or slider, so the forms use chips. The color types are chips with a colored dot. A color can have 1 or 2, so the rest turn off once two are picked. The pallette is a row of chips too, picked one at a time like radio buttons. A pallette's hex codes are a list with a swatch beside each one, so you see the color as you type. Opacity is a number box plus 11 squares showing the color at 0%, 10% … 100%.
- **After a save:** `useChanges()` (React context) holds a version number. A save adds 1, and every list that's open loads again, quietly: the old cards stay until the new ones come. The form leaves a message for the list, like "PUT /colors/<id>: 200 OK. Color updated", and goes back to it. A message goes away once you leave its list, so it doesn't show up again later.
- **Delete:** the card asks first. A phone has no `window.confirm`, so `confirm.ts` uses the phone's own `Alert.alert` with a red Delete button, and `confirm.web.ts` uses the browser's `window.confirm`, like the MERN app. The bundler picks the `.web.ts` file for the web. Deleting a pallette deletes its colors too, and the message says how many. If it was the only card on a page, the page before it opens.
- **The keyboard:** on a phone, the keyboard would cover the fields at the bottom of a form. A `KeyboardAvoidingView` around the whole app makes it shorter while the keyboard is up, so the form can scroll above it. While the keyboard is up, the chips and the header's links still work on the first tap (`keyboardShouldPersistTaps="handled"`), and the header's links close it. On Log in, the keyboard's Next key moves on to Password.

#### Logging in (assignments 3.9 and 4.9)

This follows the MERN app's Login, Register and Profile pages.

- `src/auth/AuthProvider.tsx` keeps track of who's logged in, in React context, so the header and every screen can use `useAuth()`. Log in sends `POST /auth/signin` and gets back a token (a JWT). Create an account sends `POST /auth/signup`, which makes the account and sends its token back in one request, and Profile opens with a welcome.
- The token goes with every request as `Authorization: Bearer <token>` (`src/utils/request.ts`). The pallettes, colors and users need it (4.9), and the API only sends your own pallettes and colors.
- **Log out** has the API end that login (`POST /auth/logout`, which deletes its session on the server), and the app forgets it right away, so it works offline too.
- **A 401 logs you out.** If the API turns the token down on any request, like after the server forgot its logins, the app logs out, and the screen goes to Log in with "Your login has expired. Log in again." Logging in opens that screen again.
- The login is saved, so the app is still logged in after it's closed. A phone keeps it in secure storage with `expo-secure-store` (the iPhone's Keychain or Android's Keystore), where other apps can't read it. Secure storage doesn't exist in a browser, so the web version keeps it in `localStorage`, like the MERN app. The two files are `sessionStore.ts` and `sessionStore.web.ts`.
- When the app opens, a saved login is checked with `GET /auth/me`. The app logs out by itself when the token runs out (2 hours), or if the API says it's no good anymore (401). Log in then says why.
- Profile shows your account and how many pallettes and colors you have, and **Edit profile** sends `PUT /users/<id>` with only the fields that changed. **Delete account** asks first, then sends `DELETE /users/<id>`, which deletes your pallettes and colors too, and logs out. A new, changed or deleted account loads the lists again, so Users shows it.

#### Checking the platform (exercise 3.5)

`Platform.OS` says where the app is running: `'ios'`, `'android'` or `'web'`. `AppStyles.tsx` uses it to style the status bar at the bottom of the app. Here it is, shortened:

```tsx
export const isIOS = Platform.OS === 'ios';

statusBar: {
  borderTopWidth: 1,
  ...Platform.select({
    ios: { shadowColor: colors.ink, shadowOffset: { width: 0, height: -2 }, shadowOpacity: 0.15, shadowRadius: 4 },
    android: { elevation: 8 },
    default: {},
  }),
},
platform: {
  borderRadius: isIOS ? 10 : 0,
},
statusText: {
  fontWeight: isIOS ? '600' : '400',
},
```

`App.tsx` puts the platform's name in the bar. `PLATFORM_NAME` is iOS, Android or Web, from `Platform.OS`.

- **iPhone:** a shadow above the bar, a rounded box around the platform's name, and semi-bold text.
- **Android:** `elevation` for the shadow, and a square box.
- **Web:** no shadow, just the black line above the bar, and a square box like Android's.

Other places where the platforms differ:

- `src/constants/icons.ts` is for phones, and `icons.web.ts` is for the web. The bundler picks the `.web.ts` file when it builds the web version.
- A browser can try a list of fonts, but a phone needs one font it already has. `Platform.select` in `theme.ts` picks Georgia and Futura on an iPhone, and serif and sans-serif on Android.
- On a phone, dragging a list closes the keyboard (`keyboardDismissMode="on-drag"`). On the web, every scroll counts as a drag, which took the cursor out of the query bar, so it's `'none'` there.
- On the web, Enter keeps the cursor in the query bar (`blurOnSubmit={false}`). On a phone, the keyboard closes so you can see the answer.
- The method menu's `Modal` doesn't use `statusBarTranslucent`. On some Android phones, it moved the menu up over the button by the height of the status bar.
- The Delete question and the saved login have a phone file and a `.web.ts` file, like the icons (see above).
- `KeyboardAvoidingView` only does something on a phone. A browser handles the keyboard by itself.

#### Checking the connection (exercise 3.5)

`expo-network`'s `useNetworkState()` hook keeps track of the connection:

```tsx
const network = useNetworkState();
const offline = network.isConnected === false || network.isInternetReachable === false;
```

`App.tsx` shares `offline` with every button through React context (`OfflineContext` and the `useOffline()` hook), so it doesn't have to be passed through every screen as a prop. When the app is offline, the status bar turns red and says "Offline: buttons are off". The Search and Send button, the list links, the page links, the quick searches, the card buttons and the forms' buttons fade out and stop working, since they all need the internet. Cancel and Log out still work. While the check is still running, `isConnected` is `undefined`, which doesn't count as offline, so the bar doesn't flash red when the app opens.

#### Accessibility

- Roles become real HTML on the web: `role="main"` becomes `<main>`, `role="navigation"` becomes `<nav>`, `role="heading"` with `aria-level` becomes `<h1>` to `<h6>`, `role="article"` becomes `<article>`, and `role="list"` becomes `<ul>`.
- On the web, the first Tab shows a "Skip to main content" link. Each new page moves the focus to its `<h1>`, and a hidden live region reads its name out.
- On the web, the method menu works with the keyboard like a WAI-ARIA menu button: the arrow keys, Home, End, letters, Enter, Space, Escape and Tab. On a phone, screen readers read it as a group of radio buttons.
- Answers, loading messages and the connection status are live regions, so screen readers read them out when they change. iPhones don't have live regions, so the app also calls `AccessibilityInfo.announceForAccessibility` there.
- The open list and page number are marked with `aria-current` on the web and `aria-selected` on phones, because React Native has no `aria-current`.
- Color swatches have labels, like "#FF4500 at 50%", and the text colors were picked to pass WCAG AA contrast.
- Every form field is read out with its label, then its hint or its mistake (with `aria-describedby` and `aria-invalid` on the web, and `accessibilityHint` on phones). Chips are read out as checkboxes, or radio buttons when only one can be picked, and whether they're checked. A message after a save is a live region, so it's read out too.

#### Icons

The search and send icons are two SVG files from [Font Awesome Free](https://fontawesome.com/license/free) (CC BY 4.0), saved in `public/icons/`, instead of a whole icon library. A phone app has no website to load them from, so on phones `require()` builds them into the app. On the web, the site serves them as files. `expo-image` draws them on all three platforms.

### Changes from Expo's blank TypeScript template

The app started as Expo's blank TypeScript template. Changes since then:

- `App.tsx`: replaced the template's one screen with the navigator, the header and the status bar.
- Added `AppStyles.tsx`, `src/`, `public/icons/` and `scripts/web-routes.mjs`.
- `package.json`: added React Navigation (`@react-navigation/native`, `@react-navigation/native-stack`, `react-native-screens` and `react-native-safe-area-context`), `expo-network`, `expo-image`, `expo-linking` and `expo-secure-store`, and the `dev` and `export:web` scripts.
- `app.json`: added the `myapp` link scheme, single-page web output, and the `expo-image` and `expo-secure-store` plugins.
- `app.config.ts`: added, for the `/my-app/` base URL.
- `tsconfig.json`: added the `@/` shortcut for `src/`.
- `AGENTS.md`: the navigation part now describes React Navigation instead of Expo Router.

## Run the Next.js site locally

Requires Node.js 20.9 or newer. From the repo root:

```bash
npm install
npm run dev
```

Then open http://localhost:3000/Deployment-of-Web-Applications/app. The page updates each time you save a file.

| Command         | What it does                         |
| --------------- | ------------------------------------ |
| `npm run dev`   | Start the dev server with hot reload |
| `npm run build` | Build the static site into `out/`    |
| `npm run lint`  | Check the code with ESLint           |

## Run the Jekyll site locally

Requires Ruby 4.0 (see [Install Ruby](#install-ruby-macos) below). From the repo root:

```bash
cd jekyll
bundle install
bundle exec jekyll serve
```

Then open http://localhost:4000. Jekyll rebuilds the site each time you save a file, except `_config.yml`, which needs a server restart. Press `Ctrl+C` to stop.

New posts go in `jekyll/_posts/`, named `YYYY-MM-DD-title.md`, and start like this:

```markdown
---
title: "My post title"
categories: blog
---
```

The first paragraph becomes the post's summary on the home and All Posts pages.

The home page's "open the Next.js site" link returns a 404 here, because `jekyll serve` builds only the Jekyll site. It works on GitHub Pages, where the deploy adds the Next.js site. To work on the Next.js site, run it on its own (see above).

### Install Ruby (macOS)

The Ruby that comes with macOS (2.6) is too old for Jekyll, and installing gems into it fails with `Gem::FilePermissionError`. Don't use `sudo` to get around this. Install a current Ruby with [Homebrew](https://brew.sh) and put it first on your `PATH`:

```bash
brew install ruby
echo 'export PATH="/opt/homebrew/opt/ruby/bin:/opt/homebrew/lib/ruby/gems/4.0.0/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
ruby -v   # should print 4.x, not 2.6
```

The `4.0.0` in the path depends on the Ruby version Homebrew installs. If yours is different, use the gems path that `brew install ruby` prints at the end. On Intel Macs, change `/opt/homebrew` to `/usr/local`.

## Deployment

Every push to `main` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml):

1. **Jekyll** builds `jekyll/` into `jekyll/_site/`, with the base URL set to the repo's Pages path, `/Deployment-of-Web-Applications`, so links and CSS work on github.io.
2. **Next.js** builds the site at the repo root into `out/` as plain HTML, CSS and JavaScript, because `next.config.ts` sets `output: "export"`.
3. `out/` is copied to `jekyll/_site/app/`.
4. **Expo** builds the web version of `my-app/` into `my-app/dist/` with `npm run export:web`, which adds a copy of `index.html` for each list (`colors.html` and so on). `my-app/dist/` is copied to `jekyll/_site/my-app/`.
5. `jekyll/_site/` is published to GitHub Pages.

Heroku also deploys `CRUDAPI/` on every push to `main`. It runs the seed first, which adds the demo accounts if they're missing, gives any pallettes and colors without an owner to `eve` (4.9), and adds the seed's pallettes if `eve` has none. The database address and the login secret are Config Vars on Heroku, so they're never in the repo.

To redeploy the GitHub Pages sites without pushing, open the **Actions** tab, pick **Deploy to GitHub Pages**, and click **Run workflow**.

The repo's Pages source must be set to **GitHub Actions** (Settings → Pages → Build and deployment → Source). GitHub Actions also has to be able to run. If a deploy fails with "account is locked due to a billing issue", update the payment method in your GitHub billing settings and re-run it.

### Things to know

- GitHub Pages serves the site from a path named after the repo, `/Deployment-of-Web-Applications/`, and the path is case-sensitive. Renaming the repo moves the site to a new address, and the old address stops working.
- `basePath` in `next.config.ts` is that path plus `/app`. The deploy workflow passes the path in `PAGES_BASE_PATH`, and the Jekyll build gets it the same way, so both sites follow a rename on their next deploy. `my-app/app.config.ts` does the same with `/my-app`. Builds on your computer use the repo name written in `next.config.ts`, so update it there after a rename.
- `next/link` adds the base path to links automatically, but `next/image` doesn't. For images in `public/`, start `src` with `process.env.BASE_PATH`, as `app/page.tsx` does.
- A static export can't use Next.js features that need a server, such as cookies, redirects, Server Actions or image resizing. See [Unsupported features](https://nextjs.org/docs/app/guides/static-exports#unsupported-features) in the Next.js docs.


- There's no `npm start`. `next start` runs a Next.js server, and this project builds static files only.


- In Jekyll pages and templates, build links with `relative_url`, for example `{{ "/about/" | relative_url }}`, so they include the `/Deployment-of-Web-Applications` prefix. A hardcoded leading `/` breaks on GitHub Pages.


- Don't give any Jekyll page the `/app/` or `/my-app/` path. The Next.js site and the React Native app's web version are copied there.


- The blog's title, menu and footer are set in `jekyll/_config.yml`. The menu is `nav`. The footer shows `author`, `student_number`, `email`, `school_lines`, `course_dates`, `github_username`, `github_username_heading`, `github_links`, `footer_lines` and `course_modules`. Each module's `url` sets where its footer link goes.


- The blog's CSS is `jekyll/assets/css/style.css`, a plain look with the system font, blue links and grey details. The colors are custom properties at the top of the file, and the dark theme swaps their values. The layout is up to 1400px wide, and the footer is three equal columns that stack at 800px and narrower (80% wide, then 90% at 600px and narrower). Change the CSS there, not in `jekyll/_site/`, which every build rewrites.


- Blog posts have `categories: blog` and live at `/posts/<title>/`. The modules are posts with `categories: modules`, dated by the week each module starts, and each one's `permalink` keeps it at `/module-1/` to `/module-4/`. `future: true` in `jekyll/_config.yml` shows posts dated after today.


- The Jekyll build uses Ruby 4.0 and the exact gem versions in `jekyll/Gemfile.lock`. If you add or update a gem, commit the new `jekyll/Gemfile.lock`.
- `node_modules/`, `.next/`, `out/`, `jekyll/_site/` and `.env*` files are listed in `.gitignore`, so they're never committed.


- `AGENTS.md` comes from create-next-app, and `next dev` recreates it if it's deleted, so it stays committed.

## Changes from the create-next-app starter

The Next.js site began as the default `create-next-app` 16.4.6 starter. Changes since then:

- `next.config.ts`: turned on static export, set the base path to `/Deployment-of-Web-Applications/app`, and turned off image optimization, which needs a server.


- `next.config.ts`: turned off `cacheComponents` and `partialPrefetching`. The starter enables them, but they need a server and make a static export fail.


- `app/page.tsx`: added the base path to the image paths so the images load on GitHub Pages.


- `package.json`: removed the `start` script, which can't run with a static export.


- `app/page.tsx` and `app/layout.tsx`: replaced the starter's placeholder heading, text, buttons and page title with this site's own content.


- `eslint.config.mjs`: skips `jekyll/`, which has no JavaScript source.

## Start a new Jekyll site from scratch

The Jekyll site in `jekyll/` started from Jekyll's quick start, then replaced its theme with its own layouts, CSS and JavaScript. To make another one, install Ruby first (see above), then run these commands outside this repo's folder:

```bash
gem install bundler jekyll
jekyll new my-awesome-site
cd my-awesome-site
bundle exec jekyll serve
```

Then open http://localhost:4000.

| Command                      | What it does                                                 |
| ---------------------------- | ------------------------------------------------------------ |
| `gem install bundler jekyll` | Install Jekyll and Bundler (once per computer)               |
| `jekyll new <name>`          | Create a new site in the folder `<name>`                     |
| `bundle exec jekyll serve`   | Build and serve at http://localhost:4000, rebuilding on save |
| `bundle exec jekyll build`   | Build the site into `_site/` without starting a server       |
