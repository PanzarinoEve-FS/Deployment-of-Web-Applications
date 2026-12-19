// Vitest tests for the users CRUD functions in server/services/userService.ts,
// and the rules in the User model (server/models/User.ts).
import bcrypt from "bcrypt"
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest"
import Counter from "../models/Counter"
import User from "../models/User"
import {
    createUser,
    deleteUser,
    findTakenField,
    findUserForLogin,
    getUserById,
    getUsers,
    replacePasswordHash,
    updateUser,
} from "../services/userService"
import { resetUsers, savedUsers, startDatabase, stopDatabase } from "./helpers/testDatabase"

// resetUsers() puts these straight into the database (insertMany() doesn't run
// the model's pre-save hook), so their passwords are made up hashes.
const seed = [
    { id: 1, fname: "Steve", lname: "Smith", email: "steve@example.com", username: "steve", password: "salt1:hash1" },
    { id: 2, fname: "Bob", lname: "Jones", email: "bob@example.com", username: "bob", password: "salt2:hash2" },
]
// createUser() saves with the User model, which hashes the password.
const ada = { fname: "Ada", lname: "Lovelace", email: "ada@example.com", username: "ada", password: "password123" }

// A bcrypt hash with a cost of 10.
const BCRYPT_HASH = /^\$2b\$10\$[./A-Za-z0-9]{53}$/

// What the functions hand back: the same user with dates, and without the password.
const handedBack = (user: object) => ({ ...user, password: undefined, created_at: expect.any(Date), updated_at: expect.any(Date) })
const steve = handedBack(seed[0])
const bob = handedBack(seed[1])

beforeAll(() => startDatabase("users"))
afterAll(() => stopDatabase())
beforeEach(() => resetUsers(seed))

