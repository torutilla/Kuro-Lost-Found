import { describe, it, expect } from 'vitest'
import request from 'supertest'

import express from 'express'

// Create a minimal Express app for testing
const app = express()
app.get('/api/v1/health', (_req, res) => {
  res.status(200).json({ status: 'ok' })
})

describe('Health Check', () => {
  it('should return health status', async () => {
    const response = await request(app).get('/api/v1/health')
    expect(response.status).toBe(200)
    expect(response.body).toEqual({ status: 'ok' })
  })
})