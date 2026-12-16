const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
test('production neural inference and acquisition match the frozen research implementation',()=>{
 const files={'layout.js':'neural-ocr-layout.service.js','name-consensus.js':'neural-ocr-names.service.js','amount-candidate.js':'neural-ocr-consensus.service.js','candidate.js':'neural-ocr-selection.service.js','reader.js':'neural-ocr-reader.service.js'}
 for(const [source,target]of Object.entries(files)){let expected=fs.readFileSync(path.join(__dirname,'../real-v19',source),'utf8')
  for(const [a,b]of [['../real-v11/baseline/tables.service','./tables.service'],['../real-v11/baseline/money.service','./money.service'],['../real-v17/candidate','./native-ocr-engine.service'],['./name-consensus','./neural-ocr-names.service'],['./amount-candidate','./neural-ocr-consensus.service'],['./layout','./neural-ocr-layout.service'],['./reader','./neural-ocr-reader.service'],['../../server/services/preview.service','./preview.service']])expected=expected.replaceAll(`require('${a}')`,`require('${b}')`)
  if(source==='reader.js')expected=expected.replace("await fs.writeFile(file,image);const id=++serial","await fs.writeFile(file,image);if(dead)throw Error('Neural OCR helper unavailable');const id=++serial")
  expected=expected.replace("'/private/tmp/mindvault-neural-ocr-env/bin/python'","'python3'").replace("path.join(__dirname,'recognize.py')","path.join(__dirname,'../native/neural-ocr.py')")
  assert.equal(fs.readFileSync(path.join(__dirname,'../../server/services',target),'utf8'),expected,target)
 }
 assert.equal(fs.readFileSync(path.join(__dirname,'../../server/native/neural-ocr.py'),'utf8'),fs.readFileSync(path.join(__dirname,'../real-v19/recognize.py'),'utf8').replace("Path(__file__).parent.parent/'.cache/neural-models'","Path(__file__).parent.parent/'ocr-models/neural'"))
 const crypto=require('node:crypto'),hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),amendment=require('../real-v19/runtime-amendment.json')
 assert.equal(hash(path.join(__dirname,'../real-v19/reader.js')),amendment.frozenReaderSha256)
 assert.equal(hash(path.join(__dirname,'../../server/services/neural-ocr-reader.service.js')),amendment.productionReaderSha256)
 const acquire=fs.readFileSync(path.join(__dirname,'../real-v19/acquire-models.js'),'utf8').replace("require('./models.json')","require('../native/models.json')").replace("path.resolve(__dirname,'../.cache/neural-models')","path.resolve(__dirname,'../ocr-models/neural')").replace("'/private/tmp/mindvault-neural-ocr-env/bin/python'","'python3'")
 assert.equal(fs.readFileSync(path.join(__dirname,'../../server/scripts/acquire-neural-ocr.cjs'),'utf8'),acquire)
 for(const name of ['models.json','requirements.txt'])assert.equal(fs.readFileSync(path.join(__dirname,'../../server/native',name),'utf8'),fs.readFileSync(path.join(__dirname,'../real-v19',name),'utf8'))
})
