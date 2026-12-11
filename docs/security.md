# Security

## Authentication

Board Buddies uses Supabase Auth to authenticate users.
Protected operations require an authenticated user.

## Access Control

The application uses PostgreSQL row-level security policies and
database functions to enforce access-control rules.

Community permissions distinguish between owners,
administrators, and regular members.

## Credential Management

Private credentials and API tokens are configured through
environment variables and deployment settings.

Local .env files must not be committed to GitHub. Example
environment files document required configuration.

## Security Testing

Backend and database tests are included in the repository to
validate application behavior and access-control rules.

See:

- [Backend Tests](../packages/backend/tests)
- [Database Migrations](../supabase/migrations)
- [CI Workflow](../.github/workflows/ci-testing.yml)
