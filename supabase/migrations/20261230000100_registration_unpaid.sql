-- Someone who signed up and hasn't said how they're paying. They have no
-- spot yet. It's on its own because Postgres won't use a new enum value in
-- the same transaction that adds it.
alter type site.registration_status add value 'unpaid' before 'waitlisted';
