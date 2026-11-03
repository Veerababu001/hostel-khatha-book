# Stored functions and procedures

No stored function or procedure is currently required by the implemented schema. This folder is reserved for database-owned operations that need to be versioned through migrations.

Before adding a routine, document:

- business purpose and owning service;
- input/output contract;
- transaction and locking behavior;
- permissions required by the application user;
- tests and rollback/replacement strategy.
