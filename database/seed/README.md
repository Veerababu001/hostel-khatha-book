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

If the development seed is already loaded and you only want the turnover chart
samples, use `add_turnover_sample_data.sql`. Set `@seed_owner_email` to the
account you use in the app and `@seed_hostel_name` to one of that account's
hostels, then run it (it skips existing sample rows if run again). It adds
monthly sample payments from 2021 through 2025 and four recent categorized
expenses. Refresh the Overview page after the SQL completes. Never run
sample-data scripts against production.
