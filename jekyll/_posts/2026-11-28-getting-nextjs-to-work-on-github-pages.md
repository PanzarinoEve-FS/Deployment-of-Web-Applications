---
title: "Getting Next.js to work on GitHub Pages"
date: 2026-11-28 15:00:00 -0500
categories: blog
---

For my static site assignment I am serving Next.js 16 on GitHub Pages. You can view a static version of the Next.js site at:
<https://panzarinoeve-fs.github.io/Deployment-of-Web-Applications/app/>

GitHub Pages only serves files, so there's no server for Next.js to run on. 
Next.js can still produce a site that Pages can host, but the default starter needed a few changes first.

## Turn on static export

In `next.config.ts`, `output: "export"` makes `next build` write plain HTML, CSS and JavaScript into an `out/` folder instead of a server app:

```ts
const nextConfig = {
  output: "export",
  basePath: "/Deployment-of-Web-Applications/app",
  images: { unoptimized: true },
};
```

## Set the base path

My site isn't at the root of a domain. It's served from a sub-path, so every link and file needs that prefix. `basePath` adds it to links made with `next/link` and to the built JavaScript and CSS. One surprise: `next/image` doesn't add it to an image's `src`, so I had to add it to my image paths myself.

## Turn off image optimization

Normally `next/image` resizes images on a server when someone requests them. Without a server that can't happen, so `images: { unoptimized: true }` serves images as they are.

## The new starter's settings broke the build

The newest `create-next-app` starter turns on two newer features, `cacheComponents` and `partialPrefetching`. My first static build failed with:

```text
Error: Invariant: PPR cannot be enabled in export mode
```

Both features need a running server, so I turned them off. The starter is newer than most tutorials, and the answer was in the docs that ship inside the `next` package itself.

## What I took away

- "Static" means every page is built ahead of time. Anything that needs a server when someone visits, like cookies, redirects or image resizing, is off the table.
- Hosting under a sub-path affects every URL, so after deploying it's worth checking every link and image, not just the home page.
- There's no `npm start` for a static export. `next start` runs a server, and there isn't one.
