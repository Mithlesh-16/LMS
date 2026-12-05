# LMS starter content pack

A ready-made set of **six courses, eighteen 16-second educational MP4s, six thumbnails, and sixteen fictional student profiles**. The course descriptions, names, profile descriptions, thumbnail graphics, and videos are original sample content. The avatars are original illustrated profile pictures, not photos of real people. The videos are silent micro-lessons with a concept slide, a worked example, and a takeaway. There are no external media links or watermarks.

## Option A — Use your existing admin interface (no setup)

1. Open `courses.json` or `course-catalog.csv` to copy a course title, description, category and instructor.
2. In Create Course, select the matching PNG from `thumbnails/`. All titles and descriptions satisfy the Mongoose length limits you shared.
3. Open that course, choose Add Lecture, enter the lecture title and description, and upload the matching MP4 from `videos/`.
4. Use `users.json` to populate fictional student names and example.com emails. Register users through your normal sign-up flow, and select the corresponding avatar PNG when your app permits it. If your app does not accept profile bios or cities, omit those fields.

The sample clip files are intentionally brief: they test the entire upload, Cloudinary delivery, database storage, navigation and playback flow without long uploads.

## Option B — Bulk-create the records (for your development database only)

The seed script uses your existing `Course` and `User` Mongoose models and uploads all media to Cloudinary. It will never delete or replace existing courses or users; courses with an identical title and users with an identical email are skipped.

1. Extract this folder into the **server** folder of your existing project so the structure is:

       LMS/
         server/
           .env
           models/
             course.model.js
             user.model.js
           lms-starter-pack/
             seed-lms.mjs
             courses.json
             users.json
             ...
           node_modules/

2. From your server's terminal:

       cd server
       node lms-starter-pack/seed-lms.mjs

   This is a dry run. It checks the data and file paths without connecting to MongoDB or Cloudinary.

3. In Windows PowerShell, choose a dedicated throwaway database, and configure your server app to use that same database for local testing:

       $env:SEED_DB_URI = "mongodb://127.0.0.1:27017/lms_dev"
       node lms-starter-pack/seed-lms.mjs --apply --courses-only

   Replace the local URI with your own **development** connection string if you use Atlas. The database name must include dev, test, seed, demo, or local. Do not paste database credentials into chat. The seed script can use your server's existing .env for Cloudinary credentials. It supports `CLOUDINARY_CLOUD_NAME` (or `CLOUDINARY_NAME`), `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, or `CLOUDINARY_URL`. If your app's variables have other names, map them in the script.

4. Optional: create the fictional students too. Before using this command, inspect your `user.model.js` to confirm it hashes the plain password through a pre-save hook, accepts role USER and avatar.public_id/avatar.secure_url. The actual model was not shared, so this assumption needs verification. If your model does not hash passwords on save, use the normal registration interface or adapt the script to your project's approved hashing mechanism.

       $env:SEED_USER_PASSWORD = "Choose-A-Disposable-Local-Password-123!"
       node lms-starter-pack/seed-lms.mjs --apply --users-only --confirm-user-hashing

   Set a different disposable password for your local environment; never reuse a real password. Without this variable the script generates an unprinted random password, making those accounts unsuitable for manual login. The script uses the existing model's creation defaults and does not set subscriptions active, create Razorpay payments, or fabricate billing history.

5. Start your server and client using that same development DB. Sign in as an existing admin in that database or create one using your app's existing admin setup. Open Admin Dashboard and click any course to play its lectures.

## Why seed via the models?

The course schema you shared requires the actual nested fields:

    {
      title, description, category, createdBy,
      thumbnail: { public_id, secure_url },
      lectures: [
        { title, description, lecture: { public_id, secure_url } }
      ],
      numberOfLectures: 3
    }

The script uploads assets first, then creates courses via the model. Mongoose assigns and saves subdocument IDs; it doesn't leave lecture IDs or Cloudinary URLs missing. It uploads avatars using the same two-field Cloudinary structure. Existing subscriptions and payment data are not touched.

## Notes

- All people, cities associated with them, descriptions and emails are fictional. The email domain example.com is reserved for examples. No payment card details, private user data or real provider IDs are included.
- The files are intended for development, UI testing, and honest portfolio demonstrations. They are sample micro-lessons rather than full-duration courses.
- This pack was checked locally for metadata, valid assets, script syntax, and dry-run behavior. Actual authenticated uploads and database writes require your local credentials and models, so they were not executed.
- Your current course thumbnail and lecture controllers crop uploads to 400 × 400. For a 16:9 lesson player, omit those crop parameters for video uploads; the seed uploads videos unchanged.
- Cloudinary uploads can take time depending on your connection and your account quota. If a run partially fails, rerun after fixing the error; existing records are skipped. Partial uploads can remain in your Cloudinary namespace.
