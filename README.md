# MindVault

MindVault extracts text and tables from PDFs and images. It lets you verify extracted values against highlighted source text and ask questions with page citations.

**[Try the public guest demo](https://mindvault-pink.vercel.app/demo)** · [Open MindVault](https://mindvault-pink.vercel.app/)

## Receipt OCR demo

Upload a receipt, review the extracted line items, and select a row to highlight it on the source image.

![A receipt upload, extracted Paper and Folders line items, and the Folders row highlighted on the receipt](docs/media/receipt-ocr-demo.gif)

The [guest workshop guide](https://mindvault-pink.vercel.app/demo) runs in the browser with a sample PDF and no account. Ask **What should I bring?** to see a cited answer. Uploading and reviewing your own documents requires a signed-in workspace.

## How it works

- **Process.** Express accepts PDF, PNG, and JPEG uploads. A MongoDB queue assigns jobs to child workers. The parser uses embedded PDF text where available and runs OCR on scanned pages or images.
- **Review.** Review fields and line items, trace OCR values to aligned source highlights, save corrections, and export JSON or CSV. Original values are preserved alongside corrections.
- **Ask.** When configured, MiniLM embeddings and Pinecone retrieve passages for Groq chat. Document and chat queries are scoped to the signed-in user.

| Directory | Contents |
| --- | --- |
| `client/` | React workspace, guest demo, and browser tests |
| `server/` | Express API, processing workers, and backend tests |
| `evaluation/` | Benchmark runners, frozen inputs, and paired results |
| `docs/` | Deployment and OCR setup notes, plus the demo recording |

## Run locally

Install Node.js 22.12 or later, MongoDB, and Poppler for scanned PDFs. In `server/.env`, set `MONGO_URI` and a strong `JWT_SECRET`. Set `VITE_API_URL=http://localhost:5000` in `client/.env`.

Run the server and client in separate terminals:

```sh
cd server && npm ci && npm run dev
```

```sh
cd client && npm ci && npm run dev
```

Open [localhost:5173](http://localhost:5173). See the [deployment and configuration guide](docs/deployment.md) for storage, optional providers, and native or neural OCR.

## Evaluation

On 64 held-out CORD receipts, optional neural OCR improved exact-row recall from **31.7% to 41.7%** for 90° scans and from **7.2% to 9.4%** for noisy scans. Precision and description/total cell accuracy improved in both groups. Primary OCR rejections held at **44 of 256 variants**. The benchmark supplies receipt type, and the four variants from each receipt are correlated. [Full results and methodology](evaluation/real-v19/RESULTS.md)

The [benchmark index](evaluation/README.md) links to the synthetic checks, public annotation benchmark, and real-image experiments.

## Tests

Run `npm test` in `server/` and `client/`. Run `npm run lint` and `npm run build` in `client/`. The [CI workflow](.github/workflows/ci.yml) also exercises the MongoDB queue, OCR paths, benchmark integrity, and authenticated Chromium tests covering evidence highlights and two-user isolation.
