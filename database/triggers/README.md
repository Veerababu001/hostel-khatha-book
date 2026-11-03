# Triggers

No triggers are currently enabled. Triggers should only be added for invariant maintenance that must occur regardless of which application writes the data.

Potential examples requiring business approval are synchronizing bed status from admission changes or writing an audit record. These rules should not be implemented speculatively because they can conflict with backend transactions.
