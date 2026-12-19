---
title: "Password Hashing: Why My API Never Saves Your Password"
date: 2026-12-19 13:00:00 -0500
categories: blog
---

![Diagram: password123 goes through bcrypt.hash() and is saved in MongoDB as one 60-character string that starts with $2b$10$. Lines point out its four parts: 2b is the bcrypt version, 10 is the cost (2 to the 10th, or 1,024 rounds), the next 22 characters are the random salt, and the last 31 characters are the hash.]({{ "/assets/images/bcrypt-hash-parts.svg" | relative_url }})

bcrypt turns a password into one string that holds everything needed to check it later. My API saves that string, never the password.
{: .caption}

This week I added accounts to my Color Pallettes API. People can sign up, log in, and change or delete their own account. The first rule of storing accounts is simple: **never save the password itself.** Save a hash of it.

Here's what that means, why a plain hash isn't enough, and how my API does it with bcrypt.

## What a hash is

A hash function turns any text into a scrambled string of a set length. The same input always gives the same output, but it only works one way. There's no "unhash."

That's the difference from encryption. Encrypted data can be decrypted with the right key. A hash can't be turned back into the password, not even by my own server.

So how does the server check a password when you log in? It hashes what you typed and compares that to the saved hash. If they match, the password was right. The server never needs to keep the password, and if someone stole my database, they'd get hashes, not passwords.

## Why a plain hash isn't enough

You could use a fast, well-known hash like SHA-256. Here's `password123` hashed with it:

```
ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f
```

That has two problems:

- **It's always the same.** Everyone whose password is `password123` gets that exact hash. Attackers keep huge lists of common passwords with their hashes already worked out, so a hash like this can be looked up in seconds.
- **It's fast.** SHA-256 is built for speed. On my laptop, Node hashed a password with it in about 3 microseconds, and a graphics card can try billions of guesses a second.

bcrypt fixes both.

## Fix 1: a salt

A salt is a random value, made new for every password and mixed in before hashing. Here's `password123` hashed twice with bcrypt:

```
$2b$10$nPFSMgo6TEjpxYOxZxRnHugi75yGoCZq8kbygV88oRnAmYPGCTK1u
$2b$10$gi4lnFkzDYD2tMwJkHfDh.mp1rjj4waAqe/h2zKkZwXQuDdSMNXcG
```

Same password, completely different hashes. Those lists of worked-out hashes are useless now, and you can't tell that two people have the same password. The salt isn't a secret. It's saved right inside the hash, because the server needs it again at login. The picture at the top shows where.

## Fix 2: slow on purpose

bcrypt has a **cost**. A cost of 10 means 2<sup>10</sup> = 1,024 rounds of work for every hash. On my laptop, one hash at cost 10 took about 150 milliseconds, around 50,000 times longer than SHA-256.

Nobody notices 0.15 seconds when they log in. But an attacker trying a billion guesses at that speed would keep one processor core busy for almost five years. A weak password can still be guessed in the end, but every guess costs real time.

Each step up in cost doubles the time. Cost 12 took about a second, so the cost can go up as computers get faster. The [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) says to use a cost of 10 or more.

## How my API does it

My User model (Mongoose) hashes the password right before a user is saved, in a `pre('save')` hook:

```ts
userSchema.pre('save', async function () {
    if (this.isNew || this.isModified('password')) {
        // Run the hashing and salting.
        this.password = await hashPassword(this.password);
    }
    // Otherwise, skip the hashing and salting.
});
```

`hashPassword` makes the salt, then the hash:

```ts
const SALT_ROUNDS = 10;

export const hashPassword = async (password: string): Promise<string> => {
    const salt = await bcrypt.genSalt(SALT_ROUNDS);
    return bcrypt.hash(password, salt);
};
```

When someone logs in, Passport finds the user and checks the password with `bcrypt.compare(password, savedHash)`. bcrypt reads the salt and cost out of the saved hash, hashes the typed password the same way, and checks that the two match. If they do, my API sends back a login token (a JWT). If they don't, it answers 401.

The hash never leaves the server, either. The password field has `select: false`, so queries leave it out unless they ask for it, and the model's `toJSON` deletes it from every response.

## Things that tripped me up

- **The `isModified` check matters.** Without it, saving a user for any reason, like a new email, would hash the hash again, and that person could never log in again.
- **Some Mongoose updates skip the hook.** `findOneAndUpdate`, `updateOne` and `insertMany` don't run `pre('save')`. When I moved the hashing into the model, my update code still used `findOneAndUpdate`, so a new password would have been saved as plain text. Now it finds the user, sets the new values and calls `save()`.
- **The class example's package is retired.** It used `bcrypt-nodejs`, but npm says that package is no longer maintained and to use `bcrypt` or `bcryptjs` instead. I used `bcrypt`. Mongoose 9 also doesn't pass `next` to hooks anymore, so my hook is an `async` function.
- **bcrypt only reads the first 72 bytes.** Anything past that doesn't change the hash.
- **Old passwords still work.** My first version hashed with scrypt, which is built into Node. The next time one of those users logs in, my API swaps the old hash for a bcrypt one. Logging in is the only time it can, because that's the only time the server sees the real password.

## What I took away

- **Never save a password, only a hash.** Then a stolen database doesn't hand over anyone's password.
- **Use a slow, salted hash like bcrypt.** Fast hashes like SHA-256 are the wrong tool for passwords.
- **Check every way data gets saved.** A hook only protects the saves that run it.

The code: [CRUDAPI/server/models/User.ts](https://github.com/PanzarinoEve-FS/Deployment-of-Web-Applications/blob/main/CRUDAPI/server/models/User.ts)
