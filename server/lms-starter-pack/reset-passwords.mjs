import mongoose from "mongoose";
import dotenv from "dotenv";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

dotenv.config({
    path: fileURLToPath(new URL("../.env", import.meta.url))
});

const { default: User } = await import("../models/user.model.js");

const seedUsers = JSON.parse(
    await readFile(new URL("./users.json", import.meta.url), "utf8")
);

const password = process.env.SEED_USER_PASSWORD;

if (!password) {
    throw new Error("Set a disposable password of at least 12 characters");
}

try {
    await mongoose.connect(
        "mongodb://127.0.0.1:27017/learning_mgmt_system"
    );

    // Select only the users supplied in the starter pack
    const emails = seedUsers.map(user => user.email);

    const users = await User.find({
        email: { $in: emails },
        role: "USER"
    }).select("+password");

    for (const user of users) {
        user.password = password;

        // Triggers existing password hashing middleware
        await user.save();

        console.log("Password updated:", user.email);
    }

    console.log(`Successfully updated ${users.length} users`);

} catch (e) {
    console.error(e.message);

} finally {
    await mongoose.disconnect();
}