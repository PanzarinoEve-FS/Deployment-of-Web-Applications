---
title: "Three reasons my GitHub Pages site showed a 404"
date: 2026-11-28 12:00:00 -0500
categories: blog
---

This week I saw GitHub's 404 page more often than I'd like. Each time the cause was different, and none of them was a bug in my code.

GitHub Pages actually has two different 404 pages, and telling them apart helps:

- **"There isn't a GitHub Pages site here"** means nothing is published at that address at all.
- **"File not found"** means the site exists, but not the page you asked for.

## 1. The deploy never ran

My site is built and published by a GitHub Actions workflow on every push. After my first push, the workflow failed within seconds, and the run's summary said why: *"The job was not started because your account is locked due to a billing issue."* A failed payment had locked my account, and a locked account can't run Actions at all, not even for a free public repo. No build meant no site.

Updating my payment method unlocked the account, and re-running the workflow from the **Actions** tab published the site.

## 2. My change was only on my computer

Later I moved part of the site to a new `/app/` address, opened it, and got "File not found". The change worked on my computer, but I hadn't pushed it yet. The live site only changes after a push to `main` and a successful deploy.

## 3. I renamed the repo

A project site's address includes the repo name, and that part is case-sensitive. When I renamed `DEPLOYMENT-OF-WEB-APPLICATIONS` to `Deployment-of-Web-Applications`, the site moved to the new address, and the old one started returning 404. GitHub doesn't redirect it.

The copy at the new address was also still the old build, so its links and stylesheet pointed at the old path, and the page loaded without any styling. Rebuilding fixed it. To keep a rename from breaking things again, my workflow now gets the path from the `configure-pages` step instead of having it typed into my config:

{% raw %}
```yaml
- name: Set up Pages
  id: pages
  uses: actions/configure-pages@v6

- name: Build Jekyll site
  run: bundle exec jekyll build --baseurl "${{ steps.pages.outputs.base_path }}"
```
{% endraw %}

## What I took away

When a Pages site shows a 404, check three things before touching any code: did the deploy run, has the change been pushed, and is this the right address?
