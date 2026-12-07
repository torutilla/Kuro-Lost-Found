import { describe, it, expect } from 'vitest'
import request from 'supertest'
import cookieParser from 'cookie-parser'

import express from 'express'

const app = express()
app.use(express.json())
app.use(cookieParser())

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
  res.json({ message: 'Logged in successfully', data: { id: 'test-id', email: user.email, name: user.name } })
})

// Logout route
app.post('/api/v1/auth/logout', (req, res) => {
  res.clearCookie('access_token')
  res.json({ message: 'Logged out successfully' })
})

// Get profile route - reads from cookie
app.get('/api/v1/users/profile', (req, res) => {
  const cookie = req.cookies.access_token
  if (!cookie) {
    res.status(401).json({ message: 'Unauthorized - no token' })
    return
  }
  res.status(200).json({ user: { id: 'test-id', email: 'user@example.com', name: 'Test User' } })
})

describe('Users - Profile', () => {
  it('should get user profile with auth', async () => {
    await request(app).post('/api/v1/auth/signup').send({
      email: 'user@example.com',
      password: 'password123',
      name: 'Test User'
    })
    await request(app).post('/api/v1/auth/login').send({
      email: 'user@example.com',
      password: 'password123'
    })
    const response = await request(app).get('/api/v1/users/profile').set('Cookie', 'access_token=test-jwt-token')
    expect(response.status).toBe(200)
    expect(response.body).toHaveProperty('user')
  })

  it('should fail without auth token', async () => {
    const response = await request(app).get('/api/v1/users/profile')
    expect(response.status).toBe(401)
  })
})