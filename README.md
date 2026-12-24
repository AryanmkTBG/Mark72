# Mark 72 (free tier)
Made and built by Aryan M K. Uses the free tier of Google's Gemini API and Render's free hosting.

## Before you start
Google's terms (https://ai.google.dev/gemini-api/terms) say:
- You must be 18 or older to use the API.
- The app must not be aimed at, or likely to be used by, anyone under 18.
- On the free tier Google may use and human-review messages. Tell visitors not to type personal information.
- Visitors in the EEA, Switzerland or the UK require the paid tier.

## Run on your computer
1. Install Node.js 20.6 or newer.
2. Create a free API key at https://aistudio.google.com/apikey
3. Copy `.env.example` to `.env` and paste the key into it.
4. Run: `node --env-file=.env server.js`
5. Open http://localhost:3000

## Put it online with Render
1. Put these files in a GitHub repository. Do not upload `.env`.
2. On render.com create a new Web Service from that repository and pick the Free plan.
3. Runtime: Node. Build command: `echo ok`. Start command: `node server.js`
4. Add the environment variable GEMINI_API_KEY.
5. Link to the address Render gives you from your website.

A free Render service sleeps after 15 minutes without visitors. The next visit takes about a minute.
Free API limits are shown in Google AI Studio. When they are used up, the bot reports too many requests.
