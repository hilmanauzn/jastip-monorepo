import { Router, type Response } from 'express';
import type { Router as RouterType } from 'express';
import { z } from 'zod';
import {
  createStaffAccessToken,
  createStaffRefreshToken,
  createSelectTenantToken,
  normalizeEmail,
  verifyPassword,
  verifyAnyToken,
  verifySelectTenantToken,
  verifyStaffAccessToken,
  verifyStaffRefreshToken,
} from '@jastip/auth';
import { prisma } from '../lib/prisma';
import { asyncHandler, forbidden, notFound, ok, parse, unauthorized } from '../lib/http';
import { bearerToken, type RequestContext } from '../lib/context';
import { serializeMembership, serializeStaffUser } from '../lib/serialize';

export const authRouter: RouterType = Router();

function setCookies(res: Response, accessToken: string, refreshToken: string): void {
  const secure = process.env.NODE_ENV === 'production';
  res.cookie('access_token', accessToken, { httpOnly: true, secure, sameSite: 'lax', maxAge: 15 * 60 * 1000 });
  res.cookie('refresh_token', refreshToken, { httpOnly: true, secure, sameSite: 'lax', maxAge: 7 * 24 * 60 * 60 * 1000 });
}

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const selectTenantSchema = z.object({
  tenantId: z.string().min(1),
});

const refreshSchema = z.object({
  refreshToken: z.string().optional(),
});

authRouter.post(
  '/login',
  asyncHandler(async (req, res) => {
    const body = parse(loginSchema, req.body);
    const email = normalizeEmail(body.email) ?? body.email.trim().toLowerCase();

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) throw unauthorized('Email atau password salah', 'INVALID_CREDENTIALS');
    if (user.status !== 'ACTIVE') throw forbidden('Akun dinonaktifkan');
    const valid = await verifyPassword(body.password, user.passwordHash);
    if (!valid) throw unauthorized('Email atau password salah', 'INVALID_CREDENTIALS');

    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

    if (user.platformRole === 'SUPER_ADMIN') {
      const accessToken = await createStaffAccessToken(user, null);
      const refreshToken = await createStaffRefreshToken(user, null);
      setCookies(res, accessToken, refreshToken);
      ok(res, {
        accessToken,
        refreshToken,
        user: serializeStaffUser(user),
        memberships: [],
        requiresTenantSelection: false,
        activeContext: { platformRole: 'SUPER_ADMIN', activeTenantId: null, membershipRole: null },
      });
      return;
    }

    const memberships = await prisma.tenantMembership.findMany({
      where: { userId: user.id, status: 'ACTIVE', tenant: { status: 'ACTIVE' } },
      include: { tenant: true },
      orderBy: { createdAt: 'asc' },
    });

    if (memberships.length === 0) {
      throw forbidden('Akun belum memiliki membership tenant aktif');
    }

    if (memberships.length === 1) {
      const membership = memberships[0];
      const accessToken = await createStaffAccessToken(user, {
        tenantId: membership.tenantId,
        role: membership.role,
        tenantSlug: membership.tenant.slug,
      });
      const refreshToken = await createStaffRefreshToken(user, {
        tenantId: membership.tenantId,
        role: membership.role,
        tenantSlug: membership.tenant.slug,
      });
      setCookies(res, accessToken, refreshToken);
      ok(res, {
        accessToken,
        refreshToken,
        user: serializeStaffUser(user),
        activeContext: {
          platformRole: 'MEMBER',
          activeTenantId: membership.tenantId,
          tenantId: membership.tenantId,
          tenantSlug: membership.tenant.slug,
          tenantName: membership.tenant.name,
          membershipRole: membership.role,
          role: membership.role,
        },
        memberships: memberships.map((m) => serializeMembership({ ...m, user: null })),
        requiresTenantSelection: false,
      });
      return;
    }

    const selectionToken = await createSelectTenantToken(user);
    ok(res, {
      selectionToken,
      user: serializeStaffUser(user),
      memberships: memberships.map((m) => serializeMembership({ ...m, user: null })),
      requiresTenantSelection: true,
    });
  })
);

