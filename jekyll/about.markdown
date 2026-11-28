---
layout: page
title: About
permalink: /about/
---

This blog is where I write about what I'm learning in Deployment of Web Applications, part of the Web Development Bachelor's program at Full Sail University. Posts cover the tools I use and the problems I run into while getting sites online.

## How this site is built

- **Content:** each post is a Markdown file in `jekyll/_posts/`.
- **Pages:** [Jekyll](https://jekyllrb.com) turns the posts into HTML using layouts I wrote myself, with no theme.
- **Styling:** my own CSS, with a light and a dark theme.
- **JavaScript:** a light/dark switch in the header, and search and filters on the [All Posts]({{ "/posts/" | relative_url }}) page.
- **Hosting:** GitHub Actions builds the site on every push to `main` and publishes it to GitHub Pages.

The code is on [GitHub](https://github.com/PanzarinoEve-FS/Deployment-of-Web-Applications).
