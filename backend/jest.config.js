/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  preset:          'ts-jest',
  testEnvironment: 'node',
  roots:           ['<rootDir>/src'],
  testMatch:       ['**/__tests__/**/*.test.ts'],
  // Remplace le singleton Prisma par un objet vide — les tests injectent leur propre mock
  moduleNameMapper: {
    '^.*/config/prisma$': '<rootDir>/src/__mocks__/prisma.mock.ts',
  },
};
