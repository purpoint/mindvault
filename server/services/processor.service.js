const path = require('path')
const Document = require('../models/Document.model')
const { extractDocument, classify, extractFields } = require('./intelligence.service')
const { chunkText } = require('./chunker.service')
const { generateEmbedding } = require('./embeddings.service')
const { upsertVectors, deleteVectorsByDocument } = require('./pinecone.service')

async function processDocument(documentId) {
  const startedAt=Date.now()
  const doc = await Document.findById(documentId)
  if (!doc) throw new Error('Document not found')
  if (doc.status === 'completed') return { documentId, totalChunks:doc.chunkCount, pages:doc.pageCount }
  await Document.findByIdAndUpdate(documentId, { status:'processing', failureReason:'' })
  try {
    const filePath = path.join(require('../config/storage').uploadDir,doc.filename)
    const result = await extractDocument(filePath)
    // OCR recognizes individual page images as page 1. Restore the source order
    // before citations, table extraction, persistence and search indexing.
    result.pages.forEach((page,index)=>{ page.number=index+1 })
    const classification = classify(result.pages)
    let extraction = extractFields(classification.type, result.pages)
    extraction=await require('./native-ocr-recovery.service').recoverReceiptTables({type:classification.type,extraction,pages:result.pages,file:filePath,mimeType:result.mimeType})
    if(doc.extractionMode==='groq') extraction=await require('./structured.service').extractWithGroq(classification.type,result.pages,extraction)
    const pageData = result.pages.map(page => ({ number:page.number, text:page.text, method:page.method, regions:page.regions, coordinateSpace:page.coordinateSpace, segmentationMode:page.segmentationMode, preprocessing:page.preprocessing, rotationDegrees:page.rotationDegrees, normalizedDimensions:page.normalizedDimensions, preparedDimensions:page.preparedDimensions, crop:page.crop, originalDimensions:page.originalDimensions }))
    await Document.findByIdAndUpdate(documentId, {
      mimeType:result.mimeType, pageCount:result.pageCount, metadata:result.metadata,
      pages:pageData, classification, extraction, reviewStatus:'unreviewed'
    })

    let ragStatus = 'unavailable', ragFailureReason = '', chunkCount = 0
    if (process.env.PINECONE_API_KEY && process.env.PINECONE_INDEX) {
      try {
        const chunks = result.pages.flatMap(page => chunkText(page.text).map(chunk => ({ ...chunk, page:page.number })))
        const vectors = []
        if (chunks.length > 100) throw new Error('RAG chunk limit exceeded')
        for (const chunk of chunks) {
          const values = await generateEmbedding(chunk.text)
          if (values.length !== 384) throw new Error('Embedding dimension must be 384')
          vectors.push({ id:`${documentId}-chunk-${vectors.length}`, values,
            metadata:{ text:chunk.text, userId:String(doc.userId), documentId:String(documentId), filename:doc.originalName, page:chunk.page } })
        }
        if (vectors.length) await upsertVectors(vectors)
        chunkCount = vectors.length
        ragStatus = vectors.length ? 'ready' : 'unavailable'
      } catch (error) {
        ragStatus = 'failed'
        ragFailureReason = error.message
        try { await deleteVectorsByDocument(String(documentId), 100) } catch {}
      }
    }
    await Document.findByIdAndUpdate(documentId, { ragStatus, ragFailureReason, chunkCount })
    // Optional neural work runs after native extraction and RAG, preserving their
    // processing opportunities and retaining the saved baseline on any failure.
    try {
      const neural=require('./neural-ocr-recovery.service')
      const recovered=await neural.recoverNeuralReceiptTables({type:classification.type,extraction,pages:result.pages,file:filePath,mimeType:result.mimeType},{budgetMs:neural.remainingBudget(startedAt)})
      if(recovered!==extraction) await Document.findByIdAndUpdate(documentId,{extraction:recovered})
    } catch { console.error('Optional neural recovery failed; baseline extraction retained') }
    return { documentId, totalChunks:chunkCount, pages:result.pageCount }
  } catch (error) {
    await Document.findByIdAndUpdate(documentId, { failureReason:error.message })
    throw error
  }
}
module.exports = { processDocument }
