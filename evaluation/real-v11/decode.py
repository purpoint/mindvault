import json,hashlib
from pathlib import Path
import pyarrow.parquet as pq
root=Path(__file__).resolve().parent
source=root.parent/'.cache/receipts/cord-train-3.parquet'
spec=json.loads((root.parent/'real-v10/parquet-source.json').read_text())
assert hashlib.sha256(source.read_bytes()).hexdigest()==spec['sha256']
rows=next(pq.ParquetFile(source).iter_batches(batch_size=108,columns=['image','ground_truth'])).to_pylist()[100:108]
samples=[]
for i,r in enumerate(rows):
 b=r['image']['bytes'];f=f'train-{700+i}.jpg';(source.parent/f).write_bytes(b)
 samples.append({'id':700+i,'split':'train','file':f,'sha256':hashlib.sha256(b).hexdigest(),'annotation':json.loads(r['ground_truth'])})
(root/'heldOut.json').write_text(json.dumps({'partition':'heldOut','samples':samples},indent=2)+'\n')
