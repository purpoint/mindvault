"""Decode the preselected held-out rows only after the inference freeze."""
import hashlib,json,sys
from pathlib import Path
import pyarrow.parquet as pq
root=Path(__file__).resolve().parent
spec=json.loads((root/'parquet-source.json').read_text())
source=root.parent/'.cache/receipts/cord-train-1.parquet'
h=hashlib.sha256()
with source.open('rb') as f:
 for b in iter(lambda:f.read(8388608),b''):h.update(b)
if h.hexdigest()!=spec['sha256'] or source.stat().st_size!=spec['size']:raise ValueError('Parquet source changed')
if not (root/'freeze.json').exists():raise ValueError('Freeze before held-out decoding')
rows=next(pq.ParquetFile(source).iter_batches(batch_size=16,columns=['image','ground_truth'])).to_pylist()
if len(rows)!=16:raise ValueError('Incomplete rows')
samples=[]
for i,row in enumerate(rows):
 data=row['image']['bytes'];file=f'train-{i+200}.jpg';target=source.parent/file
 if target.exists() and target.read_bytes()!=data:raise ValueError('Cached image changed')
 target.write_bytes(data)
 samples.append({'id':i+200,'split':'train','file':file,'sha256':hashlib.sha256(data).hexdigest(),'annotation':json.loads(row['ground_truth'])})
manifest={'dataset':'CORD v2','source':'https://huggingface.co/datasets/naver-clova-ix/cord-v2','license':'CC BY 4.0','partition':'heldOut','range':'train200–215; second Parquet shard','parquetSha256':spec['sha256'],'samples':samples}
target=root/'heldOut.json'
if target.exists() and json.loads(target.read_text())!=manifest:raise ValueError('Held-out snapshot changed')
target.write_text(json.dumps(manifest,indent=2)+'\n')
print('Acquired heldOut: 16 fresh train images; annotations decoded after freeze')
