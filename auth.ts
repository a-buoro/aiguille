import NextAuth from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import Google from "next-auth/providers/google";
import Nodemailer from "next-auth/providers/nodemailer";
import { prisma } from "@/lib/prisma";
import { ensureProfileForUser } from "@/lib/auth/ensure-profile";
import { isGoogleAuthConfigured } from "@/lib/auth/google-config";

const TWO_DAYS_IN_SECONDS = 2 * 24 * 60 * 60;

const emailServer =
  process.env.EMAIL_SERVER ?? "smtp://127.0.0.1:1025";
const emailFrom =
  process.env.EMAIL_FROM ?? "L'Aiguille <dev@localhost>";

const authSecret =
  process.env.AUTH_SECRET ??
  process.env.NEXTAUTH_SECRET ??
  (process.env.NODE_ENV === "development"
    ? "aiguille-dev-auth-secret-min-32-chars-do-not-use-in-production"
    : undefined);

const googleProvider = isGoogleAuthConfigured()
  ? Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    })
  : null;

/** True when Google OAuth is wired in Auth.js (both env vars set). */
export const googleAuthEnabled = Boolean(googleProvider);

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: authSecret,
  adapter: PrismaAdapter(prisma),
  trustHost: true,
  // Fixed 48h session lifetime. Matching `updateAge` prevents silent extension
  // on regular activity so users are asked to sign in again every two days.
  session: {
    strategy: "database",
    maxAge: TWO_DAYS_IN_SECONDS,
    updateAge: TWO_DAYS_IN_SECONDS,
  },
  pages: {
    signIn: "/memories/sign-in",
  },
  providers: [
    ...(googleProvider ? [googleProvider] : []),
    Nodemailer({
      server: emailServer,
      from: emailFrom,
    }),
  ],
  events: {
    async createUser({ user }) {
      if (user.id && user.email) {
        await ensureProfileForUser({
          userId: user.id,
          email: user.email,
          name: user.name,
        });
      }
    },
  },
  callbacks: {
    async session({ session, user }) {
      if (session.user) {
        session.user.id = user.id;
      }
      return session;
    },
    async signIn({ user, email }) {
      // Magic-link step 1: no User row yet.
      if (email?.verificationRequest === true) {
        return true;
      }
      // Magic-link step 2 (callback): Auth.js calls signIn *before* adapter creates
      // the User. Provisional UUID has no FK target — skip until `createUser` event.
      if (!user.id || !user.email) {
        return true;
      }
      const userRow = await prisma.user.findUnique({
        where: { id: user.id },
        select: { id: true },
      });
      if (!userRow) {
        return true;
      }
      await ensureProfileForUser({
        userId: user.id,
        email: user.email,
        name: user.name,
      });
      return true;
    },
  },
});
