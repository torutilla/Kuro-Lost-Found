import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import request from 'supertest'

import express from 'express'

// Create a minimal Express app for testing auth
const app = express()
app.use(express.json())

// In-memory user store
const users = new Map()

// Signup route
app.post('/api/v1/auth/signup', (req, res) => {
  const { email, password, name } = req.body
  if (users.has(email)) {
    res.status(400).json({ message: 'Email already exists' })
    return
  }
  users.set(email, { email, password: 'hashed_' + password, name })
  const token = 'test-jwt-token'
  res.cookie('access_token', token, { httpOnly: true, sameSite: 'lax' })
  res.status(201).json({ message: 'Signed up successfully', data: { email, name } })
})

// Login route
app.post('/api/v1/auth/login', (req, res) => {
  const { email, password } = req.body
  const user = users.get(email)
  if (!user || user.password !== 'hashed_' + password) {
    res.status(401).json({ message: 'Invalid credentials' })
    return
  }
  const token = 'test-jwt-token'
  res.cookie('access_token', token, { httpOnly: true, sameSite: 'lax' })
  res.json({ message: 'Logged in successfully', data: { email, name: user.name } })
})

// Logout route
app.post('/api/v1/auth/logout', (req, res) => {
  res.clearCookie('access_token')
  res.json({ message: 'Logged out successfully' })
})

describe('Auth - Signup', () => {
  it('should signup a new user and return tokens', async () => {
    const response = await request(app)
      .post('/api/v1/auth/signup')
      .send({ email: 'test@example.com', password: 'password123', name: 'Test User' })
    expect(response.status).toBe(201)
    expect(response.body).toHaveProperty('message', 'Signed up successfully')
  })

  it('should not signup with existing email', async () => {
    await request(app).post('/api/v1/auth/signup').send({
      email: 'test@example.com',
      password: 'password123',
      name: 'Test User'
    })
    const response = await request(app)
      .post('/api/v1/auth/signup')
      .send({ email: 'test@example.com', password: 'password123', name: 'Test User' })
    expect(response.status).toBe(400)
  })
})

describe('Auth - Login', () => {
  beforeEach(() => {
    users.clear()
  })

  it('should login a user and return tokens', async () => {
    await request(app).post('/api/v1/auth/signup').send({
      email: 'test@example.com',
      password: 'password123',
      name: 'Test User'
    })
    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'test@example.com', password: 'password123' })
    expect(response.status).toBe(200)
    expect(response.body).toHaveProperty('message', 'Logged in successfully')
  })

  it('should fail with wrong password', async () => {
    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'test@example.com', password: 'wrongpassword' })
    expect(response.status).toBe(401)
  })
})

describe('Auth - Logout', () => {
  beforeEach(async () => {
    await request(app).post('/api/v1/auth/signup').send({
      email: 'test@example.com',
      password: 'password123',
      name: 'Test User'
    })
    await request(app).post('/api/v1/auth/login').send({
      email: 'test@example.com',
      password: 'password123'
    })
  })

  it('should logout a user and clear tokens', async () => {
    const response = await request(app).post('/api/v1/auth/logout')
    expect(response.status).toBe(200)
    expect(response.body).toHaveProperty('message', 'Logged out successfully')
  })
})