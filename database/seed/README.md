# Development seed data

This folder contains non-production data for local development and approved test environments.

Run the seed only after all migrations have completed, and only once in development.
First create an owner through `POST /api/v1/auth/signup`. The SQL seed attaches
sample hostels and hostellers to the registered email in `@seed_owner_email`;
change that variable before running if you used another email. Never run the
seed against production.

If the earlier seed was already loaded, its owner has a placeholder password
hash and cannot log in. Create a new owner account, then review and run
`reassign_legacy_demo_owner.sql` once to attach the known demo rows to that
account. It is restricted to the original demo IDs and is development-only.
