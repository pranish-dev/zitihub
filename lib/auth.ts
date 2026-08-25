import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

// Dedicated cookie namespace: bumping this name instantly invalidates any
// stale cookies signed/encrypted with a previous secret, avoiding
// "no matching decryption secret" noise entirely.
const USE_SECURE_COOKIES = (process.env.AUTH_URL ?? "").startsWith("https://");

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET,
  trustHost: true,
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  },
  cookies: {
    sessionToken: {
      name: `${USE_SECURE_COOKIES ? "__Secure-" : ""}zitihub.session-token`,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: USE_SECURE_COOKIES,
      },
    },
  },
  logger: {
    error(error) {
      // Stale/undecodable session cookies are handled gracefully
      // (treated as signed-out) — don't spam the console for them.
      const type = (error as unknown as { type?: string }).type;
      if (type === "JWTSessionError") return;
      console.error(error);
    },
    warn(code) {
      console.warn(code);
    },
    debug() {},
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    Credentials({
      credentials: {
        email: {},
        password: {},
      },
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;

        const user = await db.user.findUnique({
          where: { email: parsed.data.email.toLowerCase() },
        });
        if (!user) return null;
        if (user.isSuspended) return null;

        const valid = await bcrypt.compare(
          parsed.data.password,
          user.passwordHash,
        );
        if (!valid) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.displayName,
          image: user.avatarUrl,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) {
        try {
          const dbUser = await db.user.findUnique({
            where: { id: user.id },
            select: {
              id: true,
              username: true,
              displayName: true,
              role: true,
              badge: true,
              isSuspended: true,
            },
          });
          if (dbUser) {
            if (dbUser.isSuspended) {
              // Kill the token — suspended users cannot hold sessions.
              return {};
            }
            token.uid = dbUser.id;
            token.username = dbUser.username;
            token.role = dbUser.role;
            token.badge = dbUser.badge;
          }
        } catch {
          // Database hiccup — keep the existing token claims rather than
          // failing the whole request with JWTSessionError.
          return token;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (token.uid) {
        session.user.id = token.uid as string;
        session.user.username = token.username as string | undefined;
        session.user.role = token.role as "USER" | "MAINTAINER" | "ADMIN";
        session.user.badge = token.badge as
          | "COMMUNITY_MAINTAINER"
          | "VERIFIED_MAINTAINER"
          | "OFFICIAL_PROJECT"
          | "UNOFFICIAL_BUILD";
      }
      return session;
    },
  },
});
