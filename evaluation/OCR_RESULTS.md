# Synthetic OCR check

Generated 2026-12-14T14:58:51.027Z. These three paths reuse one synthetic invoice image. CER and WER are edit distance divided by the reference character and word count. They do not estimate real-world OCR quality.

| Input | OCR method | CER | WER | Latency (ms) | Error |
|---|---|---:|---:|---:|---|
| invoice-scan.png page 1 | ocr | 0.000 | 0.000 | 714.0 | none |
| invoice-scan.pdf page 1 | ocr | 0.000 | 0.000 | 788.6 | none |
| mixed.pdf page 2 | ocr | 0.000 | 0.000 | 843.6 | none |

Reference: 43 characters, 6 words per sample. Run `node evaluation/run-ocr.js` with Poppler and Tesseract.js English language assets.
