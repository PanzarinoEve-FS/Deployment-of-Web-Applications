---
title: "Side Project: My Homepage and Portfolio"
date: 2026-12-07 17:30:00 -0500
categories: blog
---

<figure class="phone-shot">
  <img src="{{ "/assets/images/homepage-mobile.jpg" | relative_url }}" alt="My homepage on a phone. It looks like a gold pixel art phone, with app buttons above and below my photo, name and social media links." width="1080" height="2097">
  <figcaption>My homepage on my phone.</figcaption>
</figure>

My side project is my own homepage and portfolio. You can visit it at:
<https://evepanzarino.com>

Instead of a normal web page, it opens as a pixel art phone.

## The phone

On a small screen, the pixel art phone fills the whole page. It starts on my bio, with my photo and links to my GitHub, YouTube, Instagram and LinkedIn.

The buttons above and below my bio open apps. Anyone can look at the calendar or read the social feed. Other apps, like the messenger, ask you to log in first.

It's the same phone players have in [Arawra](https://arawra.net), my voxel game. If you log in with an Arawra account, the way you set up your apps is saved to it. You can also change the phone's color in the settings. A new visitor gets a black phone, and mine is gold.

## The portfolio

On a computer there's more room, so the phone moves to the left and my portfolio goes next to it. The page switches between the two layouts at 900 pixels wide.

My projects are in the order I made them, because each one grew into the next:

1. **PixelGrid** is a pixel art editor.
2. **PixelGIF** adds animation, one frame at a time.
3. **Arawra** goes 3D, with a voxel game engine and multiplayer worlds.

![My homepage on a computer. The pixel art phone is on the left, and my projects PixelGrid, PixelGIF and Arawra are on the right.]({{ "/assets/images/homepage-desktop.png" | relative_url }})
{: .clear}

The same homepage on a computer, with my projects next to the phone.
{: .caption}

## The contact form is an API

My portfolio also has a Hire Me form, and that form needs an API. When someone presses Send Message, React sends a `POST` request to `/api/contact`. An Express server gets the message and saves it in a MySQL database:

```js
await pool.query(
  'INSERT INTO contact_messages (name, email, message) VALUES (?, ?, ?)',
  [name, email, message],
);
```

The question marks matter. They keep what a visitor types separate from the SQL, so nobody can type a command into the form and have my database run it. That kind of attack is called SQL injection.

The server saves the message before it tries to email me about it. If the email fails, I still have the message.

## Why it needs a server

This blog is a static site. GitHub Pages only sends out files, so it couldn't save a message from a form by itself.

My homepage runs on my own server. nginx sends out the finished React files and passes the API requests to Express, which runs in Docker next to MySQL.
