export const authConfig = {
  jwt: {
    SECRET: process.env['JWT_SECRET'] ?? 'secret_key',
    ACCESS_TOKEN_EXPIRES_IN: '15m' as any,
    REFRESH_TOKEN_EXPIRES_IN: '7d',
    REFRESH_TOKEN_EXPIRES_DAYS: 7,
  },
  auth: {
    MAX_FAILED_ATTEMPTS: 5,
    BLOCK_DURATION_MINUTES: 30,
    BCRYPT_SALT_ROUNDS: 12,
  },
};
