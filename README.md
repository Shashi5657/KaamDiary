# KaamDiary

One place for project work: notes, to-dos and questions. ("Kaam" means work.)

Each project has three tabs:

- **Notes:** simple text or markdown
- **To-dos:** short term or long term, with an optional due date. Click the dot to mark one as done
- **Questions:** things to ask a senior, a client or anyone else

You can type or speak in every add and edit box. Everyone signs in with an email and password,
and sees only their own data.

## Set it up once

Needs Node 20.9 or newer and PostgreSQL.

1. Create an empty database called `kaamdiary`.
2. `npm install`
3. `npm run setup` makes a `.env` file with a random secret in it.
4. Open `.env` and put your PostgreSQL password in `DATABASE_URL`.
5. `npm run db:migrate` creates the tables.
6. `npm run build`

## Run it

```
npm start
```

Open http://localhost:4700. While changing the code, use `npm run dev` instead.

After getting new code, run `npm install`, `npm run db:migrate` and `npm run build` again.

## Notes from before accounts

The first version kept everything in the browser. Sign in with that same browser and the same
address, and KaamDiary offers to move those projects into your account. The old copy in the
browser is not deleted.

## How the code is arranged

```
src/app/(auth)/             sign-in and sign-up pages
src/app/(app)/              pages that need an account
src/app/api/                the API
src/components/             screens and small UI parts
src/lib/schemas.ts          what valid data looks like (checked by the API)
src/lib/storage/types.ts    DiaryStore: everything the screens may do with data
src/lib/storage/api.ts      the version of it that calls the API
src/lib/dates.ts            due dates: calendar days without a time, so no time zone can move them
src/lib/use-voice.ts        speech to text
src/server/auth.ts          sign-in settings (Better Auth)
src/server/api.ts           withUser(): checks who is asking, on every diary route
src/server/diary.ts         all database queries
src/server/db/schema.ts     the tables
drizzle/                    database migrations
```

## How the data is protected

- Every route goes through `withUser()`, and every query filters by the user's id. Another
  person's item answers "not found".
- The tables use `(user_id, id)` as the key, and the link from an item to its project includes
  `user_id`. So PostgreSQL itself refuses an item that points to someone else's project.
- Better Auth stores a hash of the password, never the password. The session cookie can't be
  read by scripts. Repeated sign-in tries are slowed down.
- Changes are accepted only from the app's own address.
- Markdown is turned into React elements, never into raw HTML, so a note can't run a script.

There is no "forgot password" yet, because that needs an email service.

## Voice typing

Uses the browser's own speech recognition.

- Chrome, Edge and Safari have it. Firefox does not.
- It needs a microphone, internet, and `localhost` or https.
- The browser may send the sound to its own online speech service (Google for Chrome, Microsoft for Edge).
  Don't speak passwords or client secrets.

## Made for a lot of projects and to-dos

- **Sidebar:** pinned projects and the 8 used last. The rest are on the "All projects" page.
- **Ctrl+K** (or Cmd+K) finds any project by name or description, and can create a new one.
- **Archive** a finished project to take it out of the way without losing anything.
- **Today** collects what is late, due today or due in the next 7 days, from all active projects.
  It also lists short term to-dos without a date, so you can choose what to do next.
- **To-dos** show one term at a time. Finished ones move to a closed "Completed" group the next
  time you open the list. Search appears once there are more than 6, and long lists load 50 at a time.
- **Questions** can be filtered by the person to ask.

## Logo and colors

The logo is a diary cover shaped like a D, with a K cut out of it. Ready-made files are in `brand/`.
The app draws it with `src/components/logo.tsx`.

The frame of the app is one quiet dark color, so the projects can carry the color. Each project has
one of 8 colors, and its page uses that color for buttons, tabs and ticks.

| Color | Code | Used for |
| --- | --- | --- |
| Night plum | `#17131d` | Sidebar, sign-in page |
| Ember | `#cf3f17` | Main buttons outside a project |
| Bright ember, sun | `#ff5c35`, `#ffc23d` | Logo |
| Ink | `#1c1723` | Text |

The app colors are at the top of `src/app/globals.css`, and the project colors in `src/lib/colors.ts`.
All of them have enough contrast for the text on them.

## Changing the tables

Edit `src/server/db/schema.ts`, then run `npm run db:generate` and `npm run db:migrate`.

## Tests

Create a second, empty database and set `TEST_DATABASE_URL` in `.env`. Then:

```
npm test
```

They run in a hidden Microsoft Edge window at desktop and phone size, on port 4701, with their own
build folder and database. Your own data is not touched. Voice is tested with a pretend speech engine.
