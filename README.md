# MindVault

MindVault is a document intelligence workspace for PDF, PNG, and JPEG uploads. It extracts page text, classifies invoices, receipts, and purchase orders, records structured fields with page evidence, lets a user review corrections, and retains the existing document chat.

[Public guest PDF demo](https://mindvault-pink.vercel.app/demo) · The guest demo is a prepared, browser-only sample; it is not live extraction. The signed-in processing service needs a separately deployed Express backend.

## Architecture

```mermaid
flowchart LR
  React[React workspace] --> Express[Express API]
  Express --> Mongo[(MongoDB: users, documents, reviews)]
  Express --> Parse[PDF text / image OCR]
  Parse --> Extract[Classification + typed extraction]
  Parse --> Embed[MiniLM 384-d vectors]
  Embed --> Pinecone[(Pinecone)]
  Express --> Groq[Groq chat, optional]
```

Uploads are signature-checked and constrained to 10 MB by default. The parser extracts each PDF page's embedded text. Pages with fewer than 24 characters are rendered with Poppler and recognized by Tesseract.js in **local OCR mode**. PNG and JPEG files use Tesseract.js directly. A missing renderer causes an explicit failure for scanned PDF pages. OCR text and page references are stored separately from extracted values and user corrections. Native PDF text does not currently have reliable bounding boxes; OCR word boxes are stored when Tesseract returns them, but the UI only highlights page-level evidence.

The deterministic classifier returns `invoice`, `receipt`, `purchase_order`, `general`, or `unknown` from explicit keywords. Conflicting keywords return `unknown`. Extraction supports labeled fields from these three schemas, explicit nulls, normalized ISO dates and numeric amounts, page evidence, and warnings for invalid or inconsistent totals. Simple whitespace-aligned line-item tables are supported. There is no statistical confidence score. Groq remains used for document Q&A; structured extraction is offline only at present.

RAG chunks now retain page numbers and user/document metadata. A document can finish extraction even if optional RAG indexing fails; its `ragStatus` and reason show this. Queries verify document ownership and filter retrieved vectors by user and selected document. Answers may still contain model errors and should be checked against the source.

## Run locally

Node.js 22 or later, npm, and MongoDB are required for the signed-in workspace. For scanned PDFs install Poppler (`pdftoppm`) on the backend host. Tesseract.js downloads its English language assets on first OCR use and caches them in the system temporary directory. Pinecone and Groq are optional for extraction and required for document chat.

```sh
cd server && npm ci && npm run dev
cd client && npm ci && npm run dev
```

Set `server/.env` (never commit it):

```dotenv
PORT=5000
MONGO_URI=
JWT_SECRET=
PINECONE_API_KEY=
PINECONE_INDEX=
GROQ_API_KEY=
GROQ_MODEL=
MAX_UPLOAD_MB=10
MAX_DOCUMENT_PAGES=20
MAX_IMAGE_PIXELS=12000000
MAX_CONCURRENT_JOBS=2
PROCESS_TIMEOUT_MS=120000
OCR_DPI=150
```

Set `VITE_API_URL=http://localhost:5000` in `client/.env`. The Pinecone index must use cosine distance and 384 dimensions for `Xenova/all-MiniLM-L6-v2` via `@huggingface/transformers` 4.x. Hosted lightweight mode can process native PDFs and images if Tesseract assets are available; scanned PDFs need Poppler.

For extraction-only lightweight mode, install the server with `npm ci --omit=optional` and leave Pinecone/Groq variables unset. This omits the local embedding runtime: the observed `node_modules` size on this Mac fell from about 706 MB to 128 MB. Full `npm ci` retains chat support. The current in-process job queue is bounded but not durable across server restarts. Files are stored on local disk and require persistent storage on the backend host.

## API

All document endpoints require `Authorization: Bearer <token>` and use the existing `/api/upload` prefix. `POST /api/upload` accepts multipart field `pdf` for compatibility, including image files. `GET /api/upload` lists document metadata; `GET /api/upload/:id` returns full extracted data; `GET /api/upload/:id/file` streams the private original. `PATCH /api/upload/:id/review` accepts `{key,value}`, `{itemIndex,itemField,value}`, or `{reviewStatus}`; corrections stay separate from original extraction. `GET /api/upload/:id/export/json` and `/csv` export reviewed fields and line items. `DELETE /api/upload/:id` removes the file, record, and known vectors, or keeps the record if vector cleanup fails. `GET /health` checks the HTTP process; `GET /ready` checks MongoDB. Existing `/api/auth` and `/api/query` routes remain.

## Evaluation and tests

Run `cd server && npm test`, `cd client && npm run lint && npm run build`, and `node evaluation/run.js` from the root. With Poppler, Tesseract English assets, and the MiniLM model available, run `cd server && RUN_OCR_TESTS=1 RUN_EMBEDDING_TESTS=1 npm test` and `node evaluation/run-ocr.js` from the root. [Synthetic text results](evaluation/RESULTS.md) cover 120 generated documents, split into 92 development and 28 held-out examples. The held-out split is reserved by document index; it is not tuned on. The test patterns resemble the supported extraction grammar, so the results are a regression signal, not a production accuracy estimate. [Synthetic OCR results](evaluation/OCR_RESULTS.md) use one generated invoice image via PNG, scanned PDF, and a mixed PDF page. Real receipt OCR accuracy, end-to-end latency, and multi-page table accuracy are unmeasured. The evaluation page in the UI displays recorded synthetic results only.

[CORD v2](https://huggingface.co/datasets/naver-clova-ix/cord-v2) was assessed as a potential receipt benchmark. Its official dataset is CC BY 4.0, has 1,000 rows and 2.31 GB of files; it was not downloaded or evaluated within this run's resource and network budget. No public benchmark score is claimed. SROIE license and annotation compatibility require further verification before use.

## Known limitations

- Label-based extraction misses unlabeled, multilingual, or complex layouts. Only simple line-item tables are reconstructed; multi-page continuation and OCR-derived columns are not reliable.
- Native PDF coordinates and image orientation are not normalized. OCR word boxes are stored but not visually highlighted.
- Tesseract.js and Poppler can exceed free-tier hosting limits. The extraction timeout is best-effort for worker initialization; a durable queue and external object store are needed for reliable hosted background processing.
- Structured extraction has no Groq mode or bounded model-output retries yet. Chat uses Groq when configured, but generated answers and citations remain advisory.
- CSV includes scalar fields and a separate line-item section. Review edits have original-versus-current values but no per-edit audit history.
- The public guest demo remains a prepared PDF search sample, distinct from the live signed-in pipeline. This branch has not been deployed.
- The backend now uses the maintained Transformers.js package. The latest npm audits reported zero known advisories in both dependency trees. This is a snapshot of the registry advisories, not a security guarantee.
