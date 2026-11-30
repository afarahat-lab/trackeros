module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  moduleFileExtensions: ['ts', 'js'],
  transform: {
    '^.+\\.(ts|tsx)$': 'ts-jest'
  },
  // Seeds JWT_SECRET before any test module loads, from the environment when set and
  // otherwise from a freshly generated ephemeral value (no committed secret).
  setupFiles: ['<rootDir>/tests/setup/jwt-secret.ts'],
  testMatch: ['**/tests/**/*.test.(ts|js)'],
  moduleDirectories: ['node_modules', 'src']
};
