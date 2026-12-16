# Synthetic OCR check

Generated 2026-12-14T15:45:41.842Z. These three paths reuse one synthetic invoice image. CER and WER are edit distance divided by the reference character and word count. They do not estimate real-world OCR quality.

| Input | OCR method | CER | WER | Latency (ms) | Error |
|---|---|---:|---:|---:|---|
| invoice-scan.png page 1 | ocr | 0.000 | 0.000 | 894.4 | none |
| invoice-scan.pdf page 1 | ocr | 0.000 | 0.000 | 1044.7 | none |
| mixed.pdf page 2 | ocr | 0.000 | 0.000 | 1197.3 | none |

Reference: 43 characters, 6 words per sample. Run `node evaluation/run-ocr.js` with Poppler and Tesseract.js English language assets.
