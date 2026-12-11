import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { AdminUser } from "./types";
import { isHashedPassword, verifyPassword } from "./password";

function getJwtSecret(): Uint8Array {
  const secret = process.env.ADMIN_JWT_SECRET;
  if (secret && secret.trim().length >= 16) {
    return new TextEncoder().encode(secret.trim());
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("ADMIN_JWT_SECRET environment variable must be configured in production.");
  }
  return new TextEncoder().encode("dev_only_ignou_admin_jwt_secret_change_in_prod");
}

export const COOKIE_NAME = "ignou_admin_session";

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: "admin" | "superadmin" | "counselor" | "editor";
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    return {
      userId: payload.userId as string,
      email: payload.email as string,
      name: payload.name as string,
      role: (payload.role as SessionPayload["role"]) || "admin",
    };
  } catch {
    return null;
  }
}

export async function getAdminFromRequest(request?: NextRequest): Promise<AdminUser | null> {
  try {
    let token: string | undefined;
    if (request) {
      token = request.cookies.get(COOKIE_NAME)?.value;
    }
    if (!token) {
      try {
        const cookieStore = await cookies();
        token = cookieStore.get(COOKIE_NAME)?.value;
      } catch {
        return null;
      }
    }
    if (!token) return null;

    const payload = await verifySessionToken(token);
    if (!payload || !payload.email) return null;

    return {
      id: payload.userId,
      email: payload.email,
      name: payload.name || "Administrator",
      role: payload.role || "admin",
    };
  } catch {
    return null;
  }
}

export async function getCurrentAdmin(): Promise<AdminUser | null> {
  return getAdminFromRequest();
}

export async function verifyAdminCredentials(
  email: string,
  plainPassword: string
): Promise<{ user: AdminUser | null; error?: string }> {
  const cleanEmail = email.trim().toLowerCase();

  try {
    const { getAdminByEmail, upgradeStoredAdminPasswordHash } = await import("./admin-data");
    const storedUser = await getAdminByEmail(cleanEmail);
    if (storedUser) {
      if (!verifyPassword(plainPassword, storedUser.password)) {
        return { user: null, error: "Invalid email or password." };
      }

      // Transparently upgrade legacy plain-text password to scrypt hash on login
      if (!isHashedPassword(storedUser.password)) {
        await upgradeStoredAdminPasswordHash(storedUser.email, plainPassword).catch(() => {});
      }

      return {
        user: {
          id: storedUser.id,
          email: storedUser.email,
          name: storedUser.name,
          role: storedUser.role,
        },
      };
    }
  } catch (e) {
    console.error("Error reading stored admin user:", e);
  }

  return { user: null, error: "Invalid email or password." };
}
