// Prefer running SQL from supabase/migrations in the Supabase SQL editor or CLI.
// This script only prints the required migration SQL. It does not store secrets.

const statements = [
  "ALTER TABLE capsules ADD COLUMN IF NOT EXISTS images JSONB DEFAULT '[]'::jsonb;",
  "ALTER TABLE capsules ADD COLUMN IF NOT EXISTS audio_urls JSONB DEFAULT '[]'::jsonb;",
  "ALTER TABLE capsules ADD COLUMN IF NOT EXISTS has_audio BOOLEAN DEFAULT FALSE;",
]

console.log('Run these statements in Supabase SQL Editor:')
console.log('')
for (const statement of statements) {
  console.log(statement)
}
