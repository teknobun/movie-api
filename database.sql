SELECT *
FROM movies
ORDER BY id;

--Users table
CREATE TABLE IF NOT EXISTS users (
   id SERIAL PRIMARY KEY,
   email VARCHAR(255) NOT NULL UNIQUE,
   password_harsh VARCHAR(255) NOT NULL,
   created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE users
ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user';

-- Promote test account to admin so you I you can test DELETE
UPDATE users
SET role = 'admin'
WHERE email = 'student@example.com';