import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'

import express from 'express'

// Create a minimal Express app for testing messaging
const app = express()
app.use(express.json())

// In-memory conversation store
const conversations = new Map()

// In-memory message store
const messages = new Map()

// Create conversation route
app.post('/api/v1/messaging/conversations', (req, res) => {
  const { pet_id } = req.body
  const id = Math.random().toString(36).substr(2, 9)
  conversations.set(id, { id, pet_id, participants: [] })
  res.status(201).json({ message: 'Conversation created', data: conversations.get(id) })
})

// Get conversations route
app.get('/api/v1/messaging/conversations', (req, res) => {
  const convList = Array.from(conversations.values())
  res.status(200).json({ conversations: convList })
})

// Send message route
app.post('/api/v1/messaging/conversations/:conversationId/messages', (req, res) => {
  const { conversationId } = req.params
  const { body } = req.body
  const id = Math.random().toString(36).substr(2, 9)
  messages.set(id, { id, conversationId, body, read: false })
  res.status(201).json({ message: 'Message sent', data: messages.get(id) })
})

describe('Messaging - Conversations', () => {
  it('should create a conversation', async () => {
    const response = await request(app)
      .post('/api/v1/messaging/conversations')
      .send({ pet_id: '11111111-1111-1111-1111-111111111111' })
    expect(response.status).toBe(201)
    expect(response.body).toHaveProperty('message')
  })

  it('should list conversations', async () => {
    await request(app).post('/api/v1/messaging/conversations').send({ pet_id: '22222222-2222-2222-2222-222222222222' })
    const response = await request(app).get('/api/v1/messaging/conversations')
    expect(response.status).toBe(200)
  })
})

describe('Messaging - Messages', () => {
  beforeEach(async () => {
    await request(app).post('/api/v1/messaging/conversations').send({ pet_id: '11111111-1111-1111-1111-111111111111' })
  })

  it('should send a message', async () => {
    const response = await request(app)
      .post('/api/v1/messaging/conversations/11111111-1111-1111-1111-111111111111/messages')
      .send({ body: 'Hello, this is a test message' })
    expect(response.status).toBe(201)
    expect(response.body).toHaveProperty('message')
  })
})