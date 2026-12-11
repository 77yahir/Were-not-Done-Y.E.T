# Software Architecture

## Overview

Board Buddies uses a client-server architecture organized as a
monorepo. The frontend provides the user interface, the backend
handles application logic and API requests, and Supabase
provides database and authentication services.

## Original Architecture and Design

- [Proposed Architecture](./diagrams/proposed-architecture.pdf)
- [Original Architecture Source](https://lucid.app/lucidchart/e2e2d451-1aae-44a4-b99c-f4f14eec3344/edit)
- [High-Level Design](./diagrams/high-level-design.pdf)
- [Original High-Level Design Source](https://lucid.app/lucidchart/2d1317b9-094a-4a48-95e8-aae099c21017/edit)

## Implemented Architecture

```mermaid
flowchart TD
    User[User Browser]
    Frontend[React + Vite Frontend]
    Backend[FastAPI Backend]
    Auth[Supabase Auth]
    DB[Supabase PostgreSQL]
    BGG[BoardGameGeek API]

    User --> Frontend
    Frontend --> Backend
    Frontend --> Auth
    Frontend --> DB
    Backend --> DB
    Backend --> BGG
```

## Monorepo Structure

| Module              | Repository Path                  | Responsibility                        |
| ------------------- | -------------------------------- | ------------------------------------- |
| Frontend            | packages/frontend                | User interface and interaction        |
| Components          | packages/frontend/src/components | Reusable UI components                |
| Pages               | packages/frontend/src/pages      | Application screens                   |
| Hooks               | packages/frontend/src/hooks      | Reusable React state and logic        |
| Frontend services   | packages/frontend/src/services   | API and data operations               |
| Backend             | packages/backend                 | Application server                    |
| Routers             | packages/backend/app/routers     | API endpoints                         |
| Services            | packages/backend/app/services    | Business logic                        |
| Schemas             | packages/backend/app/schemas     | Data validation                       |
| Database access     | packages/backend/app/db          | Database connections                  |
| Core                | packages/backend/app/core        | Authentication and configuration      |
| Database migrations | supabase/migrations              | Database schema and security policies |
| Tests               | packages/backend/tests           | Backend unit and system tests         |
| CI/CD               | .github/workflows                | Automated integration checks          |

## Design Decisions and Tradeoffs

### Maintainability

The application separates user interface components, business
logic, API endpoints, and database operations. This separation
helps developers modify individual features without
unnecessarily affecting unrelated functionality.

### Scalability

The original project design considered expanding the borrowing
system beyond board games to support other items. The final
project remains focused on board games.

### Design Patterns

The original design proposed the Factory Method pattern for
creating different types of borrowable items. This was a planned
extension and is not claimed as part of the implemented release.

### Security

The application uses Supabase authentication and database
access-control policies to protect user-specific data. Community
operations also enforce role-based permissions.

See [Security Documentation](./security.md).

## Deployment

- Frontend: Vercel
- Backend: Render
- Database and Authentication: Supabase

[Production Application](https://were-not-done-y-e-t.vercel.app/)
