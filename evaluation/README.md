# Evaluation

Synthetic fixtures verify the pipeline. Public CORD experiments evaluate receipt extraction under recorded conditions, with development and held-out data in separate partitions.

| Evaluation | Report |
| --- | --- |
| Synthetic document extraction | [Text results](RESULTS.md) |
| Synthetic scanned PDF and image OCR | [OCR results](OCR_RESULTS.md) |
| Synthetic OCR tables | [Table results](TABLE_RESULTS.md) |
| CORD totals and tax from annotated words | [Public annotation results](PUBLIC_RESULTS.md) |
| Accepted noisy receipt precision | [Precision results](real-v10/RESULTS.md) |
| Optional native Tesseract recovery | [Native OCR results](real-v17/RESULTS.md) |
| Rejected crop-only recovery | [Crop-only results](real-v18/RESULTS.md) |
| Optional neural recovery | [Neural OCR results](real-v19/RESULTS.md) |

The numbered real-image directories retain the individual protocols, frozen code and data hashes, predictions, and decisions. CI verifies these records. Public images and model files are downloaded into the ignored cache when needed.
