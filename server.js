#!/usr/bin/env node
"use strict";

const express = require("express");
const Twilio = require("twilio");
require("dotenv").config();

const {
  TWILIO_ACCOUNT_SID,
  TWILIO_AUTH_TOKEN,
  TWILIO_PHONE_NUMBER,
  BASE_URL,
  PORT = 3000,
} = process.env;

if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_PHONE_NUMBER) {
  console.error(
    "Missing Twilio env vars. Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER."
  );
  process.exit(1);
}

const client = new Twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
const app = express();

app.use(express.urlencoded({ extended: false }));
app.use(express.json());

const defaultVoice = "Polly.Joanna"; // adjust as needed

// Simple bot: echoes what caller said; replace with your logic/LLM.
function botReply(text) {
  if (!text) return "I didn't catch that. Please say it again.";
  return `You said: ${text}`;
}

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Outbound call starter
app.post("/call", async (req, res) => {
  try {
    const to = req.body.to || req.query.to;
    if (!to) {
      return res.status(400).json({ error: "Missing 'to' number." });
    }
    if (!BASE_URL) {
      return res
        .status(400)
        .json({ error: "Set BASE_URL so Twilio can fetch TwiML." });
    }
    const call = await client.calls.create({
      to,
      from: TWILIO_PHONE_NUMBER,
      url: `${BASE_URL}/twiml/voice`,
    });
    res.json({ sid: call.sid, status: call.status });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Initial voice prompt + gather speech
app.post("/twiml/voice", (_req, res) => {
  const twiml = new Twilio.twiml.VoiceResponse();
  const gather = twiml.gather({
    input: "speech",
    speechTimeout: "auto",
    action: "/twiml/handle",
    method: "POST",
  });
  gather.say(
    { voice: defaultVoice },
    "Hello. You are connected. Please say something after the tone."
  );
  twiml.say({ voice: defaultVoice }, "No speech detected. Goodbye.");
  res.type("text/xml").send(twiml.toString());
});

// Handle speech result, reply, and loop
app.post("/twiml/handle", (req, res) => {
  const heard = req.body.SpeechResult || "";
  const reply = botReply(heard);

  const twiml = new Twilio.twiml.VoiceResponse();
  twiml.say({ voice: defaultVoice }, reply);

  const gather = twiml.gather({
    input: "speech",
    speechTimeout: "auto",
    action: "/twiml/handle",
    method: "POST",
  });
  gather.say(
    { voice: defaultVoice },
    "You can say something else or hang up when done."
  );

  res.type("text/xml").send(twiml.toString());
});

app.listen(PORT, () => {
  console.log(`Voice bot listening on port ${PORT}`);
});