authRouter.post(
  '/select-tenant',
  asyncHandler(async (req, res) => {
    const token = bearerToken(req);
    if (!token) throw unauthorized();
    const claims = await verifySelectTenantToken(token).catch(() => verifyStaffAccessToken(token)).catch(() => {
      throw unauthorized('Token tidak valid');
    });
    const { userId } = claims;
    const body = parse(selectTenantSchema, req.body);
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.status !== 'ACTIVE' || user.sessionVersion !== claims.sessionVersion || user.platformRole !== claims.platformRole) {
      throw unauthorized('Sesi tidak valid');
    }
    if (user.platformRole !== 'MEMBER') throw forbidden('Super Admin tidak memilih tenant');

    const membership = await prisma.tenantMembership.findUnique({
      where: { tenantId_userId: { tenantId: body.tenantId, userId } },
      include: { tenant: true },
    });
    if (!membership || membership.status !== 'ACTIVE' || membership.tenant.status !== 'ACTIVE') {
      throw notFound('Membership aktif tidak ditemukan');
    }

    const accessToken = await createStaffAccessToken(user, {
      tenantId: membership.tenantId,
      role: membership.role,
      tenantSlug: membership.tenant.slug,
    });
    const refreshToken = await createStaffRefreshToken(user, {
      tenantId: membership.tenantId,
      role: membership.role,
      tenantSlug: membership.tenant.slug,
    });
    setCookies(res, accessToken, refreshToken);
    ok(res, {
      accessToken,
      refreshToken,
      user: serializeStaffUser(user),
      activeContext: {
        platformRole: 'MEMBER',
        activeTenantId: membership.tenantId,
        tenantId: membership.tenantId,
        tenantSlug: membership.tenant.slug,
        tenantName: membership.tenant.name,
        membershipRole: membership.role,
        role: membership.role,
      },
    });
  })
);

authRouter.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    const body = parse(refreshSchema, req.body);
    const token = body.refreshToken || (req as RequestContext & { cookies?: Record<string, string> }).cookies?.refresh_token;
    if (!token) throw unauthorized('Refresh token wajib');
    let claims;
    try {
      claims = await verifyStaffRefreshToken(token);
    } catch {
      throw unauthorized('Refresh token tidak valid');
    }
    const user = await prisma.user.findUnique({ where: { id: claims.userId } });
    if (!user || user.status !== 'ACTIVE' || user.sessionVersion !== claims.sessionVersion || user.platformRole !== claims.platformRole) {
      throw unauthorized('Sesi tidak valid');
    }

    let membership: { tenantId: string; role: string; tenant: { slug: string; status: string } } | null = null;
    if (claims.activeTenantId) {
      if (user.platformRole !== 'MEMBER') throw unauthorized('Konteks tenant tidak valid');
      const found = await prisma.tenantMembership.findUnique({
        where: { tenantId_userId: { tenantId: claims.activeTenantId, userId: user.id } },
        include: { tenant: true },
      });
      if (!found || found.status !== 'ACTIVE' || found.tenant.status !== 'ACTIVE' || found.role !== claims.membershipRole) {
        throw unauthorized('Membership tidak aktif');
      }
      membership = found;
    } else if (user.platformRole !== 'SUPER_ADMIN') {
      throw unauthorized('Konteks tenant hilang');
    }

    const accessToken = await createStaffAccessToken(
      user,
      membership ? { tenantId: membership.tenantId, role: membership.role, tenantSlug: membership.tenant.slug } : null
    );
    const refreshToken = await createStaffRefreshToken(
      user,
      membership ? { tenantId: membership.tenantId, role: membership.role, tenantSlug: membership.tenant.slug } : null
    );
    setCookies(res, accessToken, refreshToken);
    ok(res, { accessToken, refreshToken });
  })
);

authRouter.post(
  '/logout',
  asyncHandler(async (req, res) => {
    const token = bearerToken(req) || req.cookies?.refresh_token;
    if (!token) throw unauthorized();
    const claims = await verifyAnyToken(token).catch(() => { throw unauthorized('Token tidak valid'); });
    if (claims.kind !== 'staff') throw unauthorized();
    await prisma.user.updateMany({
      where: { id: claims.userId, sessionVersion: claims.sessionVersion },
      data: { sessionVersion: { increment: 1 } },
    });
    res.clearCookie('access_token');
    res.clearCookie('refresh_token');
    ok(res, { loggedOut: true });
  })
);

authRouter.get(
  '/me',
  asyncHandler(async (req, res) => {
    const token = bearerToken(req);
    if (!token) throw unauthorized();
    let claims;
    try {
      claims = await verifyStaffAccessToken(token);
    } catch {
      throw unauthorized('Token tidak valid');
    }
    const user = await prisma.user.findUnique({ where: { id: claims.userId } });
    if (!user || user.status !== 'ACTIVE' || user.sessionVersion !== claims.sessionVersion || user.platformRole !== claims.platformRole) {
      throw unauthorized('Sesi tidak valid');
    }
    const memberships = await prisma.tenantMembership.findMany({
      where: { userId: user.id, status: 'ACTIVE', tenant: { status: 'ACTIVE' } },
      include: { tenant: true },
      orderBy: { createdAt: 'asc' },
    });
    if (user.platformRole === 'MEMBER' && !memberships.some(m => m.tenantId === claims.activeTenantId && m.role === claims.membershipRole)) {
      throw unauthorized('Membership tidak aktif');
    }
    ok(res, {
      user: serializeStaffUser(user),
      activeContext: {
        platformRole: user.platformRole,
        activeTenantId: claims.activeTenantId,
        membershipRole: claims.membershipRole,
        tenantSlug: claims.tenantSlug,
      },
      memberships: memberships.map((m) => serializeMembership({ ...m, user: null })),
    });
  })
);
