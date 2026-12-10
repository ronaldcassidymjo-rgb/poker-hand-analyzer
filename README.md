# Poker Hand Analyzer

Private, responsive post-hand review app built with Next.js.

## Setup
1. Upload these files to your private GitHub repository.
2. Import the repository in Vercel.
3. Add these Environment Variables in Vercel:
   - `OPENAI_API_KEY` = your OpenAI API key (required for AI analysis; API usage is billed separately)
   - `APP_PASSWORD` = a private password you choose (recommended)
   - `OPENAI_MODEL` = `gpt-4.1-mini` (optional; defaults to this)
4. Deploy.

The app is intended only for retrospective review after a hand is complete, not real-time assistance during GGPoker play. AI recommendations are not solver-certified.

## Local development
`npm install`
`npm run dev`
