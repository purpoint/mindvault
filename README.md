# MindVault

Ask a question about a PDF and see the passages used to answer it.

**[Try the guest demo](https://mindvault-pink.vercel.app/demo)** · [Open your own vault](https://mindvault-pink.vercel.app/)

## Receipt OCR demo

This 14-second recording from the document intelligence feature branch shows a receipt upload, the extracted line items, and the matching row highlighted on the source receipt.

![MindVault demo showing a receipt upload, the extracted Paper and Folders line items, and the Folders row highlighted on the source receipt](docs/media/receipt-ocr-demo.gif)

## Try the workshop guide

Open the guest demo and ask **What should I bring?** The answer quotes the equipment list and links to page 1 of the [sample PDF](client/public/samples/atlas-workshop.pdf). You can also ask about the schedule, lunch, or guest Wi-Fi. The demo searches a small set of prepared passages in your browser and needs no account or API key.

## How the signed-in workspace works

1. Upload a PDF. The Express server extracts text and attempts OCR when there is little embedded text.
2. The server splits text into 500-word passages with a 50-word overlap. Transformers.js runs MiniLM locally and produces 384-dimensional embeddings, which are indexed in Pinecone.
3. A question searches the signed-in user's library or one selected document. MindVault retrieves up to five passages and filters weak matches before sending context to Groq.
4. The chat shows source references and saves the exchange in MongoDB. When no passage meets the relevance threshold, the app reports that it could not find an answer.

## Run the guest demo locally

Use Node.js 22.12 or later and npm. From the repository root:

```sh
cd client
npm ci
npm run dev
```

Open [the local guest demo](http://localhost:5173/demo). Run `npm run build` in the same directory to produce the frontend bundle.

## Run the upload and chat service

Use a MongoDB database, a 384-dimensional cosine index in Pinecone, and a Groq API key. The embedding model downloads on first use.

Create `server/.env` with your own values:

```dotenv
PORT=5000
MONGO_URI=
JWT_SECRET=
PINECONE_API_KEY=
PINECONE_INDEX=
GROQ_API_KEY=
```

Set `VITE_API_URL=http://localhost:5000` in `client/.env` and restart the frontend. In a second terminal, from the repository root:

```sh
cd server
npm ci
npm run dev
```

## Project layout

- `client/src/pages/` contains the guest guide, library, upload flow, and chat interface.
- `server/services/` handles PDF extraction, chunking, embedding, and vector storage.
- `server/ai/` handles passage selection and answer generation.
- `server/controllers/` and `server/routes/` expose the authentication, document, and conversation endpoints.

Built by Manan N. Ghodasara.
