const { runRAG } = require('../ai/ragPipeline')
const Chat = require('../models/Chat.model')
const Document = require('../models/Document.model')

// Ask a question
exports.queryKnowledge = async (req, res) => {
  try {
    const { question, documentId, chatId } = req.body

    if (typeof question !== 'string' || question.trim().length === 0) {
      return res.status(400).json({ message: 'Question is required' })
    }

    if (documentId) {
      if (typeof documentId !== 'string' || !/^[0-9a-f]{24}$/i.test(documentId)) return res.status(400).json({ message:'Invalid document ID' })
      const owned = await Document.findOne({ _id:documentId, userId:req.user.id, status:'completed' })
      if (!owned) return res.status(404).json({ message:'Document not found' })
    }

    let chat
    if (chatId !== undefined && chatId !== null) {
      if (typeof chatId !== 'string' || !/^[0-9a-f]{24}$/i.test(chatId)) {
        return res.status(400).json({ message: 'Invalid chat ID' })
      }
      chat = await Chat.findOne({ _id: chatId, userId: req.user.id })
      if (!chat) return res.status(404).json({ message: 'Chat not found' })
    }

    const { answer, sources, availability } = await runRAG(question, req.user.id, documentId || null)
    if (!chat) {
      chat = await Chat.create({
        userId: req.user.id,
        title: question.slice(0, 50),
        messages: []
      })
    }

    chat.messages.push({ role: 'user', content: question, sources: [] })
    chat.messages.push({ role: 'assistant', content: answer, sources })
    await chat.save()

    res.json({ answer, sources, question, chatId: chat._id, availability:availability||'available' })

  } catch (error) {
    console.error('Query error:', error.message)
    res.status(500).json({ message: 'Failed to process query' })
  }
}

// Get all chats for user
exports.getChats = async (req, res) => {
  try {
    const chats = await Chat.find({ userId: req.user.id })
      .select('title createdAt messages')
      .sort({ updatedAt: -1 })
      .limit(20)
    res.json({ chats })
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch chats' })
  }
}

// Get single chat
exports.getChatById = async (req, res) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.id, userId: req.user.id })
    if (!chat) return res.status(404).json({ message: 'Chat not found' })
    res.json({ chat })
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch chat' })
  }
}

// Delete chat
exports.deleteChat = async (req, res) => {
  try {
    const removed=await Chat.findOneAndDelete({ _id: req.params.id, userId: req.user.id })
    if(!removed)return res.status(404).json({message:'Chat not found'})
    res.json({ message: 'Chat deleted' })
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete chat' })
  }
}
