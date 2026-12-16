# Deployment and configuration

The Vercel project serves `client/`. The Express API and queue worker run together as a persistent Node.js service. Start the API from `server/` with `npm ci && npm start`. Install Poppler on the API host to support scanned PDFs. Image processing uses Sharp's platform binaries, so install optional npm packages for OCR.

| Setting | Where | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | Frontend build | Public HTTPS API origin |
| `CLIENT_ORIGIN` | API | Frontend origin allowed by CORS |
| `MONGO_URI` | API | MongoDB connection for users, documents, and queue leases |
| `JWT_SECRET` | API | Private signing secret |
| `UPLOAD_DIR` | API | Persistent directory for source documents |
| `PORT` | API | Listening port, usually supplied by the host |

Keep runtime credentials in the hosting provider's environment settings. Mount persistent storage at `UPLOAD_DIR` so source previews and queued jobs survive a restart. Every worker needs access to the same upload directory. `GET /health` checks the web process and `GET /ready` checks MongoDB.

The hosted demo uses a free Render service with ephemeral file storage. Use sample documents there and keep your own copy of anything you upload.

The workspace supports offline extraction with no model provider credentials. For hosted chat, configure `PINECONE_API_KEY`, `PINECONE_INDEX`, and `GROQ_API_KEY`. Use a 384-dimensional cosine Pinecone index with the local MiniLM embeddings. Set `ENABLE_GROQ_EXTRACTION=true` to offer Groq as a separate extraction option.

## Optional receipt OCR

Native recovery requires Tesseract 5.5.5. Fetch the pinned models with `node server/scripts/acquire-native-ocr.cjs` from the repository root, then set `ENABLE_NATIVE_RECEIPT_OCR=true`. Override `NATIVE_TESSERACT_PATH` or `NATIVE_TESSDATA_DIR` when the executable or models live outside their defaults. See the [native OCR protocol](../evaluation/real-v17/README.md).

Neural recovery builds on native recovery. Provision Python and the verified models from the repository root:

```sh
python3.14 -m venv server/.neural-ocr-env
server/.neural-ocr-env/bin/python -m pip install --only-binary=:all: -r server/native/requirements.txt
NEURAL_OCR_PYTHON=server/.neural-ocr-env/bin/python node server/scripts/acquire-neural-ocr.cjs
server/.neural-ocr-env/bin/python server/native/neural-ocr.py --check
```

Set `ENABLE_NEURAL_RECEIPT_OCR=true` and set `NEURAL_OCR_PYTHON` to an absolute interpreter path. The optional `NEURAL_OCR_MODEL_DIR` setting overrides `server/ocr-models/neural`. Missing assets fall back to baseline extraction. See the [neural OCR protocol](../evaluation/real-v19/README.md).

## Integration tests

Use a disposable MongoDB database. From `server/`, set `QUEUE_TEST_URI=mongodb://127.0.0.1:27028/mindvault_queue_test` and run `npm test`. Set `RUN_OCR_TESTS=1` and `RUN_EMBEDDING_TESTS=1` to exercise Poppler, local OCR, and the local embedding model.

From `client/`, install Chromium with `npx playwright install chromium`. Then run `E2E_MONGO_URI=mongodb://127.0.0.1:27028/mindvault_e2e_local npm run test:e2e`. Browser tests recreate that disposable database. Set `E2E_NEURAL_OCR=1` with the native and neural model paths to include the real neural receipt workflow.
