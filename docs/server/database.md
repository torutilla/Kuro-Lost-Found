# Database schema and decisions

Kuro uses PostgreSQL with the `pgcrypto` and PostGIS extensions. Database changes are versioned through `node-pg-migrate`; run migrations before seeding or starting the API against a new database.

## Core decisions

- UUID primary keys are generated with `gen_random_uuid()`.
- Email addresses are lowercase and globally unique. A user is either a local account with a password hash or a Google account with a provider ID.
- Every pet report stores both a human-readable location and a PostGIS geographic point (`Point`, SRID 4326).
- Active reports are `lost` or `found`; the public feed excludes `draft`, `reunited`, and `archived` reports.
- Pet status transitions are enforced in the database:
  - `draft` -> `lost`, `found`, or `archived`
  - `lost` -> `found` or `archived`
  - `found` -> `reunited` or `archived`
  - `reunited` -> `archived`
- Refresh tokens are stored as hashes so raw session tokens are never written to the database.
- Messaging is report-linked. A conversation belongs to one report and has its participants stored separately; each message has one sender and an optional read timestamp.
- Deleting a user cascades to owned reports, refresh tokens, and messaging participation. Deleting a report cascades to its conversations and messages.

## ERD

```mermaid
erDiagram
  USERS ||--o{ PETS : owns
  USERS ||--o{ REFRESH_TOKENS : has
  PETS ||--o{ CONVERSATIONS : has
  CONVERSATIONS ||--|{ CONVERSATION_PARTICIPANTS : includes
  USERS ||--o{ CONVERSATION_PARTICIPANTS : joins
  CONVERSATIONS ||--o{ MESSAGES : contains
  USERS ||--o{ MESSAGES : sends

  USERS {
    uuid id PK
    text email UK "lowercase"
    text hash "local accounts only"
    text provider "local or google"
    text provider_id UK "Google accounts only"
    text name
    text avatar
    timestamptz created_at
    timestamptz updated_at
  }
  PETS {
    uuid id PK
    uuid user_id FK
    text name
    text type
    text breed
    text color
    text description
    text image_url
    pet_status status
    text location_description
    timestamptz observed_at
    geography location_point "Point, SRID 4326"
    timestamptz created_at
    timestamptz updated_at
  }
  REFRESH_TOKENS {
    uuid id PK
    uuid user_id FK
    text token_hash UK
    timestamptz expires_at
    timestamptz revoked_at
    timestamptz created_at
  }
  CONVERSATIONS {
    uuid id PK
    uuid pet_id FK
    timestamptz created_at
    timestamptz updated_at
  }
  CONVERSATION_PARTICIPANTS {
    uuid id PK
    uuid conversation_id FK
    uuid user_id FK
    timestamptz created_at
  }
  MESSAGES {
    uuid id PK
    uuid conversation_id FK
    uuid sender_id FK
    text body
    timestamptz read_at
    timestamptz created_at
    timestamptz updated_at
  }
```

## Indexes and constraints

| Area | Protection / index |
| --- | --- |
| Users | Unique lowercase email; unique `(provider, provider_id)`; provider credential check |
| Pets | Active-feed index on `(status, observed_at DESC, id DESC)`; owner index; PostGIS GiST location index |
| Refresh tokens | Unique token hash and partial active-token index per user |
| Conversations | Report index on `pet_id` |
| Participants | Unique `(conversation_id, user_id)` plus indexes by conversation and user |
| Messages | Conversation/time index and sender index |

The shared `set_updated_at()` trigger updates `updated_at` on users, pets, conversations, and messages.

## Migration and seed workflow

From `server/`:

```bash
npm run db:migrate
npm run db:seed
```

Seeds are intentional demo data and run only when `npm run db:seed` is executed. They never run automatically during application startup or migration.

## Demo accounts

| Email | Password | Provider |
| --- | --- | --- |
| `alice.demo@kuro.local` | `DemoPass123!` | local |
| `ben.demo@kuro.local` | `DemoPass123!` | local |
| `gabi.demo@kuro.local` | Use Google OAuth | Google |
