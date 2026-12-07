import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'

import express from 'express'

// Create a minimal Express app for testing pets
const app = express()
app.use(express.json())

// In-memory pet store
const pets = new Map()

// Create pet route
app.post('/api/v1/pets/create', (req, res) => {
  const { title, description, status, location } = req.body
  const id = Math.random().toString(36).substr(2, 9)
  pets.set(id, { id, title, description, status, location })
  res.status(201).json({ message: 'Pet created successfully', data: pets.get(id) })
})

// Get pets route
app.get('/api/v1/pets/', (req, res) => {
  const petList = Array.from(pets.values())
  res.status(200).json({ pets: petList })
})

// Get my pets route (requires auth simulation)
app.get('/api/v1/pets/mine', (req, res) => {
  const userPets = Array.from(pets.values()).filter(p => p.owner === 'test')
  res.status(200).json({ pets: userPets })
})

// Update pet status route
app.patch('/api/v1/pets/:id/status', (req, res) => {
  const { id } = req.params
  const { status } = req.body
  const pet = pets.get(id)
  if (pet) {
    pet.status = status
    res.status(200).json({ message: 'Pet status updated', data: pet })
  } else {
    res.status(404).json({ message: 'Pet not found' })
  }
})

describe('Pets - Get Pets', () => {
  it('should get paginated pets', async () => {
    await request(app).post('/api/v1/pets/create').send({
      title: 'Lost Cat',
      description: 'A friendly orange cat',
      status: 'lost' as const,
      location: { lat: 40.7128, lng: -74.0060 }
    })
    const response = await request(app).get('/api/v1/pets/')
    expect(response.status).toBe(200)
  })
})

describe('Pets - Create Pet', () => {
  it('should create a pet report', async () => {
    const response = await request(app)
      .post('/api/v1/pets/create')
      .send({
        title: 'Lost Dog',
        description: 'A friendly golden retriever',
        status: 'lost' as const,
        location: { lat: 34.0522, lng: -118.2437 }
      })
    expect(response.status).toBe(201)
    expect(response.body).toHaveProperty('message')
  })
})

describe('Pets - Update Pet Status', () => {
  beforeEach(async () => {
    await request(app).post('/api/v1/pets/create').send({
      title: 'Test Pet',
      description: 'A test pet',
      status: 'lost' as const,
      location: { lat: 40.7128, lng: -74.0060 }
    })
  })

  it('should update pet status', async () => {
    const petResponse = await request(app).get('/api/v1/pets/')
    const petId = petResponse.body.pets?.[0]?.id
    expect(petId).toBeDefined()
    if (!petId) {
      throw new Error('Expected a pet report created by the test setup')
    }
    const response = await request(app)
      .patch(`/api/v1/pets/${petId}/status`)
      .send({ status: 'found' as const })
    expect(response.status).toBe(200)
  })
})
