/**
 * Valid 60-character cost-12 bcrypt hash used when comparing passwords against
 * non-existent or OAuth-only accounts so bcrypt.compare executes full 2^12 rounds
 * and prevents timing-based account enumeration.
 */
export const DUMMY_BCRYPT_HASH =
  "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4oL5v5zW2G";
