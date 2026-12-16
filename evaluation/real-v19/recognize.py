import json,sys,math,os,hashlib
from pathlib import Path
from importlib.metadata import version
import rapidocr
import onnxruntime as ort
ort.disable_telemetry_events()
from rapidocr import RapidOCR,LangRec,OCRVersion,ModelType
manifest=json.loads(Path(__file__).with_name('models.json').read_text())
model_root=Path(os.environ.get('NEURAL_OCR_MODEL_DIR',Path(__file__).parent.parent/'.cache/neural-models'))
for package,expected in manifest['packages'].items():
 if version(package)!=expected:raise RuntimeError('Unvalidated neural OCR runtime: '+package)
for entry in manifest['models']:
 data=(model_root/entry['file']).read_bytes()
 if len(data)!=entry['bytes'] or hashlib.sha256(data).hexdigest()!=entry['sha256']:raise RuntimeError('Neural model hash/size mismatch: '+entry['file'])
if '--check' in sys.argv:
 print(json.dumps({'ok':True,'packages':manifest['packages']}));sys.exit(0)
params={'EngineConfig.onnxruntime.intra_op_num_threads':1,'EngineConfig.onnxruntime.inter_op_num_threads':1,'Global.return_word_box':True,'Global.log_level':'error','Global.max_side_len':2000,'Global.text_score':0.5,'Global.model_root_dir':str(model_root),'Det.model_path':str(model_root/'PP-OCRv6_det_small.onnx'),'Cls.model_path':str(model_root/'ch_ppocr_mobile_v2.0_cls_mobile.onnx'),'Rec.model_path':str(model_root/'PP-OCRv6_rec_small.onnx')}
engine=RapidOCR(params=params)
engine_latin=RapidOCR(params={**params,'Rec.lang_type':LangRec.LATIN,'Rec.ocr_version':OCRVersion.PPOCRV5,'Rec.model_type':ModelType.MOBILE,'Rec.model_path':str(model_root/'latin_PP-OCRv5_rec_mobile.onnx')})

def read(engine,file):
 result=engine(file);regions=[]
 if result.txts is None:return {'text':'','regions':[],'elapsed':result.elapse}
 for index,words in enumerate(result.word_results):
  for text,confidence,quad in words:
   if quad is None or not text.strip() or not math.isfinite(float(confidence)):continue
   xs=[float(p[0]) for p in quad];ys=[float(p[1]) for p in quad]
   regions.append({'text':text,'confidence':float(confidence)*100,'lineId':index,'bbox':{'x0':min(xs),'y0':min(ys),'x1':max(xs),'y1':max(ys)}})
 return {'text':'\n'.join(result.txts or []),'regions':regions,'elapsed':result.elapse}
for line in sys.stdin:
 request={}
 try:
  request=json.loads(line)
  print(json.dumps({'id':request['id'],'reads':[read(engine,request['file']),read(engine_latin,request['file'])]}),flush=True)
 except Exception as error:print(json.dumps({'id':request.get('id'),'error':str(error)}),flush=True)
