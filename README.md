# PDF-Editor Studio — Online PDF Editor

A Canva-inspired online PDF editor built with **Next.js**, **shadcn/ui**, **Node.js / Express.js**. No login or signup required: your workspace is tied to your browser/device.

## Live Demo

| Part                | Link                                                                                                           |
| ------------------- | -------------------------------------------------------------------------------------------------------------- |
| Web app (client)    | [https://pdf-editor-client-six.vercel.app](https://pdf-editor-client-six.vercel.app/)                          |
| API server          | [https://pdf-editor-server-eight.vercel.app](https://pdf-editor-server-eight.vercel.app/)                      |
| Server health check | [https://pdf-editor-server-eight.vercel.app/api/health](https://pdf-editor-server-eight.vercel.app/api/health) |

## Source Code

| Repository       | Link                                                                                                 |
| ---------------- | ---------------------------------------------------------------------------------------------------- |
| Client (Next.js) | [https://github.com/rahul-t0mar/pdf-editor-client](https://github.com/rahul-t0mar/pdf-editor-client) |
| Server (Express) | [https://github.com/rahul-t0mar/pdf-editor-server](https://github.com/rahul-t0mar/pdf-editor-server) |

## Project Structure

- `client/` — Next.js App Router + TypeScript + Tailwind CSS + shadcn/ui frontend (`pdfjs-dist` for multi-page PDF importing)
- `server/` — Node.js + Express.js backend (`mongoose` for MongoDB persistence, `pdf-lib` for multi-page PDF export, `cookie-parser` for device cookies)
- `.env.example`, `client/.env.example`, `server/.env.example` — Environment templates

## Features

- **No Login Needed**: Your workspace is created automatically per browser/device. Documents, uploaded images and saved signatures stay available when you come back.
- **Import & Edit Existing PDFs**: Upload multi-page `.pdf` files, render pages cleanly, mask existing content with **Whiteout** or **Redact** boxes, add new text, highlight, draw freehand, sign with the Signature Pad, reorder/duplicate/delete pages, and export a new multi-page `.pdf`.
- **PDF-Editor Studio UI**: Gradient top bar, contextual formatting toolbar, left icon rail (`Import`, `Templates`, `Text`, `Elements`, `Uploads`, `Draw/Sign`, `My PDFs`), zoomable multi-page canvas with snap guides, 8-handle resize, rotation, inline text editing, undo/redo, and a Page Organizer grid modal.
- **Flexible Storage**: The hosted demo keeps your documents in your browser's IndexedDB, so they survive refreshes without a database. The server also supports MongoDB via `MONGODB_URI`, with an automatic local JSON fallback (`server/.data/store.json`) when MongoDB is unavailable.

> **Note:** Data stored in the browser stays on that device only. Clearing site data or using a private/incognito window will remove it.

## Run It Locally (Clone & Use)

### Prerequisites

- [Node.js](https://nodejs.org/) 18 or newer
- [Git](https://git-scm.com/)
- (Optional) [MongoDB](https://www.mongodb.com/) running locally, or a MongoDB Atlas connection string. Without it, the server uses the local JSON fallback automatically.

### 1. Clone the repositories

```bash
# Client
git clone https://github.com/rahul-t0mar/pdf-editor-client.git client

# Server
git clone https://github.com/rahul-t0mar/pdf-editor-server.git server
```

### 2. Configure environment variables

**Server** (`server/.env`, copy from `server/.env.example`):

```env
PORT=5000
CLIENT_ORIGIN=http://localhost:3000
MONGODB_URI=mongodb://127.0.0.1:27017/pdf_studio
COOKIE_SECRET=change-me-to-a-long-random-string
COOKIE_NAME=pdf_studio_device_id
NODE_ENV=development
```

`MONGODB_URI` is optional locally. Leave it as is to use local MongoDB, or let the server fall back to `server/.data/store.json`.

**Client** (`client/.env.local`, copy from `client/.env.example`):

```env
BACKEND_INTERNAL_URL=http://localhost:5000
```

The client proxies `/api/*` requests to this URL. Use no trailing slash and no `/api` at the end.

### 3. Start the Express backend

```bash
cd server
npm install
npm run dev
```

Check that it works at [http://localhost:5000/api/health](http://localhost:5000/api/health). You should see `"ok": true`.

### 4. Start the Next.js frontend

Open a second terminal:

```bash
cd client
npm install
npm run dev
```

### 5. Open the app

Go to [http://localhost:3000](http://localhost:3000).

## Deploying to Vercel

Deploy the client and server as two separate Vercel projects, each with its Root Directory set to its own folder.

**Server project** environment variables:

| Variable        | Value                                                                                  |
| --------------- | -------------------------------------------------------------------------------------- |
| `CLIENT_ORIGIN` | Your deployed client URL, with no trailing slash                                       |
| `COOKIE_SECRET` | A long random string                                                                   |
| `COOKIE_NAME`   | e.g. `pdf_studio_device_id`                                                            |
| `NODE_ENV`      | `production`                                                                           |
| `MONGODB_URI`   | (Optional) MongoDB Atlas connection string. Allow `0.0.0.0/0` in Atlas Network Access. |

**Client project** environment variables:

| Variable               | Value                                                                                                      |
| ---------------------- | ---------------------------------------------------------------------------------------------------------- |
| `BACKEND_INTERNAL_URL` | Your deployed server URL, e.g. `https://pdf-editor-server-eight.vercel.app` (no trailing slash, no `/api`) |

Redeploy after changing any environment variable. Next.js rewrites are fixed at build time.

## Troubleshooting

- **`ERR_TOO_MANY_REDIRECTS` on `/api/...`**: check that `BACKEND_INTERNAL_URL` points to the server project (not the client itself), has no trailing slash, and that the client was redeployed afterwards.
- **Documents disappear after refresh on the hosted server**: serverless storage in `/tmp` is not persistent. Use browser storage (the default in this demo) or set `MONGODB_URI`.
- **Large PDFs fail to export on Vercel**: serverless request bodies are limited to about 4.5 MB.
