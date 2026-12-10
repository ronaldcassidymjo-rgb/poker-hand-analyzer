# Poker Hand Analyzer V2

Private Next.js PWA for retrospective poker hand review and a personal knowledge library.

## Vercel environment variables
- `OPENAI_API_KEY`: required OpenAI API key.
- `APP_PASSWORD`: optional but recommended; Basic Auth password.
- `OPENAI_MODEL`: optional; defaults to `gpt-4.1-mini`.
- `VECTOR_STORE_ID`: required after one-time library setup.

## Deploy
1. Replace repository contents with this project.
2. Deploy on Vercel.
3. Open the app, choose Knowledge Library, and click **Set Up Knowledge Library**.
4. Copy the returned Vector Store ID.
5. In Vercel Project Settings > Environment Variables, add `VECTOR_STORE_ID` with that value for Production.
6. Redeploy.
7. Upload PDF/TXT/MD/DOCX/PPTX files or save personal notes in the Knowledge Library.

## Notes
- API usage and file search/storage may incur charges. Configure usage limits/billing in the OpenAI platform.
- Supported upload size is limited to 25 MB in this starter implementation.
- Designed for review after hands are complete, not live assistance during active GGPoker play.
- Recommendations are AI-generated, not solver-certified.
