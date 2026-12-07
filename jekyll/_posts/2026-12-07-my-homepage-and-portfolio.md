---
title: "Side Project: My Homepage and Portfolio"
date: 2026-12-07 17:30:00 -0500
categories: blog
---

<figure class="phone-shot">
  <img src="{{ "/assets/images/homepage-mobile.jpg" | relative_url }}" alt="My homepage on a phone. The page is a yellow pixel art phone. Its screen shows my photo, name and social media links, with app buttons above and below." width="1080" height="2097">
  <figcaption>My homepage on my phone.</figcaption>
</figure>

My side project is my own homepage and portfolio. You can visit it at:
<https://evepanzarino.com>

Instead of a normal web page, it opens as a pixel art phone.

## The phone

On a small screen, the pixel art phone fills the whole page. It starts on my bio, with my photo and links to my GitHub, YouTube, Instagram and LinkedIn.

The buttons above and below my bio open apps. Anyone can open Social and read the posts. Others, like Messenger, ask you to log in first.

It's the same phone that players have in [Arawra](https://arawra.net), my 3D game. If you log in with your Arawra account, the apps on your phone are saved to that account. You can also change the phone's color in Settings. A new visitor's phone is black, and mine is yellow.

## The portfolio

On screens wider than 900 pixels, the phone moves to the left and my portfolio goes next to it. The portfolio has a Hire Me form, then my projects in the order I made them:

1. **PixelGrid** is a pixel art editor.
2. **PixelGIF** lets you animate pixel art, one frame at a time.
3. **Arawra** is a game engine with 3D worlds made of voxels. A voxel is like a 3D pixel.

![My homepage on a computer. The pixel art phone is on the left, and cards for my projects PixelGrid, PixelGIF and Arawra are on the right.]({{ "/assets/images/homepage-desktop.png" | relative_url }})
{: .clear}

The same homepage on a computer, with my projects next to the phone. This picture was taken logged out, so the phone is black.
{: .caption}

## The contact form needs an API

When someone fills out the Hire Me form and presses Send Message, React sends the message to my server in a `POST` request to `/api/contact`. An Express server gets it and saves it in a MySQL database:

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

My homepage runs on my own server, so it can do both. A program called nginx sends out the homepage's files. It passes anything for the API to Express, which runs in a Docker container next to the database.
