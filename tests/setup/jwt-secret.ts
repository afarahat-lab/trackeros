import { randomBytes } from 'crypto';

/**
 * Supplies the JWT signing secret the unit suite needs to sign and verify real tokens.
 *
 * CI exports no JWT_SECRET and the repository commits none (`.env` is gitignored; the
 * value is generated with `openssl rand -base64 48` per `.env.example`). So when the
 * environment provides no secret, mint a fresh, ephemeral one for this run. No value is
 * written to a tracked file, and the generated value authenticates nothing real.
 */
if (!process.env.JWT_SECRET) {
  const ephemeralSecret = randomBytes(48).toString('base64');
  process.env.JWT_SECRET = ephemeralSecret;
}
