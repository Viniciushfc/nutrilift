ALTER TABLE workout_sets ADD COLUMN client_id TEXT;
CREATE UNIQUE INDEX workout_sets_client_id ON workout_sets(client_id) WHERE client_id IS NOT NULL;
