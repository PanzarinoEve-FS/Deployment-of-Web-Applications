// Seed: puts the pallettes in pallettes.json, the colors in colors.json and the demo
// accounts in users.json into MongoDB.
// Run with `npm run seed`, or `node dist/server/data/seed.js` after `npm run build`.
// It uses the database in .env.local (MONGODB_URI), or Heroku's Config Vars.
//
// The pallettes and colors are lists of notes, so the seed turns them into what the app saves:
// - hexcodes is one comma string, so it's split into a list, and NumberofColors counts it
// - each color says its pallette's name, so the seed puts that pallette's _id there instead
//
// Every pallette and color belongs to a user (4.9). The seeded ones belong to the
// first demo account in users.json (eve), so log in as eve to see them.
//
// A pallette eve already has (same name) is skipped, with its colors,
// so running the seed again doesn't add anything twice.
//
// --if-empty (npm run seed -- --if-empty) only adds the pallettes when eve has none yet.
// Heroku runs it that way before every release (see the Procfile), so the pallettes
// are added once, and a pallette someone deleted doesn't come back on the next deploy.
// A demo account does come back, because the Login page says to log in with it. If eve
// was deleted (which deletes her pallettes and colors too), her pallettes come back with her.
//
// Before 4.9 the pallettes and colors had no owner, and two pallettes couldn't share
// a name. Every run updates a database from back then (see updateIndexes and
// giveOldDataTo), also with --if-empty.
import '../env';

import mongoose from 'mongoose';
import connectDB from '../config/db';
import Pallette from '../models/Pallette';
import Color from '../models/Color';
import User, { CASE_INSENSITIVE } from '../models/User';
import { createUser, findTakenField } from '../services/userService';
import palletteData from './pallettes.json';
import colorData from './colors.json';
import userData from './users.json';

// A pallette in pallettes.json: hexcodes is one string, like "#FF0000, #FFFFFF".
type SeedPallette = { name: string; Description: string; colorTypes: string; hexcodes: string };
// A color in colors.json: pallette is the name of its pallette.
type SeedColor = { name: string; colorType: string | string[]; hexcode: string; opacity: number; pallette: string };

// The password for the demo accounts. It's no secret: the Login page shows it.
const DEMO_PASSWORD = 'password123';

// --if-empty: don't add pallettes to a database that already has some.
const ifEmpty = process.argv.includes('--if-empty');

// The demo accounts, when no one has that username or email yet.
const seedUsers = async () => {
    for (const user of userData) {
        if (await findTakenField(user)) {
            console.log(`Skipped ${user.username}: that account is already in the database`);
            continue;
        }
        // The User model hashes the password as it's saved.
        await createUser({ ...user, password: DEMO_PASSWORD });
        console.log(`Added the demo account ${user.username}`);
    }
};

// The demo account that owns the seeded pallettes and colors (eve): its user id, or
// undefined when it isn't in the database (seedUsers skips it when someone else
// already has its username or email).
const findOwner = async (): Promise<number | undefined> => {
    const { username } = userData[0];
    const owner = await User.findOne({ username }).collation(CASE_INSENSITIVE).lean();
    return owner?.id;
};

// A database from before 4.9, part 1: its pallette names were unique across everyone
// (the name_1 index). Now each user can use a name once, so that index goes and the
// { name, user } one is made. Running it again changes nothing.
const updateIndexes = async () => {
    // The collection isn't there yet in a new database, so there's no index to drop.
    const collections = await mongoose.connection.db?.listCollections({ name: Pallette.collection.collectionName }).toArray();
    if (collections?.length && await Pallette.collection.indexExists('name_1')) {
        await Pallette.collection.dropIndex('name_1');
        console.log('Dropped the old index that made pallette names unique across all users');
    }
    // The indexes in the models (like { name, user }), when they aren't there yet.
    await Promise.all([Pallette.createIndexes(), Color.createIndexes()]);
};

// A database from before 4.9, part 2: its pallettes and colors have no owner, so they
// go to the demo account. Running it again changes nothing.
const giveOldDataTo = async (owner: number) => {
    const noOwner = { user: { $exists: false } };
    const [pallettes, colors] = await Promise.all([
        Pallette.updateMany(noOwner, { $set: { user: owner } }),
        Color.updateMany(noOwner, { $set: { user: owner } }),
    ]);
    if (pallettes.modifiedCount || colors.modifiedCount) {
        const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
        console.log(`Gave ${count(pallettes.modifiedCount, 'pallette')} and ${count(colors.modifiedCount, 'color')} with no owner to ${userData[0].username}`);
    }
};

const seed = async () => {
    const pallettes: SeedPallette[] = palletteData;
    const colors: SeedColor[] = colorData;

    // A color whose pallette isn't in pallettes.json would never be added.
    for (const color of colors) {
        if (!pallettes.some((pallette) => pallette.name === color.pallette)) {
            throw new Error(`${color.name} is in "${color.pallette}", which isn't in pallettes.json`);
        }
    }

    await connectDB();
    await seedUsers();
    await updateIndexes();

    const owner = await findOwner();
    // Without the demo account, nobody can own the seeded pallettes. That's no reason to
    // stop a release on Heroku, so the seed ends here without an error.
    if (owner === undefined) {
        console.log(`Skipped the pallettes: the demo account ${userData[0].username} isn't in the database to own them`);
        return;
    }
    await giveOldDataTo(owner);

    if (ifEmpty && await Pallette.exists({ user: owner })) {
        console.log(`Skipped the pallettes: ${userData[0].username} already has some (--if-empty)`);
        return;
    }

    for (const { name, Description, colorTypes, hexcodes } of pallettes) {
        if (await Pallette.exists({ name, user: owner })) {
            console.log(`Skipped ${name}: ${userData[0].username} already has it`);
            continue;
        }

        // "#FF0000, #FFFFFF" -> ["#FF0000", "#FFFFFF"]
        const hexcodeList = hexcodes.split(',').map((code) => code.trim()).filter(Boolean);
        const pallette = await Pallette.create({
            name,
            Description,
            colorTypes,
            hexcodes: hexcodeList,
            NumberofColors: hexcodeList.length,
            user: owner,
        });

        // This pallette's colors, with its _id in place of its name.
        const palletteColors = colors
            .filter((color) => color.pallette === name)
            .map((color) => ({
                name: color.name,
                colorType: color.colorType,
                hexcode: color.hexcode,
                opacity: color.opacity,
                pallette: pallette._id,
                user: owner,
            }));

        try {
            await Color.insertMany(palletteColors);
        } catch (error) {
            // Don't leave half a pallette behind, so the seed can run again after a fix.
            await Color.deleteMany({ pallette: pallette._id });
            await Pallette.deleteOne({ _id: pallette._id });
            throw error;
        }
        console.log(`Added ${name} with ${palletteColors.length} colors`);
    }
};

seed()
    .catch((error: unknown) => {
        console.error('Seed failed:', error instanceof Error ? error.message : error);
        process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
