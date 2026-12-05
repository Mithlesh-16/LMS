// Import into an existing MERN LMS. Dry-run is the default; --apply writes only to an explicitly selected development database.
import { readFile, access } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import { randomBytes } from "node:crypto";

const here = path.dirname(fileURLToPath(import.meta.url));
const server = path.dirname(here);
const flag = new Set(process.argv.slice(2));
const courses = JSON.parse(await readFile(path.join(here, "courses.json"), "utf8"));
const users = JSON.parse(await readFile(path.join(here, "users.json"), "utf8"));
const doCourses = !flag.has("--users-only");
const doUsers = !flag.has("--courses-only");

if (flag.has("--users-only") && flag.has("--courses-only")) {
    throw Error("Choose only one of --users-only or --courses-only.");
}

for (const course of courses) {
    if (course.title.length < 8 || course.title.length > 60 ||
        course.description.length < 8 || course.description.length > 200) {
        throw Error("Course violates the shared schema: " + course.title);
    }
    await access(path.join(here, course.thumbnailFile));
    for (const lec of course.lectures) await access(path.join(here, lec.videoFile));
}
for (const usr of users) await access(path.join(here, usr.avatarFile));

console.log(`Checked ${courses.length} courses, ${courses.reduce((sum,c) => sum + c.lectures.length,0)} videos and ${users.length} users.`);
if (!flag.has("--apply")) {
    console.log("Dry run only. No connection or database writes. See README.md.");
    process.exit(0);
}

const { default: dotenv } = await import("dotenv");
dotenv.config({ path: path.join(server, ".env") });
const uri = process.env.SEED_DB_URI;
if (!uri) throw Error("Set SEED_DB_URI to a dedicated development database before running --apply.");

const target = new URL(uri);
const db = target.pathname.replace(/^\//, "");

if (
    db !== "learning_mgmt_system" ||
    !["localhost", "127.0.0.1"].includes(target.hostname)
) {
    throw Error("Invalid database selected for seeding.");
}

const { default: mongoose } = await import("mongoose");
const { default: cloudinary } = await import("cloudinary");
const cloud = cloudinary.v2;
const cloudName = process.env.CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUDINARY_API_SECRET;
if (cloudName && apiKey && apiSecret) {
    cloud.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true });
}
const cfg = cloud.config();
if (!cfg.cloud_name || !cfg.api_key || !cfg.api_secret) {
    throw Error("Cloudinary configuration is missing. Check the CLOUDINARY_* variables in README.md.");
}

// Use the project's models and save middleware, rather than writing raw documents.
const Course = doCourses
    ? (await import(pathToFileURL(path.join(server, "models", "course.model.js")).href)).default
    : null;
const User = doUsers
    ? (await import(pathToFileURL(path.join(server, "models", "user.model.js")).href)).default
    : null;

if (doUsers && !flag.has("--confirm-user-hashing")) {
    throw Error("Read the password hashing note in README.md. Then add --confirm-user-hashing or use --courses-only.");
}

const pwd = process.env.SEED_USER_PASSWORD || randomBytes(24).toString("base64url");
if (pwd.length < 12) throw Error("Use a disposable local password with at least 12 characters.");

async function asset(rel, type, publicId) {
    const result = await cloud.uploader.upload(path.join(here, rel), {
        resource_type: type,
        public_id: "lms-starter-pack/" + publicId,
        overwrite: false
    });
    if (!result.public_id || !result.secure_url) throw Error("Cloudinary returned incomplete data for " + rel);
    return { public_id: result.public_id, secure_url: result.secure_url };
}

try {
    await mongoose.connect(uri);
    console.log("Connected to development DB:", mongoose.connection.name);

    if (doCourses) {
        for (const c of courses) {
            // Only create a missing course; never replace or delete existing records.
            if (await Course.exists({ title: c.title })) {
                console.log("SKIP existing course:", c.title);
                continue;
            }
            const [thumbnail, lectures] = await Promise.all([
                asset(c.thumbnailFile, "image", "thumbnails/" + c.slug),
                Promise.all(c.lectures.map(async (lec, idx) => ({
                    title: lec.title,
                    description: lec.description,
                    lecture: await asset(lec.videoFile, "video", "videos/" + c.slug + "-" + (idx + 1))
                })))
            ]);
            await Course.create({
                title: c.title,
                description: c.description,
                category: c.category,
                createdBy: c.createdBy,
                thumbnail,
                lectures,
                numberOfLectures: lectures.length
            });
            console.log("CREATED course:", c.title, "(" + lectures.length + " lectures)");
        }
    }

    if (doUsers) {
        for (const usr of users) {
            if (await User.exists({ email: usr.email })) {
                console.log("SKIP existing user:", usr.email);
                continue;
            }
            const avatar = await asset(usr.avatarFile, "image", "avatars/" + path.basename(usr.avatarFile, ".png"));
            // Your existing pre-save password-hashing hook must handle this password.
            // Deliberately leave subscriptions to the model defaults. No payment activity is fabricated.
            await User.create({
                fullName: usr.fullName,
                email: usr.email,
                password: pwd,
                role: usr.role,
                avatar
            });
            console.log("CREATED user:", usr.email);
        }
        console.log("User records created. Use SEED_USER_PASSWORD for local login if you supplied it.");
    }
    console.log("Done. Refresh the admin dashboard.");
} catch (err) {
    console.error("Seed failed:", err.message);
    console.error("Previously created records are retained; resolve the issue and rerun to skip them.");
    process.exitCode = 1;
} finally {
    await mongoose.disconnect();
}
