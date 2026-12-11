<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/6c383321-d12a-4fde-9201-bb999b578a38

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. (Optional) Create `.env.local` in the project root and add your Gemini API
   key to use Google's hosted embedding API:

   ```env
   GEMINI_API_KEY=your_gemini_api_key
   ```

   Get a key from [Google AI Studio](https://aistudio.google.com/apikey).
   `.env.local` is excluded from Git. Keep the key private and never add it to
   client-side code. Without a key, PaperPilot uses the local
   `Xenova/all-MiniLM-L6-v2` sentence embedding model instead.
3. Run the app:
   `npm run dev`

The local model is downloaded and cached the first time embeddings are
requested; an internet connection is required for this initial download.
Subsequent runs use the cached model. Check `http://localhost:3000/api/health`
to see which semantic provider is active, then refresh the app or select
**Retry** to start semantic indexing.

## Bundled Research Corpus

The default dataset contains 500 papers: the original 18 curated records plus
482 English journal articles published from 2010–2025. The added records are
sampled across OpenAlex's Life Sciences, Social Sciences, Physical Sciences,
and Health Sciences domains. Their abstracts are included only when OpenAlex
reports an explicit CC BY, CC BY-SA, or CC0 license. DOI, source URL, license,
and OpenAlex work ID are retained in the CSV for attribution and verification.

OpenAlex source: https://openalex.org
