import { AuthService } from '../services/auth.service';
import { ConflictError, NotFoundError, UnauthorizedError } from '../errors/AppError';
import type { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

// Mock des dépendances externes
jest.mock('../config/env', () => ({
  env: {
    JWT_SECRET:               'test_secret_minimum_32_characters_long!',
    JWT_EXPIRES_IN:           '15m',
    REFRESH_TOKEN_SECRET:     'test_refresh_secret_minimum_32_characters!',
    REFRESH_TOKEN_EXPIRES_IN: '30d',
  },
}));
jest.mock('bcryptjs');

// Mock du PrismaClient — injection via constructeur (DIP respecté)
const mockDb = {
  user: {
    findUnique: jest.fn(),
    create:     jest.fn(),
    update:     jest.fn(),
  },
  refreshToken: {
    create:      jest.fn(),
    findFirst:   jest.fn(),
    delete:      jest.fn(),
    deleteMany:  jest.fn(),
  },
} as unknown as PrismaClient;

const fakeUser = {
  id: 1, name: 'Moussa Diallo', email: 'moussa@test.sn',
  phone: '+221 77 000 00 00', role: 'client', active: true, createdAt: new Date(),
};

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    service = new AuthService(mockDb);
    jest.clearAllMocks();
    // Le refresh token create ne doit pas échouer
    (mockDb.refreshToken.create as jest.Mock).mockResolvedValue({ id: 1 });
  });

  // ── register ──────────────────────────────────────────────────
  describe('register()', () => {
    it('crée un compte et retourne token + refreshToken + user', async () => {
      (mockDb.user.findUnique as jest.Mock).mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed_pw');
      (mockDb.user.create as jest.Mock).mockResolvedValue(fakeUser);

      const result = await service.register({
        name: 'Moussa Diallo', email: 'moussa@test.sn',
        password: 'secret123', role: 'client',
      });

      expect(result.token).toBeTruthy();
      expect(result.refreshToken).toBeTruthy();
      expect(result.user.email).toBe('moussa@test.sn');
      expect(mockDb.user.create).toHaveBeenCalledTimes(1);
    });

    it('lève ConflictError si email déjà utilisé', async () => {
      (mockDb.user.findUnique as jest.Mock).mockResolvedValue(fakeUser);

      await expect(
        service.register({ name: 'X', email: 'moussa@test.sn', password: 'secret123', role: 'client' }),
      ).rejects.toThrow(ConflictError);

      expect(mockDb.user.create).not.toHaveBeenCalled();
    });
  });

  // ── login ─────────────────────────────────────────────────────
  describe('login()', () => {
    it('retourne token + refreshToken + user avec credentials valides', async () => {
      (mockDb.user.findUnique as jest.Mock).mockResolvedValue({ ...fakeUser, password: 'hashed' });
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await service.login({ email: 'moussa@test.sn', password: 'secret123' });

      expect(result.token).toBeTruthy();
      expect(result.refreshToken).toBeTruthy();
      expect(result.user).not.toHaveProperty('password');
    });

    it('lève UnauthorizedError si utilisateur introuvable', async () => {
      (mockDb.user.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(
        service.login({ email: 'nope@test.sn', password: 'anything' }),
      ).rejects.toThrow(UnauthorizedError);
    });

    it('lève UnauthorizedError si mot de passe incorrect', async () => {
      (mockDb.user.findUnique as jest.Mock).mockResolvedValue({ ...fakeUser, password: 'hashed' });
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(
        service.login({ email: 'moussa@test.sn', password: 'wrong' }),
      ).rejects.toThrow(UnauthorizedError);
    });

    it('lève UnauthorizedError si compte désactivé', async () => {
      (mockDb.user.findUnique as jest.Mock).mockResolvedValue({ ...fakeUser, active: false, password: 'hashed' });

      await expect(
        service.login({ email: 'moussa@test.sn', password: 'secret123' }),
      ).rejects.toThrow(UnauthorizedError);
    });
  });

  // ── me ────────────────────────────────────────────────────────
  describe('me()', () => {
    it('retourne le profil utilisateur', async () => {
      (mockDb.user.findUnique as jest.Mock).mockResolvedValue(fakeUser);

      const result = await service.me(1);
      expect(result.id).toBe(1);
    });

    it('lève NotFoundError si utilisateur introuvable', async () => {
      (mockDb.user.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(service.me(999)).rejects.toThrow(NotFoundError);
    });
  });
});
