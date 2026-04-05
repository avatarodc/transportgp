import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { PrismaClient } from '@prisma/client';
import prisma from '../config/prisma';
import { env } from '../config/env';
import type { JwtPayload } from '../types';
import { ConflictError, NotFoundError, UnauthorizedError } from '../errors/AppError';
import type { RegisterInput, LoginInput, UpdateProfileInput } from '../schemas/auth.schema';

const SAFE_SELECT = {
  id: true, name: true, email: true, phone: true, role: true, active: true, createdAt: true,
} as const;

// Durée en millisecondes pour le refresh token (parse "30d", "7d", etc.)
function parseDuration(s: string): number {
  const n = parseInt(s);
  if (s.endsWith('d')) return n * 24 * 60 * 60 * 1000;
  if (s.endsWith('h')) return n * 60 * 60 * 1000;
  if (s.endsWith('m')) return n * 60 * 1000;
  return n * 1000;
}

export class AuthService {
  constructor(private readonly db: PrismaClient = prisma) {}

  // ── Génération des tokens ──────────────────────────────────────────────────
  private generateAccessToken(user: { id: number; email: string; role: string; name: string }): string {
    const payload: JwtPayload = { id: user.id, email: user.email, role: user.role as JwtPayload['role'], name: user.name };
    return jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN as `${number}${'s'|'m'|'h'|'d'}` });
  }

  private async generateRefreshToken(userId: number): Promise<string> {
    const raw   = crypto.randomBytes(40).toString('hex');
    const hash  = crypto.createHash('sha256').update(raw).digest('hex');
    const expiresAt = new Date(Date.now() + parseDuration(env.REFRESH_TOKEN_EXPIRES_IN));

    await this.db.refreshToken.create({ data: { userId, tokenHash: hash, expiresAt } });
    return raw;
  }

  // ── Auth ───────────────────────────────────────────────────────────────────
  async register(data: RegisterInput) {
    const exists = await this.db.user.findUnique({ where: { email: data.email } });
    if (exists) throw new ConflictError('Un compte existe déjà avec cet email.');

    const hash = await bcrypt.hash(data.password, 10);
    const user = await this.db.user.create({
      data:   { name: data.name, email: data.email, password: hash, phone: data.phone, role: data.role },
      select: SAFE_SELECT,
    });

    const token        = this.generateAccessToken(user);
    const refreshToken = await this.generateRefreshToken(user.id);
    return { token, refreshToken, user };
  }

  async login(data: LoginInput) {
    const user = await this.db.user.findUnique({ where: { email: data.email } });
    if (!user || !user.active) throw new UnauthorizedError('Email ou mot de passe incorrect.');

    const valid = await bcrypt.compare(data.password, user.password);
    if (!valid) throw new UnauthorizedError('Email ou mot de passe incorrect.');

    const { password: _pw, ...safeUser } = user;
    const token        = this.generateAccessToken(safeUser);
    const refreshToken = await this.generateRefreshToken(user.id);
    return { token, refreshToken, user: safeUser };
  }

  async refresh(rawToken: string) {
    const hash   = crypto.createHash('sha256').update(rawToken).digest('hex');
    const stored = await this.db.refreshToken.findFirst({ where: { tokenHash: hash } });

    if (!stored || stored.expiresAt < new Date()) {
      if (stored) await this.db.refreshToken.delete({ where: { id: stored.id } });
      throw new UnauthorizedError('Refresh token invalide ou expiré.');
    }

    // Rotation : supprime l'ancien token et en génère un nouveau
    await this.db.refreshToken.delete({ where: { id: stored.id } });

    const user = await this.db.user.findUnique({ where: { id: stored.userId }, select: SAFE_SELECT });
    if (!user || !user.active) throw new UnauthorizedError('Compte introuvable ou désactivé.');

    const token           = this.generateAccessToken(user);
    const newRefreshToken = await this.generateRefreshToken(user.id);
    return { token, refreshToken: newRefreshToken, user };
  }

  async logout(rawToken: string) {
    const hash = crypto.createHash('sha256').update(rawToken).digest('hex');
    await this.db.refreshToken.deleteMany({ where: { tokenHash: hash } });
  }

  // ── Profil ─────────────────────────────────────────────────────────────────
  async me(id: number) {
    const user = await this.db.user.findUnique({ where: { id }, select: SAFE_SELECT });
    if (!user) throw new NotFoundError('Utilisateur');
    return user;
  }

  async updateProfile(id: number, data: UpdateProfileInput) {
    try {
      return await this.db.user.update({
        where:  { id },
        data:   {
          ...(data.name  !== undefined ? { name: data.name }   : {}),
          ...(data.phone !== undefined ? { phone: data.phone } : {}),
        },
        select: SAFE_SELECT,
      });
    } catch {
      throw new NotFoundError('Utilisateur');
    }
  }
}

export const authService = new AuthService();
