const Document = require('../models/Document.model')
const { deleteVectorsByDocument } = require('../services/pinecone.service')
const { detectType } = require('../services/intelligence.service')
const fs = require('fs/promises')
const path = require('path')
const fileOf = doc => path.join(require('../config/storage').uploadDir,doc.filename)
const findOwned = (id,userId) => Document.findOne({ _id:id, userId })
const publicFields = '-filename -pages -metadata -extraction -corrections'

exports.uploadDocument = async (req,res) => {
  if (!req.file) return res.status(400).json({ code:'INVALID_FILE', message:'Upload a PDF, PNG, or JPEG.' })
  try {
    const buffer = await fs.readFile(req.file.path)
    const mimeType = detectType(buffer)
    if (mimeType !== req.file.mimetype) throw new Error('File content does not match declared MIME type')
    const extractionMode=req.body.extractionMode || 'offline'
    if (!['offline','groq'].includes(extractionMode) || (extractionMode==='groq' && (process.env.ENABLE_GROQ_EXTRACTION!=='true' || !process.env.GROQ_API_KEY))) throw Object.assign(new Error('Requested extraction mode is unavailable'),{code:'UNAVAILABLE_MODE'})
    const document = await Document.create({ userId:req.user.id, filename:req.file.filename,
      originalName:path.basename(req.file.originalname).slice(0,200), fileSize:req.file.size, mimeType, extractionMode })
    return res.status(201).json({ message:'Document uploaded and processing', document })
  } catch (error) {
    return res.status(400).json({ code:error.code==='UNAVAILABLE_MODE'?'UNAVAILABLE_MODE':'INVALID_FILE', message:error.message })
  } finally {
    if (!res.statusCode || res.statusCode !== 201) await fs.rm(req.file.path, { force:true })
  }
}
exports.getDocuments = async (req,res) => {
  try { res.json({ documents:await Document.find({ userId:req.user.id }).select(publicFields).sort({ createdAt:-1 }) }) }
  catch { res.status(500).json({ message:'Failed to fetch documents' }) }
}
exports.getDocument = async (req,res) => {
  try {
    const document = await findOwned(req.params.id, req.user.id)
    if (!document) return res.status(404).json({ message:'Document not found' })
    res.json({ document })
  } catch { res.status(400).json({ message:'Invalid document ID' }) }
}
exports.getFile = async (req,res) => {
  try {
    const document = await findOwned(req.params.id, req.user.id)
    if (!document) return res.status(404).json({ message:'Document not found' })
    res.type(document.mimeType || 'application/pdf')
    res.set('Content-Disposition', 'inline')
    res.sendFile(fileOf(document))
  } catch { res.status(400).json({ message:'Invalid document ID' }) }
}
exports.reviewDocument = async (req,res) => {
  try {
    const doc = await findOwned(req.params.id, req.user.id)
    if (!doc) return res.status(404).json({ message:'Document not found' })
    if (doc.status !== 'completed') return res.status(409).json({ message:'Document is not ready' })
    const fields = doc.extraction?.fields || {}
    const { key, value, reviewStatus, itemIndex, itemField } = req.body
    if (reviewStatus && !['unreviewed','in_review','reviewed'].includes(reviewStatus)) return res.status(400).json({ message:'Invalid review status' })
    if (key !== undefined) {
      if (!Object.hasOwn(fields,key) || (value !== null && !['string','number'].includes(typeof value))) return res.status(400).json({ message:'Invalid field correction' })
      const corrections = { ...(doc.corrections || {}), [key]:value }
      doc.corrections = corrections
      doc.markModified('corrections')
      doc.reviewStatus = 'in_review'
    }
    if (itemIndex !== undefined) {
      if (!Number.isInteger(itemIndex) || itemIndex<0 || itemIndex>=(doc.extraction?.lineItems?.length || 0) || !['description','quantity','unitPrice','lineTotal'].includes(itemField) || (value!==null && !['string','number'].includes(typeof value))) return res.status(400).json({ message:'Invalid line item correction' })
      const corrections={ ...(doc.corrections || {}) }
      const lineItems=[...(corrections.lineItems || [])]
      lineItems[itemIndex]={ ...(lineItems[itemIndex] || {}), [itemField]:value }
      corrections.lineItems=lineItems
      doc.corrections=corrections
      doc.markModified('corrections')
      doc.reviewStatus='in_review'
    }
    if (reviewStatus) doc.reviewStatus = reviewStatus
    await doc.save()
    res.json({ document:doc })
  } catch { res.status(400).json({ message:'Invalid review request' }) }
}
exports.exportDocument = async (req,res) => {
  try {
    const doc = await findOwned(req.params.id,req.user.id)
    if (!doc) return res.status(404).json({ message:'Document not found' })
    const fields = Object.fromEntries(Object.entries(doc.extraction?.fields || {}).map(([key,value]) => [key, Object.hasOwn(doc.corrections || {},key) ? doc.corrections[key] : value]))
    const lineItems=(doc.extraction?.lineItems || []).map((item,index) => ({ ...item, ...(doc.corrections?.lineItems?.[index] || {}) }))
    const data = { documentId:String(doc._id), documentType:doc.classification?.type || 'unknown', reviewStatus:doc.reviewStatus, fields, lineItems }
    if (req.params.format === 'json') return res.json(data)
    if (req.params.format !== 'csv') return res.status(400).json({ message:'Unsupported export format' })
    const rows = [['field','value'], ...Object.entries(fields), [], ['description','quantity','unitPrice','lineTotal','page'], ...data.lineItems.map(item => [item.description,item.quantity,item.unitPrice,item.lineTotal,item.evidence?.page])]
    const csv = rows.map(row => row.map(cell => {
      const value=String(cell ?? '')
      const safe=/^[\s]*[=+\-@]/.test(value) ? "'"+value : value
      return '"'+safe.replaceAll('"','""')+'"'
    }).join(',')).join('\r\n')
    res.type('text/csv').set('Content-Disposition','attachment; filename="mindvault-export.csv"').send(csv)
  } catch { res.status(400).json({ message:'Invalid export request' }) }
}
exports.deleteDocument = async (req,res) => {
  try {
    const doc = await findOwned(req.params.id,req.user.id)
    if (!doc) return res.status(404).json({ message:'Document not found' })
    if (doc.status === 'processing' || doc.status === 'uploaded') return res.status(409).json({ message:'Wait for processing to finish before deleting' })
    if (doc.chunkCount) await deleteVectorsByDocument(String(doc._id),doc.chunkCount)
    await fs.rm(fileOf(doc), { force:true })
    await doc.deleteOne()
    res.json({ message:'Document deleted' })
  } catch (error) { res.status(503).json({ message:'Delete failed; document was retained for retry' }) }
}

exports.getPagePreview = async (req,res) => {
  if (!/^[1-9]\d*$/.test(req.params.page)) return res.status(400).json({message:'Invalid page number'})
  let document
  try { document=await findOwned(req.params.id,req.user.id) }
  catch { return res.status(400).json({message:'Invalid document ID'}) }
  if (!document) return res.status(404).json({message:'Document not found'})
  const page=document.pages?.find(p=>p.number===Number(req.params.page))
  if (!page) return res.status(404).json({message:'Page not found'})
  try {
    const image=await require('../services/preview.service').renderPreview(fileOf(document),document.mimeType,page)
    res.set({'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}).type('png').send(image)
  } catch { res.status(409).json({code:'EVIDENCE_ALIGNMENT_UNAVAILABLE',message:'Aligned preview unavailable. Use the original source and page text.'}) }
}
