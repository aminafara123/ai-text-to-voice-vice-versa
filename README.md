# Voice Call Bot (Text↔Speech over Phone)

Minimal Node/Express app that uses Twilio Programmable Voice to:
- Place a call to any number.
- Convert the bot’s text replies to speech (`<Say>`).
- Convert caller speech to text (`<Gather input="speech">`).

## What you need
- Twilio account with a voice-capable number.
- Publicly reachable webhook URL (ngrok or any HTTPS host) so Twilio can fetch TwiML.
- Node.js 18+.

## Setup
```bash
cd voice-call-bot
cp config.example.env .env   # fill in your Twilio creds and BASE_URL
npm install
npm start
```

Env vars (see `config.example.env`):
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`
- `BASE_URL` — public base URL (e.g., `https://abc123.ngrok.app`)
- `PORT` (optional, default 3000)

## Endpoints
- `POST /call` — start an outbound call.
  - Body/query: `to=+15551234567`
  - Uses `BASE_URL/twiml/voice` for call control.
- `POST /twiml/voice` — TwiML entrypoint: greets and gathers speech.
- `POST /twiml/handle` — Processes `SpeechResult`, replies with `<Say>`, and gathers again (simple echo bot placeholder).
- `GET /health` — health check.

## How it works
1) `/call` tells Twilio to dial the number and fetch TwiML from `/twiml/voice`.
2) `/twiml/voice` greets and starts a speech `<Gather>`.
3) Twilio posts `SpeechResult` to `/twiml/handle`; the bot crafts a reply and loops another `<Gather>`.

Customize the bot in `server.js` (`botReply()` function) to add real logic/LLM. Change `defaultVoice` for a different TTS voice (Twilio supports Amazon Polly voices).

## Notes
- This relies on Twilio’s built-in STT/TTS. For custom STT/TTS, swap the TwiML flow to use Twilio Media Streams and process audio externally.
- For eSIM/regular phones, just dial the target number; the carrier type doesn’t matter. The call is PSTN-based.**
