---
title: "Deploying an API to Heroku and MongoDB Atlas"
date: 2026-12-02 13:00:00 -0500
categories: blog
---

![The Color Pallettes app's Search page running on Heroku, listing pallettes saved in MongoDB Atlas]({{ "/assets/images/crudapi-live-search.png" | relative_url }})

My Color Pallettes app live on Heroku. The Search page asks the app's own API for pallettes, and the API reads them from MongoDB Atlas.
{: .caption}

This week I put my color pallettes CRUD API online. It's the API from my Server-Side Languages class, now part of a MERN app: Express and Mongoose for the API, React (through Next.js) for the pages, and MongoDB for the data. The app runs on Heroku, and the data lives in MongoDB Atlas.

Here's how it went live, and the one mistake that crashed it the first time.

## The plan: one server, two services

- **Heroku** (a PaaS) runs my Node server. One Express server answers everything under `/api` and hands every other request to Next.js, so the page `/pallettes` and the API route `/api/pallettes` never get in each other's way.
- **MongoDB Atlas** (a DaaS) holds the database. Heroku wipes an app's files every time it restarts, so anything I want to keep has to be in the database, not in a file. That's why my users moved out of a `users.json` file and into MongoDB.

## 1. Deploy from GitHub

In the Heroku dashboard's **Deploy** tab I connected the app to my GitHub repo and turned on automatic deploys from `main`. Now every push to `main` builds and releases a new version.

There was a catch: the app lives in a `CRUDAPI/` folder, and Heroku only builds the root of a repo. A monorepo buildpack fixes that. It copies the folder named in the `APP_BASE` config var to the root, then the Node.js buildpack builds it like any other app:

```sh
heroku buildpacks:add -i 1 https://github.com/lstoll/heroku-buildpack-monorepo
heroku config:set APP_BASE=CRUDAPI
```

## 2. Tell Heroku how to build and start

Heroku reads `package.json` to pick the Node version (`"engines": { "node": "24.x" }`) and runs its `build` script. A `Procfile` says what to run after that:

```
release: node dist/server/data/seed.js --if-empty
web: node dist/server.js
```

The `web` line starts the server, which listens on the port Heroku hands it in `PORT`. The `release` line runs before each new version goes live and adds my starter pallettes, but only when the database is empty.

## 3. Keep the secrets out of GitHub

On my computer, the database connection string and the secret that signs login tokens live in `.env.local`, and `.gitignore` keeps every `.env` file out of the repo. On Heroku they're config vars instead:

```sh
heroku config:set JWT_SECRET="$(openssl rand -hex 32)" \
  MONGODB_URI='mongodb+srv://<user>:<password>@<cluster>.mongodb.net/crudapi?retryWrites=true&w=majority'
```

The `/crudapi` part names the database. Without it, Mongoose saves everything in a database called `test`. The quotes matter too, because `?` and `&` mean something to the shell.

## 4. Atlas: the user and the IP list

I made a free Atlas cluster and a database user. Two things tripped me up:

- **The database user has its own password.** It isn't my Atlas login. Until I gave the user a new password, every connection failed with `bad auth : authentication failed`.
- **Atlas only lets in IP addresses on its list.** My first deploy crashed as soon as it started:

  > Could not connect to any servers in your MongoDB Atlas cluster. One common reason is that you're trying to access the database from an IP that isn't whitelisted.

  Atlas had only added my laptop's address. Heroku's addresses change all the time, so I added `0.0.0.0/0` (allow access from anywhere) under **Network Access**. The database user's password still guards the data. After `heroku restart`, the log said `MongoDB connected to the "crudapi" database`, and the app came up.

## 5. Check it from the outside

![The Pallettes page on Heroku, with the list of pallettes and the Create a pallette form]({{ "/assets/images/crudapi-live-pallettes.png" | relative_url }})

The Pallettes page has every CRUD action: a query-string search bar, the Create form, and Edit and × on each pallette.
{: .caption}

- `curl https://<my-app>.herokuapp.com/api` answered `{"message":"Service is up"}`.
- My Postman collections from Server-Side Languages pass against the new server, the same as they did against the old one.
- I created, updated and deleted a pallette and a user through the live API.

## What I took away

- **Deploy a test build early.** The IP list problem showed up in a throwaway build, not on the day the work was due.
- **Read the logs first.** `heroku logs --tail` told me exactly what was wrong every time.
- **Secrets go in config vars, never in the repo.**

The live app: [deployment-of-web-applications-5bcb18db45cd.herokuapp.com](https://deployment-of-web-applications-5bcb18db45cd.herokuapp.com/)
