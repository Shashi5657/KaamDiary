<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/logo-white.png">
  <img src="brand/logo.png" alt="KaamDiary" width="260">
</picture>

Notes, to-dos and client questions for every project, in one place. ("Kaam" means work.)

**Live: https://kaamdiary.vercel.app** (click "Try the demo", no account needed)

![The Today page, with late and due to-dos from several projects](docs/screenshots/today.png)

## Why I built it

When I start a new client project, I have a lot to keep track of:

- **notes** from calls and meetings
- **questions** for the client, to get the requirements and the design clear
- **to-dos** I want to finish that day
- **low priority fixes** that can wait, but must not be forgotten

I kept these in different apps: notes in one, to-dos in another, and questions wherever I happened
to be. With more than one project, it was hard to find things again.

So I built one place for all of it, arranged by project.

## What it does

| The problem | In KaamDiary |
| --- | --- |
| Notes, questions and to-dos are in different apps | Each project has a tab for each of them |
| Before a client call, I have to look for my open questions | Questions show who to ask, and can be filtered by person |
| Small fixes hide the work for today | To-dos are short term or long term, and one kind shows at a time |
| With several projects, I don't know what to do first | **Today** collects what is late or due from all of them |
| Typing during a call is slow | Every add and edit box also takes voice |

### Questions, by the person to ask

![Questions in a project, with filters for client, designer and senior developer](docs/screenshots/questions.png)

### To-dos with due dates

![Short term to-dos in a project, some with due dates](docs/screenshots/todos.png)

### Notes in simple text or markdown

![Four notes in a project, one with a list and one with a table](docs/screenshots/notes.png)

### All projects

Pin the ones in use, archive the finished ones, and press Ctrl+K to open any of them.

![The list of projects with the number of to-dos, questions and notes in each](docs/screenshots/projects.png)

### On a phone

<img src="docs/screenshots/phone-today.png" alt="Today on a phone" width="260"> <img src="docs/screenshots/phone-questions.png" alt="Questions on a phone" width="260">

The projects and people in these pictures are made up.

## Built with

Next.js, React, TypeScript, Tailwind CSS, PostgreSQL, Drizzle ORM, Better Auth, Zod and Playwright.

## Decisions worth explaining

- **A due date is a day, not a moment.** It is stored as a plain date, and the browser decides what
  "today" is. So the 29th stays the 29th in every time zone.
- **The database also keeps users apart.** Every query filters by the user's id, and the link from an
  item to its project includes the user's id. PostgreSQL itself refuses an item in someone else's project.
- **One query for the project list.** All the counts come back together, not with one query per project.
- **Every visitor gets their own demo.** "Try the demo" makes a guest account and fills it with sample
  projects. Visitors never see each other's text, and nothing resets while somebody is using it.
  A demo ends after a day. It is deleted when its visitor comes back, or when the next demo starts.
- **A ticked to-do stays in its place, crossed out.** Nothing jumps, and a wrong click is easy to undo.
  It moves to "Completed" the next time the list is opened.
- **The screens don't know where the data is.** They use one interface, `DiaryStore`. The first version
  kept everything in the browser, and moving to an API meant writing a new version of that interface.

## What is missing

- There is no "forgot password", because that needs an email service.
- Voice typing doesn't work in Firefox, which has no speech recognition.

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

## Put it online

Free on [Vercel](https://vercel.com) (website and API) and [Neon](https://neon.com) (database).

1. **Database:** create a new project on Neon, in Singapore, only for KaamDiary. Copy its connection string.
2. **Secret:** make a new one, not the one from your own `.env`:
   `node -p "require('crypto').randomBytes(32).toString('base64url')"`
3. **Website:** on Vercel, import this repository. Before the first deploy, add two environment
   variables, for **Production** only: `DATABASE_URL` (the Neon connection string) and
   `BETTER_AUTH_SECRET` (the new secret).
4. Deploy. Each deploy updates the tables first, and stops if that fails.

The address comes from Vercel. If you use your own domain, set `BETTER_AUTH_URL` to it, such as
`https://diary.example.com`. Sign-in works only at that one address, not on Vercel's preview links.

Vercel accepts at most 4.5 MB at once, so a very large backup can't be restored there.

## Tests

Create a second, empty database and set `TEST_DATABASE_URL` in `.env`. Then:

```
npm test
```

They run in a hidden Microsoft Edge window at desktop and phone size, on port 4701, with their own
build folder and database. Your own data is not touched. Voice is tested with a pretend speech engine.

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
src/server/diary.ts         all diary queries
src/server/demo.ts          the demo: sample projects, and deleting old demos
src/server/db/schema.ts     the tables
drizzle/                    database migrations
```

## Changing the tables

Edit `src/server/db/schema.ts`, then run `npm run db:generate` and `npm run db:migrate`.

## How the data is protected

- Every route goes through `withUser()`, and every query filters by the user's id. Another
  person's item answers "not found".
- The tables use `(user_id, id)` as the key, and the link from an item to its project includes
  `user_id`. So PostgreSQL itself refuses an item that points to someone else's project.
- Better Auth stores a hash of the password, never the password. The session cookie can't be
  read by scripts. Repeated sign-in tries are slowed down.
- Changes are accepted only from the app's own address.
- Markdown is turned into React elements, never into raw HTML, so a note can't run a script.

## Voice typing

Uses the browser's own speech recognition.

- Chrome, Edge and Safari have it. Firefox does not.
- It needs a microphone, internet, and `localhost` or https.
- The browser may send the sound to its own online speech service (Google for Chrome, Microsoft for Edge).
  Don't speak passwords or client secrets.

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