describe("Testing the users CRUD functions", () => {

    describe("getUsers", () => {

        test("should return every user in the database, without their passwords", async () => {
            const users = await getUsers()

            expect(users).toEqual([steve, bob])
            users.forEach((user) => expect(user).not.toHaveProperty("password"))
        })

        test("should return an empty array when there are no users", async () => {
            await resetUsers([])
            expect(await getUsers()).toEqual([])
        })
    })

    describe("getUserById", () => {

        test("should return the user with that ID, without the password", async () => {
            expect(await getUserById(2)).toEqual(bob)
        })

        test("should find the user when the ID is a string from the URL", async () => {
            expect(await getUserById("1")).toEqual(steve)
        })

        test("should return undefined when no user has that ID", async () => {
            expect(await getUserById(99)).toBeUndefined()
            expect(await getUserById("0x1")).toBeUndefined()
        })
    })

    describe("createUser", () => {

        test("should save the new user with a bcrypt hash of the password, and return it without the password", async () => {
            const user = await createUser(ada)

            expect(user).toEqual(handedBack({ id: 3, ...ada }))
            expect(user).not.toHaveProperty("password")

            const saved = (await savedUsers())[2]
            expect(saved).toMatchObject({ id: 3, fname: "Ada", lname: "Lovelace", email: "ada@example.com", username: "ada" })
            expect(saved.password).toMatch(BCRYPT_HASH)
            expect(await bcrypt.compare("password123", saved.password)).toBe(true)
        })

        test("should give each new user a unique ID", async () => {
            const first = await createUser(ada)
            const second = await createUser({ ...ada, username: "carol", email: "carol@example.com" })

            expect(first.id).toBe(3)
            expect(second.id).toBe(4)
        })

        test("the first user ever gets ID 1", async () => {
            await resetUsers([])
            await Counter.deleteMany()

            expect((await createUser(ada)).id).toBe(1)
        })
    })

    describe("updateUser", () => {

        test("should change only the fields given and save them", async () => {
            const changes = { lname: "Rogers", email: "steve.rogers@example.com" }

            expect(await updateUser(1, changes)).toEqual({ ...steve, ...changes })
            expect(await savedUsers()).toMatchObject([{ ...seed[0], ...changes }, seed[1]])
        })

        test("should save a new password as a bcrypt hash, without handing it back", async () => {
            expect(await updateUser("2", { password: "new-password" })).toEqual(bob)

            const saved = (await savedUsers())[1].password
            expect(saved).toMatch(BCRYPT_HASH)
            expect(await bcrypt.compare("new-password", saved)).toBe(true)
        })

        test("should leave the saved hash alone when the password isn't one of the changes", async () => {
            await updateUser(1, { lname: "Rogers" })

            expect((await savedUsers())[0].password).toBe("salt1:hash1")
        })

        test("should return undefined when the user is deleted after it's found", async () => {
            const found = await User.findOne({ id: 2 })
            await deleteUser(2)
            const findOne = vi.spyOn(User, "findOne").mockResolvedValueOnce(found)

            expect(await updateUser(2, { fname: "Robert" })).toBeUndefined()
            findOne.mockRestore()
        })

        test("should return undefined and not save anything when no user has that ID", async () => {
            expect(await updateUser(99, { fname: "Nobody" })).toBeUndefined()
            expect(await savedUsers()).toMatchObject(seed)
        })

        test("should check the model's rules too, and not save a bad email", async () => {
            await expect(updateUser(1, { email: "not an email" })).rejects.toThrow("email must be a valid email address")
            expect(await savedUsers()).toMatchObject(seed)
        })
    })

    describe("replacePasswordHash", () => {

        test("should swap the hash while the old one is still saved, without changing updated_at", async () => {
            const before = (await savedUsers())[0]

            expect(await replacePasswordHash(1, "salt1:hash1", "new-hash")).toBe(true)

            const after = (await savedUsers())[0]
            expect(after.password).toBe("new-hash")
            expect(after.updated_at).toEqual(before.updated_at)
        })

        test("should keep a password that was changed in the meantime", async () => {
            await updateUser(1, { password: "changed-password" })
            const changed = (await savedUsers())[0].password

            expect(await replacePasswordHash(1, "salt1:hash1", "new-hash")).toBe(false)
            expect((await savedUsers())[0].password).toBe(changed)
        })
    })

    describe("deleteUser", () => {

        test("should take the user out and return them without the password", async () => {
            expect(await deleteUser("2")).toEqual(bob)
            expect(await savedUsers()).toMatchObject([seed[0]])
        })

        test("a deleted user is gone from every read, and can't be updated or deleted again", async () => {
            await deleteUser(2)

            expect(await getUsers()).toEqual([steve])
            expect(await getUserById(2)).toBeUndefined()
            expect(await findUserForLogin("bob")).toBeUndefined()
            expect(await updateUser(2, { fname: "Robert" })).toBeUndefined()
            expect(await deleteUser(2)).toBeUndefined()
        })

        test("a deleted user's id is never given to a new user", async () => {
            await deleteUser(2)

            expect((await createUser(ada)).id).toBe(3)
        })

        test("a deleted user's username and email can be used again", async () => {
            await deleteUser(2)

            expect(await findTakenField({ username: "bob", email: "bob@example.com" })).toBeUndefined()
        })

        test("should return undefined and not delete anyone when no user has that ID", async () => {
            expect(await deleteUser(99)).toBeUndefined()
            expect(await savedUsers()).toMatchObject(seed)
        })
    })

    describe("findUserForLogin", () => {

        test("should find a user by username or email, in any case, with the password hash", async () => {
            expect(await findUserForLogin("STEVE")).toMatchObject(seed[0])
            expect(await findUserForLogin("Bob@Example.com")).toMatchObject(seed[1])
        })

        test("should return undefined when no user has that username or email", async () => {
            expect(await findUserForLogin("nobody")).toBeUndefined()
        })
    })

    describe("findTakenField", () => {

        test("should say which field another user already has, in any case", async () => {
            expect(await findTakenField({ username: "Steve", email: "new@example.com" })).toBe("username")
            expect(await findTakenField({ username: "newname", email: "BOB@example.com" })).toBe("email")
        })

        test("should return undefined when the username and email are free", async () => {
            expect(await findTakenField({ username: "ada", email: "ada@example.com" })).toBeUndefined()
        })

        test("should leave out the user being updated, so keeping your own username is fine", async () => {
            expect(await findTakenField({ username: "steve" }, "1")).toBeUndefined()
            expect(await findTakenField({ username: "steve" }, "2")).toBe("username")
        })
    })
})

describe("The User model", () => {

    const user = { id: 9, fname: "Ada", lname: "Lovelace", username: "ada", password: "salt:hash" }

    test("an email has to match /^\\S+@\\S+\\.\\S+$/", async () => {
        for (const email of ["ada@example.com", "ada.lovelace@mail.example.org"]) {
            await expect(new User({ ...user, email }).validate()).resolves.toBeUndefined()
        }
        for (const email of ["ada", "ada@example", "@example.com", "ada @example.com"]) {
            await expect(new User({ ...user, email }).validate()).rejects.toThrow("email: email must be a valid email address, like ada@example.com")
        }
    })

    test("saving hashes a new or changed password, and skips one that didn't change", async () => {
        const doc = await new User({ ...user, email: "ada@example.com", password: "password123" }).save()
        const first = doc.password
        expect(first).toMatch(BCRYPT_HASH)
        expect(await bcrypt.compare("password123", first)).toBe(true)

        // Changing another field doesn't hash the hash again.
        doc.lname = "King"
        await doc.save()
        expect(doc.password).toBe(first)

        doc.password = "new-password"
        await doc.save()
        expect(await bcrypt.compare("new-password", doc.password)).toBe(true)
    })

    test("a user turned into JSON never has the password", () => {
        const json = JSON.parse(JSON.stringify(new User({ ...user, email: "ada@example.com" })))

        expect(json.username).toBe("ada")
        expect(json).not.toHaveProperty("password")
    })
})
