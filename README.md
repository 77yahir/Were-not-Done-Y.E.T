# Board Buddies

**Team:** Were-not-Done-Y.E.T.  
**Course:** CSC 3100 — Fall 2026

Board Buddies is a full-stack web application for board game
enthusiasts who want to organize, share, and borrow board games
among friends. Users can manage personal collections and
wishlists, connect with friends, join communities, exchange
messages, and track borrowed and loaned games.

Unlike BoardGameGeek, which primarily provides a large database
of board games, Board Buddies focuses on sharing and managing
local collections within a social community.

**[Launch Board Buddies](https://were-not-done-y-e-t.vercel.app/)**
|
[GitHub Actions](https://github.com/77yahir/Were-not-Done-Y.E.T/actions)

## Features

- Manage personal board game libraries and wishlists.
- Connect with friends and browse their collections.
- Create and join communities.
- Request, lend, and return board games.
- Exchange direct and community messages.
- Receive notifications about application activity.
- Search for board games using BoardGameGeek.

## Project Documentation

| Document                                                                                            | Description                                |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| [Software Requirements Specification (SRS)](./Board-Buddies-SRS-Final.docx)                         | Project requirements and user stories      |
| [UI Prototype (TE3)](https://www.figma.com/design/Gcco5nico6zhlvtUEbtHTM/Board-Buddies?node-id=0-1) | Figma interface design                     |
| [Software Architecture](./docs/architecture.md)                                                     | Architecture and module responsibilities   |
| [UML Class Diagram (TE4)](./docs/class-diagram.md)                                                  | Original class diagram and editable source |
| [Testing](./docs/testing.md)                                                                        | Testing procedures, TDD, and results       |
| [Security](./docs/security.md)                                                                      | Authentication and access control          |

**Figma Prototype Last Updated:** [Insert verified date]

## Tech Stack

| Component      | Technology                            |
| -------------- | ------------------------------------- |
| Frontend       | React, Vite, Tailwind CSS             |
| Backend        | Python, FastAPI                       |
| Database       | Supabase (PostgreSQL)                 |
| Authentication | Supabase Auth                         |
| External API   | BoardGameGeek API                     |
| Testing        | pytest, Vitest, React Testing Library |
| CI/CD          | GitHub Actions                        |
| Deployment     | Vercel, Render, Supabase              |

## Project Structure

```text
Were-not-Done-Y.E.T/
├── README.md
├── SRS-TE2-Revised.docx
├── docs/                  # Project documentation
├── .github/workflows/     # CI/CD configuration
├── supabase/migrations/   # Database schema and security
└── packages/
    ├── frontend/          # React application and UI tests
    └── backend/           # FastAPI server and backend tests
```

See the [Software Architecture](./docs/architecture.md) for a
detailed breakdown of the application's modules.

## Getting Started

### Prerequisites

- Git
- Node.js 22.13+ or Node.js 24
- npm
- Python 3
- Docker (required for database-dependent testing)

### 1. Clone the Repository

```bash
git clone https://github.com/77yahir/Were-not-Done-Y.E.T.git
cd Were-not-Done-Y.E.T
```

### 2. Install Dependencies

Install the root and frontend dependencies:

```bash
npm ci
cd packages/frontend
npm ci
cd ../..
```

Create and activate a Python virtual environment.

**macOS / Linux:**

```bash
python3 -m venv .venv
source .venv/bin/activate
```

**Windows (PowerShell):**

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
```

Install backend dependencies:

```bash
python -m pip install -r packages/backend/requirements.txt
```

### 3. Configure Environment Variables

Create `.env` files in the following directories using the
corresponding `.env.example` files as references:

- `packages/frontend/.env`
- `packages/backend/.env`

Contact a team member for the appropriate Supabase
configuration.

BoardGameGeek search requires `BGG_API_TOKEN` in the backend
`.env` file. Without this token, games can still be entered
manually.

**Never commit `.env` files, passwords, or private API keys to
GitHub.**

### 4. Run the Application

Open two terminals from the repository root.

**Terminal 1 — Backend**

Activate the Python virtual environment, then run:

```bash
cd packages/backend
python -m uvicorn app.main:app --reload
```

**Terminal 2 — Frontend**

```bash
cd packages/frontend
npm run dev
```

### 5. Verify Connections

| Service                   | URL                              |
| ------------------------- | -------------------------------- |
| Frontend                  | http://localhost:5173            |
| API Documentation         | http://127.0.0.1:8000/docs       |
| Backend Health Check      | http://127.0.0.1:8000/api/health |
| Frontend-to-Backend Check | http://localhost:5173/api/health |

The health checks should return:

```json
{ "status": "ok" }
```

## Testing

The project uses pytest for backend testing and Vitest with
React Testing Library for frontend testing.

Backend integration and system tests require a local Supabase
instance. Follow the
[Testing Setup Guide](./docs/testing.md#test-environment-setup)
before running the backend suite.

From the repository root:

```bash
npm test               # All automated tests
npm run test:frontend  # Frontend tests only
npm run test:backend   # Backend tests only
```

### Final Test Results

**Last verified:** December 11, 2026

| Verification              | Result         |
| ------------------------- | -------------- |
| Backend Tests             | 245/245 passed |
| Backend Failures          | 0              |
| Backend Test Pass Rate    | 100%           |
| Frontend Tests            | Passed         |
| Frontend Production Build | Successful     |
| Local Database Migrations | Up to date     |

See [Testing Documentation](./docs/testing.md) for detailed test
coverage, test-driven development, system tests, security tests,
and testing limitations.

## Deployment and CI/CD

| Service           | Production URL                                                    |
| ----------------- | ----------------------------------------------------------------- |
| Frontend (Vercel) | [Board Buddies](https://were-not-done-y-e-t.vercel.app/)          |
| Backend (Render)  | [Backend API](https://were-not-done-y-e-t.onrender.com)           |
| API Documentation | [FastAPI Docs](https://were-not-done-y-e-t.onrender.com/docs)     |
| Health Check      | [API Health](https://were-not-done-y-e-t.onrender.com/api/health) |

GitHub Actions runs linting, frontend builds, and automated
tests using an isolated local Supabase database.

The frontend and backend are configured for automated deployment
through Vercel and Render.

- [CI Workflow](./.github/workflows/ci-testing.yml)
- [GitHub Actions Results](https://github.com/77yahir/Were-not-Done-Y.E.T/actions)

Development changes should be made on separate branches and
reviewed through pull requests before merging into `main`.

---

**Board Buddies | Were-not-Done-Y.E.T. | CSC 3100**
