# BhashaSetu

A bridge across India's languages. BhashaSetu is an AI translator for English and nine Indian languages, with voice input and read-aloud.

## Features

- Translate between any two of the supported languages, in native script
- Voice input (speech to text)
- Listen to the translation (text to speech)
- Swap languages, copy output, clear text
- Up to 5,000 characters per translation

## Supported languages

English, Hindi, Marathi, Tamil, Telugu, Bengali, Gujarati, Kannada, Malayalam, Punjabi

## Tech stack

- React 19, TypeScript, TanStack Start
- Vite, Tailwind CSS 4, Radix UI
- Gemini 2.5 Flash through the Lovable AI Gateway
- Browser Web Speech API for voice features

## Getting started

Requires Node.js 22+ (or Bun).

```bash
git clone https://github.com/darshanwagh2025-sys/bhasha-setu.git
cd bhasha-setu
npm install
```

Add your key to a `.env.local` file (never commit it):

```
LOVABLE_API_KEY=your_key_here
```

Start the app with the key loaded:

```bash
set -a; source .env.local; set +a
npm run dev
```

On Windows PowerShell:

```powershell
$env:LOVABLE_API_KEY="your_key_here"
npm run dev
```

## How it works

The browser sends the text and language pair to a server function (`src/lib/translate.functions.ts`). The server calls the model and returns only the translation, so the API key stays on the server.

## Browser support

Voice input needs a browser with speech recognition, such as Chrome or Edge. Read-aloud voices depend on what is installed on your device.

## Note

AI translations can miss nuance. Review them before using them for anything important.
