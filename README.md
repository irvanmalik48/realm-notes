# Realm Notes (realm-notes)

Private Markdown notes with formulas and pictures, for anyone with a Realm account.
realm-api stores the notes, and people sign in through the same Realm account as in every
other app.

## What it does

- **Notes** are written in Markdown with GitHub's additions (tables, checklists,
  strikethrough) beside a live preview. The editor is CodeMirror, and checkboxes in the
  preview change the text. HTML in a note is shown as text.
- **Formulas** are written between dollar signs, `$e^{i\pi} = -1$` in a line or `$$` around
  a block, and drawn by KaTeX.
- **Pictures** are pasted, dropped or picked. The browser reduces those over 4 MB or 4096
  pixels before it sends them. Only the note's owner can open them. One from another site
  loads only on a click, because that site would learn when the note is opened.
- **Saving** happens while writing. A note that was changed elsewhere in the meantime is
  never overwritten without asking.
- **Finding** works by search, tags and pins.
- **Trash** keeps deleted notes for 30 days. Pictures that no note uses any more are
  deleted after a week.

Notes are private, not end-to-end encrypted: whoever runs the server can read its database
and files.

## How it works

The browser only talks to this app. `src/proxy.ts` requires a session for everything but
`/auth/*` and `/signed-out`, refreshes its tokens, refuses writes from other sites, and gives
every page its own Content-Security-Policy. The session is an encrypted HttpOnly cookie, so
the tokens never reach the page.

| Path              | What it is                                                                |
| ----------------- | ------------------------------------------------------------------------- |
| `/`               | The list, filtered with `?q=`, `?tag=` and `?page=`                       |
| `/notes/<id>`     | The editor                                                                |
| `/trash`          | Deleted notes                                                             |
| `/api/notes/<id>` | Loads and saves a note for the editor; `DELETE` removes only an empty one |
| `/api/images`     | Takes a picture                                                           |
| `/images/<id>`    | Shows a picture to its owner                                              |
| `/auth/*`         | Sign-in with OpenID Connect (authorization code with PKCE) and sign-out   |

`src/lib/autosave.ts` decides when to save. It sends one request at a time with the version
it is based on, tries again after temporary failures, and stops on a conflict until the
writer picks a version. "New note" stores an empty note first, and leaving it empty removes
it again.

People change their name, password and other account settings in the
[account center](https://accounts.irvanma.eu.org), and deleting the account there deletes
its notes and pictures too.

## Setup

```bash
pnpm install
cp .env.example .env.local   # fill in NOTES_CLIENT_SECRET and SESSION_SECRET
pnpm dev                     # http://localhost:3003
```

realm-api and realm-portal must run too. Register this app in realm-api first:

```bash
go run ./cmd/token oidc-client-create -id realm-notes -name "Realm Notes" \
  -redirect http://localhost:3003/auth/callback \
  -post-logout-redirect http://localhost:3003/signed-out -first-party -dev
```

## Environment variables

| Variable              | Description                                                                                  |
| --------------------- | -------------------------------------------------------------------------------------------- |
| `OIDC_ISSUER`         | realm-api base URL, which is also the OIDC issuer (for example `https://api.irvanma.eu.org`) |
| `NOTES_CLIENT_ID`     | This app's OIDC client id (default `realm-notes`)                                            |
| `NOTES_CLIENT_SECRET` | Secret printed by `oidc-client-create` for that client                                       |
| `SESSION_SECRET`      | 64 hex characters (`openssl rand -hex 32`) that encrypt the session cookie                   |
| `ACCOUNTS_URL`        | The account center (default `https://accounts.irvanma.eu.org`)                               |
| `NEXT_PUBLIC_APP_URL` | Public URL of this app (for example `https://notes.irvanma.eu.org`)                          |

## Deploying to Vercel

Import the repository with the Next.js preset (pnpm and the `sin1` region come from the
repository), set the variables above for Production, and add the domain. realm-api has to
serve `/v1/notes` already, and the client has to be registered there with the `https://`
URLs:

```bash
docker compose exec api /app/token oidc-client-create -id realm-notes -name "Realm Notes" \
  -redirect https://notes.irvanma.eu.org/auth/callback \
  -post-logout-redirect https://notes.irvanma.eu.org/signed-out -first-party
```

## Checks

```bash
pnpm test
pnpm lint
pnpm lint:eslint
pnpm knip
pnpm build
```
