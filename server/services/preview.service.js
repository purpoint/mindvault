const sharp = require('sharp')
const fs = require('fs/promises')
const os = require('os')
const path = require('path')
const { promisify } = require('util')
const execFile = promisify(require('child_process').execFile)
const dimension = d => d && [d.width,d.height].every(n=>Number.isInteger(n)&&n>0&&n<=12000) && d.width*d.height<=12000000
function validate(page) {
  const {originalDimensions:o,preparedDimensions:p,normalizedDimensions:n,crop:c,rotationDegrees:r}=page||{}
  if (page?.method!=='ocr'||page.coordinateSpace!=='normalized-image'||![o,p,n].every(dimension)||!c||![c.left,c.top,c.width,c.height].every(Number.isInteger)||c.left<0||c.top<0||c.width<=0||c.height<=0||c.left+c.width>o.width||c.top+c.height>o.height||!Number.isFinite(r)||Math.abs(r)>360) throw new Error('Aligned evidence unavailable')
  // Resizing may round one pixel, but must preserve the recorded crop's aspect ratio.
  if (Math.abs(p.width/c.width-p.height/c.height)>2/Math.min(c.width,c.height)) throw new Error('Invalid resize transform')
}
async function renderPreview(file,mimeType,page) {
  validate(page)
  let directory
  try {
    let input=file
    if(mimeType==='application/pdf') {
      directory=await fs.mkdtemp(path.join(os.tmpdir(),'mindvault-preview-'))
      const prefix=path.join(directory,'page')
      await execFile('pdftoppm',['-f',String(page.number),'-l',String(page.number),'-singlefile','-scale-to',String(Math.max(page.originalDimensions.width,page.originalDimensions.height)),'-png',file,prefix],{timeout:15000,maxBuffer:1024*1024})
      input=prefix+'.png'
    }
    const metadata=await sharp(input,{limitInputPixels:12000000}).metadata()
    if(metadata.width!==page.originalDimensions.width||metadata.height!==page.originalDimensions.height) throw new Error('Source dimensions changed')
    const prepared=await sharp(input,{limitInputPixels:12000000}).extract(page.crop).resize(page.preparedDimensions.width,page.preparedDimensions.height,{fit:'fill'}).png().toBuffer()
    const {data,info}=await sharp(prepared).rotate(page.rotationDegrees,{background:'white'}).png().toBuffer({resolveWithObject:true})
    if(info.width!==page.normalizedDimensions.width||info.height!==page.normalizedDimensions.height) throw new Error('Normalized dimensions changed')
    return data
  } finally { if(directory) await fs.rm(directory,{recursive:true,force:true}) }
}
module.exports={renderPreview,validate}
