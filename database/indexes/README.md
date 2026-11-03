# Index design

The baseline indexes are defined with the table migrations `V1` through `V5`.

Future index changes belong in a new migration, for example `V3__add_admission_lookup_index.sql`. Include the query pattern, expected selectivity, and validation evidence in the migration comment or release notes. Do not create duplicate indexes that already exist in V1.
