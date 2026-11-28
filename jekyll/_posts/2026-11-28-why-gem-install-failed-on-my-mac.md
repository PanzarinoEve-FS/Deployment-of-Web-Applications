---
title: "Why gem install failed on my Mac"
date: 2026-11-28 09:00:00 -0500
categories: blog
---

The Jekyll quick start is four commands. The very first one, `gem install bundler jekyll`, failed on my Mac:

```text
ERROR:  While executing gem ... (Gem::FilePermissionError)
    You don't have write permissions for the /Library/Ruby/Gems/2.6.0 directory.
```

## What was going on

macOS ships with its own copy of Ruby, but it's version 2.6, and it belongs to the operating system. Its gem folder is owned by the administrator account, so I couldn't install anything into it. Even if I could, Jekyll 4 needs a newer Ruby than 2.6.

The quick fix people suggest online is `sudo gem install`, which forces the install with admin rights. I learned that's a bad idea, because it changes files macOS itself depends on.

## The fix

Install a separate, current Ruby with Homebrew, then put it first on the `PATH` so the terminal finds it before the system one:

```bash
brew install ruby
echo 'export PATH="/opt/homebrew/opt/ruby/bin:/opt/homebrew/lib/ruby/gems/4.0.0/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
ruby -v
```

Once `ruby -v` printed 4.0 instead of 2.6, the quick start worked:

```bash
gem install bundler jekyll
jekyll new my-awesome-site
cd my-awesome-site
bundle exec jekyll serve
```

## What I took away

- A permissions error isn't always fixed with more permissions. The real problem here was that I was using the wrong Ruby.
- `which ruby` and `ruby -v` are the first two commands to run when Ruby tools act strange.
- The order of folders in `PATH` decides which copy of a program runs when more than one is installed.
