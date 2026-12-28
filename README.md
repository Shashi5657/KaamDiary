# KaamDiary

One place for project work: notes, to-dos and questions. ("Kaam" means work.)

Each project has three sections:

- **Notes:** simple text or markdown
- **To-dos:** short term or long term. Click the dot to mark one as done
- **Questions:** things to ask a senior, a client or anyone else

You can type or speak in every add and edit box.

## Run it

Needs Node 20.9 or newer.

```
npm install
npm run build
npm start
```

Open http://localhost:4700. While changing the code, use `npm run dev` instead.

Always use the same address and the same browser. The data belongs to that pair, so
`127.0.0.1:4700` or another browser will look empty.

## Where the data lives

In IndexedDB, the database built into the browser. Nothing goes to a server.

Clearing the browser's site data also deletes your notes, so use **Download backup** now and then.
**Restore backup** adds what is missing and keeps the newer copy of anything that is on both sides.

## Voice typing

Uses the browser's own speech recognition.

- Chrome, Edge and Safari have it. Firefox does not.
- It needs a microphone, internet, and `localhost` or https.
- The browser may send the sound to its own online speech service (Google for Chrome, Microsoft for Edge).
  Don't speak passwords or client secrets.

## How the code is arranged

```
src/app/                 pages
src/components/          screens and small UI parts
src/lib/storage/types.ts       DiaryStore: everything the screens may do with data
src/lib/storage/indexeddb.ts   the browser database version of it
src/lib/storage/index.ts       one line that picks which version is used
src/lib/use-voice.ts     speech to text
```

The screens only know `DiaryStore`. Every method in it is async, so a version that calls an API
can replace the browser one without changing the screens.

Markdown is turned into React elements, never into raw HTML. HTML in a note is dropped, and
links such as `javascript:` are removed.

## Tests

```
npm run build
npm test
```

They run in a hidden Microsoft Edge window at desktop and phone size, on port 4701, with an empty
browser profile. Your own data is not touched. Voice is tested with a pretend speech engine.
