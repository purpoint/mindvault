"""Decode frozen train400–431 selection after checking the public Parquet shard."""
import hashlib,json
from pathlib import Path
import pyarrow.parquet as pq
root=Path(__file__).resolve().parent
source=root.parent/'.cache/receipts/cord-train-2.parquet'
spec=json.loads((root/'parquet-source.json').read_text())
if source.stat().st_size!=spec['size']:raise ValueError('Parquet size changed')
h=hashlib.sha256()
with source.open('rb') as f:
 for chunk in iter(lambda:f.read(8388608),b''):h.update(chunk)
if h.hexdigest()!=spec['sha256']:raise ValueError('Parquet hash changed')
if not (root/'freeze.json').exists():raise ValueError('Freeze before held-out decoding')
rows=next(pq.ParquetFile(source).iter_batches(batch_size=32,columns=['image','ground_truth'])).to_pylist()
if len(rows)!=32:raise ValueError('Incomplete held-out shard')
samples=[]
for i,row in enumerate(rows):
 data=row['image']['bytes'];identifier=i+400;file=f'train-{identifier}.jpg';target=source.parent/file
 if target.exists() and target.read_bytes()!=data:raise ValueError('Cached image changed')
 target.write_bytes(data)
 samples.append({'id':identifier,'split':'train','file':file,'sha256':hashlib.sha256(data).hexdigest(),'annotation':json.loads(row['ground_truth'])})
manifest={'dataset':'CORD v2','source':'https://huggingface.co/datasets/naver-clova-ix/cord-v2','license':'CC BY 4.0','partition':'heldOut','range':'train400–431; third Parquet shard','parquetSha256':spec['sha256'],'samples':samples}
target=root/'heldOut.json'
if target.exists() and json.loads(target.read_text())!=manifest:raise ValueError('Held-out snapshot changed')
target.write_text(json.dumps(manifest,indent=2)+'\n')
print('Acquired 32 fresh train receipts after inference freeze')
