# Testing Documentation

**Project:** Board Buddies  
**Team:** Were-not-Done-Y.E.T.  
**Course:** CSC 3100 — Fall 2026

## Overview

Board Buddies uses automated unit, integration, system, UI, and
security tests to verify application functionality and
access-control requirements.

| Testing Area           | Technology                           |
| ---------------------- | ------------------------------------ |
| Backend                | pytest                               |
| Frontend               | Vitest, React Testing Library, jsdom |
| Database               | Local Supabase                       |
| Continuous Integration | GitHub Actions                       |

## Final Test Results

**Last verified:** December 11, 2026

| Verification              | Result        |
| ------------------------- | ------------- |
| Total Backend Tests       | 245           |
| Passed                    | 245           |
| Failed                    | 0             |
| Pass Rate                 | 100%          |
| Execution Time            | 88.14 seconds |
| Frontend Tests            | Passed        |
| Frontend Production Build | Successful    |

All backend tests passed after synchronizing the local database
with the latest migrations.

The backend test run reported 829 dependency deprecation
warnings, but no failures.

The test pass rate represents the percentage of executed tests
that passed, not overall code coverage.

## Test Environment Setup

Complete the dependency installation described in the
[main README](../README.md#getting-started) before running
tests.

### Frontend Setup

Frontend tests require the frontend npm dependencies.

They do not require a running backend server or database.

### Backend Setup

Activate the Python virtual environment from the repository
root:

```bash
source .venv/bin/activate
```

On Windows PowerShell:

```powershell
.venv\Scripts\Activate.ps1
```

Database-dependent tests require an isolated local Supabase
instance rather than the team's shared production database.

### Local Supabase Setup

Start Docker Desktop or a compatible container runtime such as
Podman or Colima.

If using Podman, configure its socket:

```bash
export DOCKER_HOST="unix://$(podman machine inspect --format '{{.ConnectionInfo.PodmanSocket.Path}}')"
```

From the repository root, start Supabase:

```bash
npx supabase start -x realtime,storage-api,imgproxy,mailpit,postgres-meta,studio,edge-runtime,logflare,vector,supavisor
```

The excluded services are not required by the automated tests.

Apply any pending database migrations:

```bash
npx supabase migration up --local
```

Verify the migration status:

```bash
npx supabase migration list --local
```

Retrieve the local configuration:

```bash
npx supabase status -o env
```

Configure the following variables in `packages/backend/.env`
using the local Supabase keys:

```dotenv
SUPABASE_TEST_URL=http://127.0.0.1:54321
SUPABASE_TEST_ANON_KEY=<ANON_KEY>
SUPABASE_TEST_SERVICE_ROLE_KEY=<SERVICE_ROLE_KEY>
```

The database-dependent tests refuse to run against a nonlocal
Supabase URL to prevent accidental modification of production
data.

No seed data is required. Backend tests create and clean up
their own test users and data.

## Running Tests

From the repository root:

```bash
npm test               # All automated tests
npm run test:frontend  # Frontend tests only
npm run test:backend   # Backend tests only
```

Verify the frontend production build:

```bash
cd packages/frontend
npm run build
cd ../..
```

When testing is complete, stop the local Supabase instance:

```bash
npx supabase stop
```

## Test-Driven Development (TDD)

### Feature: Removing Notifications

The notification deletion feature was developed using the
Red-Green-Refactor approach.

| Phase    | Description                                                                                   |
| -------- | --------------------------------------------------------------------------------------------- |
| Red      | The initial test failed with an `AttributeError` because the required function did not exist. |
| Green    | Implemented notification deletion in the service and router.                                  |
| Refactor | Extracted `_require_found(result)` to eliminate duplicate notification existence checks.      |

The refactoring removed duplicate logic from the
`mark_as_read()` and `delete_notification()` functions.

The tests verify that:

- A user can delete their own notification.
- Deleting a nonexistent notification returns HTTP 404.

### Source Files

- [Notification Tests](../packages/backend/tests/test_notifications_routes.py)
- [Notification Service](../packages/backend/app/services/notifications.py)
- [Notification Router](../packages/backend/app/routers/notifications.py)

Run the notification tests:

```bash
cd packages/backend
python -m pytest tests/test_notifications_routes.py -v
```

## Unit Tests

Unit tests verify individual functions, application logic, and
input validation.

| Test File                                                                             | Feature            | Verification                                                    |
| ------------------------------------------------------------------------------------- | ------------------ | --------------------------------------------------------------- |
| [profileValidation.test.js](../packages/frontend/src/tests/profileValidation.test.js) | Profile Validation | Username and profile avatar validation                          |
| [test_bgg_search.py](../packages/backend/tests/test_bgg_search.py)                    | Game Discovery     | Search results, caching, game details, and error handling       |
| [test_game_details.py](../packages/backend/tests/test_game_details.py)                | Game Validation    | Valid and invalid board game details                            |
| [test_local_jwt.py](../packages/backend/tests/test_local_jwt.py)                      | Authentication     | JWT signatures, expiration, issuer, audience, and user identity |

Run the frontend profile validation tests:

```bash
cd packages/frontend
npx vitest run src/tests/profileValidation.test.js
```

## System Tests

System tests exercise backend API workflows using a real local
Supabase database.

Requests pass through the FastAPI router, authentication checks,
services, database functions, and access-control policies.

| Test File                                                                                            | User Story   | Verification                                                                                               |
| ---------------------------------------------------------------------------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------- |
| [test_system_friend_library.py](../packages/backend/tests/test_system_friend_library.py)             | US-21        | Friends can view shared libraries. Unauthorized users are denied access.                                   |
| [test_system_wishlist.py](../packages/backend/tests/test_system_wishlist.py)                         | US-11, US-12 | Users can add, view, and remove wishlist games. Duplicate entries and unauthorized removal are rejected.   |
| [test_system_remove_borrowed_game.py](../packages/backend/tests/test_system_remove_borrowed_game.py) | US-10        | Games with completed loans can be removed. Games with pending, active, or overdue loans cannot be removed. |

The
[community library tests](../packages/backend/tests/test_community_library.py)
also verify borrowing permissions, return requests, and
confirmation of returned games.

Run the system tests:

```bash
cd packages/backend
python -m pytest tests -k system -v
```

## UI Tests

Frontend UI tests use Vitest, React Testing Library, and jsdom.

The tests render the application, simulate user interactions,
and verify the displayed results.

The backend and authentication session are simulated using:

- [fakeBackend.js](../packages/frontend/src/tests/fakeBackend.js)
- [fakeSupabase.js](../packages/frontend/src/tests/fakeSupabase.js)

| Test File                                                                               | User Story   | Verification                                                                                         |
| --------------------------------------------------------------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------- |
| [viewFriendLibrary.test.jsx](../packages/frontend/src/tests/viewFriendLibrary.test.jsx) | US-21, US-15 | Viewing a friend's library, checking availability, requesting a game, and handling restricted access |
| [logIn.test.jsx](../packages/frontend/src/tests/logIn.test.jsx)                         | FR-01        | Successful login, incorrect password handling, and redirecting logged-out users                      |

Run frontend tests from the repository root:

```bash
npm run test:frontend
```

## Security Tests

Database security tests verify that users cannot perform
unauthorized operations or access restricted information.

| Security Area         | Verification                                                          |
| --------------------- | --------------------------------------------------------------------- |
| Authentication        | Invalid, expired, and forged tokens are rejected.                     |
| Community Permissions | Owners, administrators, and members have appropriate permissions.     |
| Libraries             | Unauthorized users cannot modify another user's collection.           |
| Wishlists             | Users cannot access or modify another user's private wishlist.        |
| Friendships           | Access to shared libraries is restricted to authorized relationships. |
| Direct Messaging      | Unauthorized messaging operations are rejected.                       |
| Community Messaging   | Only authorized members can participate.                              |
| Borrowing             | Unauthorized borrowing and invalid return operations are rejected.    |
| CORS                  | Cross-origin access is restricted to configured origins.              |

All backend security tests passed during final local
verification.

See the [Security Documentation](./security.md) for additional
implementation details.

## Continuous Integration

GitHub Actions automatically runs the project's CI workflow on
pushes to `main` and pull requests targeting `main`.

The workflow:

1. Installs project dependencies.
2. Runs linting checks.
3. Builds the frontend.
4. Starts an isolated local Supabase database.
5. Executes frontend and backend automated tests.

- [CI Workflow](../.github/workflows/ci-testing.yml)
- [GitHub Actions Results](https://github.com/77yahir/Were-not-Done-Y.E.T/actions)

## Testing Limitations

- Frontend UI tests use simulated backend responses and
  authentication sessions.
- Backend system tests verify selected workflows against a real
  local database but are not full browser end-to-end tests.
- The project uses Vitest rather than Jest.
- Playwright and Cypress browser-based tests are not currently
  included.
- Passing all existing tests does not guarantee complete code
  coverage or the absence of defects.

---

[Return to Main README](../README.md)
