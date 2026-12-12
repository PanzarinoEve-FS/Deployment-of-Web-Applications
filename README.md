# Deployment-of-Web-Applications

A bare-bones static site built with [Next.js](https://nextjs.org) and served under `/app/`, next to a [Jekyll](https://jekyllrb.com) blog at the main URL. Both are deployed to GitHub Pages. The MERN app in `CRUDAPI/` is deployed to [Heroku](https://www.heroku.com), with its database on [MongoDB Atlas](https://www.mongodb.com/atlas). The React Native demo in `my-app/`, made with [Expo](https://expo.dev), runs on phones in the Expo Go app, and its web version is on GitHub Pages too.

| Apps                  | URLs                                                                     |
| --------------------- | ------------------------------------------------------------------------ |
| **Next.js site**      | https://panzarinoeve-fs.github.io/Deployment-of-Web-Applications/app/    |
| **Jekyll blog**       | https://panzarinoeve-fs.github.io/Deployment-of-Web-Applications/        |
| **MERN app**          | https://deployment-of-web-applications-5bcb18db45cd.herokuapp.com/       |
| **React Native demo** | https://panzarinoeve-fs.github.io/Deployment-of-Web-Applications/my-app/ |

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
| `.github/workflows/deploy.yml` | Builds the blog, the Next.js site and the React Native demo's web version, and deploys them to GitHub Pages on every push |
| `CRUDAPI/src/app/`             | The MERN app's pages (React with Next.js)                         |
| `CRUDAPI/server/`              | The MERN app's API: Express routes, controllers and Mongoose models |
| `CRUDAPI/server.ts`            | Starts one Node server for the API and the pages                  |
| `my-app/App.tsx`               | The React Native demo's screen                                    |
| `my-app/app.config.ts`         | Puts the demo's web version at `/my-app/` on GitHub Pages         |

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
| `/search`    | Send a GET, POST, PUT or DELETE to the API, like in Postman           |
| `/pallettes` | Search, create, edit and delete pallettes                             |
| `/colors`    | Search, create, edit and delete colors                                |
| `/login`, `/register`, `/profile` | Make an account, log in, and edit or delete your account |

| API route                                             | What it does                             |
| ----------------------------------------------------- | ---------------------------------------- |
| `GET /api/pallettes`                                  | Every pallette. Query strings filter, sort, select and page, like `?sort=-name&limit=5` |
| `GET /api/pallettes/:id`                              | One pallette, with its colors            |
| `POST /api/pallettes`                                 | Create a pallette                        |
| `PUT /api/pallettes/:id`                              | Change a pallette                        |
| `DELETE /api/pallettes/:id`                           | Delete a pallette and its colors         |

`/api/colors` and `/api/users` have the same five. Changing or deleting a user needs that user's login.

### Run it locally

Requires Node.js 24 and MongoDB running on your computer. From the repo root:

```bash
cd CRUDAPI
npm install
cp .env.example .env.local
npm run seed
npm run dev
```

Then open http://localhost:3000. The seed adds 7 pallettes, 105 colors and the demo account, `eve` / `password123`.

`npm test` runs the automated tests, which are also from that class. They use their own MongoDB databases and delete them afterwards.

## The React Native demo

`my-app/` is a React Native app made with Expo's blank TypeScript template. To run it, install the [Expo Go](https://expo.dev/go) app on your phone, then from the repo root:

```bash
cd my-app
npm install
npx expo start
```

Scan the QR code with your phone's camera (iPhone) or with Expo Go (Android). Press `w` to open the web version in your browser instead.

| Command                          | What it does                                |
| -------------------------------- | ------------------------------------------- |
| `npx expo start`                 | Start the dev server for phones and the web |
| `npm run lint`                   | Check the code with ESLint                  |
| `npx expo export --platform web` | Build the web version into `dist/`          |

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
4. **Expo** builds the web version of `my-app/` into `my-app/dist/`, which is copied to `jekyll/_site/my-app/`.
5. `jekyll/_site/` is published to GitHub Pages.

Heroku also deploys `CRUDAPI/` on every push to `main`. It runs the seed first, which adds the demo accounts if they're missing, and the pallettes if there aren't any. The database address and the login secret are Config Vars on Heroku, so they're never in the repo.

To redeploy the two sites without pushing, open the **Actions** tab, pick **Deploy to GitHub Pages**, and click **Run workflow**.

The repo's Pages source must be set to **GitHub Actions** (Settings → Pages → Build and deployment → Source). GitHub Actions also has to be able to run. If a deploy fails with "account is locked due to a billing issue", update the payment method in your GitHub billing settings and re-run it.

### Things to know

- GitHub Pages serves the site from a path named after the repo, `/Deployment-of-Web-Applications/`, and the path is case-sensitive. Renaming the repo moves the site to a new address, and the old address stops working.
- `basePath` in `next.config.ts` is that path plus `/app`. The deploy workflow passes the path in `PAGES_BASE_PATH`, and the Jekyll build gets it the same way, so both sites follow a rename on their next deploy. `my-app/app.config.ts` does the same with `/my-app`. Builds on your computer use the repo name written in `next.config.ts`, so update it there after a rename.
- `next/link` adds the base path to links automatically, but `next/image` doesn't. For images in `public/`, start `src` with `process.env.BASE_PATH`, as `app/page.tsx` does.
- A static export can't use Next.js features that need a server, such as cookies, redirects, Server Actions or image resizing. See [Unsupported features](https://nextjs.org/docs/app/guides/static-exports#unsupported-features) in the Next.js docs.


- There's no `npm start`. `next start` runs a Next.js server, and this project builds static files only.


- In Jekyll pages and templates, build links with `relative_url`, for example `{{ "/about/" | relative_url }}`, so they include the `/Deployment-of-Web-Applications` prefix. A hardcoded leading `/` breaks on GitHub Pages.


- Don't give any Jekyll page the `/app/` path. The Next.js site is copied there.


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
