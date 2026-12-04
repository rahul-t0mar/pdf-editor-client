# PDF-Editor Studio — Online PDF Editor

A Canva-inspired online PDF editor built with **Next.js**, **shadcn/ui**, **Node.js / Express.js**, and **MongoDB**, using automatic **device-cookie accounts** (no login or signup required).

## Project Structure

- `client/` — Next.js App Router + TypeScript + Tailwind CSS + shadcn/ui frontend (`pdfjs-dist` for multi-page PDF importing)
- `server/` — Node.js + Express.js backend (`mongoose` for MongoDB persistence, `pdf-lib` for multi-page PDF export, `cookie-parser` for device-cookie accounts)
- `.env.example`, `client/.env.example`, `server/.env.example` — Environment templates

## Features

- **Device-Cookie Account (No Login)**: Automatically issues a long-lived `httpOnly` `pdf_studio_device_id` cookie per browser/device so documents, uploaded images, and saved signatures remain tied to your device workspace.
- **Import & Edit Existing PDFs**: Upload multi-page `.pdf` files, render pages cleanly, mask existing content with **Whiteout** or **Redact** boxes, add new text, highlight, draw freehand, sign with the Signature Pad, reorder/duplicate/delete pages, and export a new multi-page `.pdf`.
- **PDF-Editor Studio UI**: Gradient top bar, contextual formatting toolbar, left icon rail (`Import`, `Templates`, `Text`, `Elements`, `Uploads`, `Draw/Sign`, `My PDFs`), zoomable multi-page canvas with snap guides, 8-handle resize, rotation, inline text editing, undo/redo, and a Page Organizer grid modal.
- **MongoDB + Automatic Local Fallback**: Connects to `MONGODB_URI` via Mongoose; if MongoDB is unavailable locally, falls back automatically to `server/.data/store.json` so the editor works immediately.

## Running Locally

1. **Configure environment variables**:
   - Copy `server/.env.example` to `server/.env` and set `MONGODB_URI` (or leave default for local MongoDB / automatic local fallback).
   - Copy `client/.env.example` to `client/.env.local`.

2. **Start the Express backend**:

   ```bash
   cd server
   npm install
   npm run dev
   ```

3. **Start the Next.js frontend**:

   ```bash
   cd client
   npm install
   npm run dev
   ```

4. Open `http://localhost:3000`.
