#!/usr/bin/env bash
set -euo pipefail
tess_root="${RUNNER_TEMP:?CI runner temp directory is required}/mindvault-tesseract-5.5.5"
if [[ ! -x "$tess_root/build/bin/tesseract" ]]; then
  mkdir -p "$tess_root"
  curl --fail --location --connect-timeout 10 --max-time 60 https://github.com/tesseract-ocr/tesseract/archive/refs/tags/5.5.5.tar.gz --output "$tess_root/source.tar.gz"
  echo "b02cf6f37cfc95be5bf7e4b2d39e51997b1ac41f7beb4e2bd16777bb67561c79  $tess_root/source.tar.gz" | sha256sum --check -
  tar -xzf "$tess_root/source.tar.gz" -C "$tess_root"
  cmake -S "$tess_root/tesseract-5.5.5" -B "$tess_root/build" -DCMAKE_BUILD_TYPE=Release -DBUILD_TRAINING_TOOLS=OFF -DBUILD_TESTS=OFF -DOPENMP_BUILD=OFF -DDISABLE_CURL=ON -DDISABLE_ARCHIVE=ON -DGRAPHICS_DISABLED=ON -DBUILD_SHARED_LIBS=OFF
  cmake --build "$tess_root/build" --target tesseract --parallel 2
fi
"$tess_root/build/bin/tesseract" --version
echo "NATIVE_TESSERACT_PATH=$tess_root/build/bin/tesseract" >> "$GITHUB_ENV"
echo "NATIVE_TESSDATA_DIR=$GITHUB_WORKSPACE/evaluation/.cache/ocr-best" >> "$GITHUB_ENV"
echo "NEURAL_OCR_PYTHON=python" >> "$GITHUB_ENV"
echo "NEURAL_OCR_MODEL_DIR=$GITHUB_WORKSPACE/evaluation/.cache/neural-models" >> "$GITHUB_ENV"
