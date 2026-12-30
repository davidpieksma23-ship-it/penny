BEGIN;
CREATE SCHEMA IF NOT EXISTS penny;
CREATE TABLE IF NOT EXISTS penny.clerk_users(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL);
CREATE TABLE IF NOT EXISTS penny.users(email TEXT PRIMARY KEY,salt TEXT,verifier BYTEA,revision INTEGER DEFAULT 0,budget TEXT,updated BIGINT);
CREATE TABLE IF NOT EXISTS penny.codes(email TEXT PRIMARY KEY,mode TEXT,digest TEXT,expires BIGINT,salt TEXT,verifier BYTEA);
CREATE TABLE IF NOT EXISTS penny.sessions(digest TEXT PRIMARY KEY,email TEXT,expires BIGINT);
CREATE INDEX IF NOT EXISTS sessions_email ON penny.sessions(email);
CREATE INDEX IF NOT EXISTS sessions_expiry ON penny.sessions(expires);
COMMIT;
