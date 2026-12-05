const { test } = require('node:test')
const assert = require('node:assert/strict')

// These controller tests never call a model or database.
process.env.GROQ_API_KEY = 'test-only'
const Chat = require('../models/Chat.model')
const { queryKnowledge } = require('../controllers/query.controller')

test('a missing or inaccessible chat stops the request before generation', async (t) => {
  const id = '0123456789abcdef01234567'
  const find = t.mock.method(Chat, 'findOne', async () => null)
  const res = { status(code) { this.code = code; return this }, json(body) { this.body = body } }
  await queryKnowledge({ body: { question: 'When is lunch?', chatId: id }, user: { id: 'visitor' } }, res)
  assert.deepEqual(find.mock.calls[0].arguments, [{ _id: id, userId: 'visitor' }])
  assert.equal(res.code, 404)
  assert.equal(res.body.message, 'Chat not found')
})
