# Task Ledger

A blueprint-styled task tracker. Type a task; if it's vague, an RFI (Request
for Information) panel asks 2-3 clarifying questions and turns the answers
into a specific, constrained task — next physical action, what it serves,
what's blocking it.

The Anthropic API key is never exposed to the browser — both `/api/clarify`
and `/api/synthesize` are Vercel serverless functions that call
`api.anthropic.com` server-side.

## Local development

```bash
npm i -g vercel
cp .env.example .env.local   # then fill in your real key
vercel dev
```

## Deploy

```bash
vercel
```

Then set the real secret (don't put it in git):

```bash
vercel env add ANTHROPIC_API_KEY
```

Or add it via the Vercel dashboard: Project → Settings → Environment
Variables → `ANTHROPIC_API_KEY`.

## Use as your Chrome home page

Once deployed, take the `https://your-project.vercel.app` URL and set it
under Chrome Settings → On Startup → "Open a specific page."

Tasks are stored in the browser's `localStorage`, per device.
