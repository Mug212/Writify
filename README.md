# Writify

[![CI](https://github.com/Mug212/Writify/actions/workflows/ci.yml/badge.svg)](https://github.com/Mug212/Writify/actions/workflows/ci.yml)

A writing assistant that summarizes text, helps draft documents and saves them to your account.

![Summarizing a paragraph in Writify](docs/screenshot.png)

*The screenshot uses the test AI, which always returns the same sentence.*

- **Summarize:** paste up to 10,000 characters and get a short summary for one credit. Failed requests are not charged.
- **Write:** save and reopen documents, and use Generate to continue from your text.
- **Accounts:** documents and credits are private to each user.

Built with React, Vite, Tailwind, Express, MongoDB and the OpenAI API.

## Run it locally

You need [Node.js](https://nodejs.org) 22 or newer, MongoDB running locally (or an Atlas address), and an [OpenAI API key](https://platform.openai.com/api-keys) for the AI features.

1. Clone the repository and create the settings file:

   ```sh
   git clone https://github.com/Mug212/Writify.git
   cd Writify
   cp Backend/.env.example Backend/.env
   ```

2. Edit `Backend/.env`. Set `OPENAI_API_KEY`, and set `JWT_SECRET` to the output of:

   ```sh
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```

3. Start the backend:

   ```sh
   cd Backend
   npm install
   npm run dev
   ```

4. In a second terminal, from the `Writify` folder, start the frontend:

   ```sh
   cd Frontend
   npm install
   npm run dev
   ```

5. Open http://localhost:5173 and sign up.

The frontend expects the API at `http://localhost:5000/api`. To change that, set `VITE_API_URL` in `Frontend/.env.local`.

## Tests

None of these need an OpenAI key or your own database. The first run downloads a copy of MongoDB. Run `npm install` in both folders first.

| Command | Folder | Checks |
|---|---|---|
| `npm test` | `Backend` | API, credits and AI failure handling |
| `npm run typecheck` | `Frontend` | TypeScript |
| `npm run test:e2e` | `Frontend` | The app in Chrome, which must be installed |

GitHub Actions runs all of them on every pull request and every push to `main`.

`npm run eval` in `Backend` is separate: it summarizes 10 sample texts with the real AI and writes a report to review by hand. It needs an API key and costs a small amount.

## How it works

The [design note](docs/design.md) covers the request flow, the API contract, how credits stay correct when requests overlap or fail, and known limitations.
