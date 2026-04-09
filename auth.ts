import NextAuth from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import Nodemailer from "next-auth/providers/nodemailer";
import { prisma } from "@/lib/prisma";
import { ensureProfileForUser } from "@/lib/auth/ensure-profile";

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

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: authSecret,
  adapter: PrismaAdapter(prisma),
  trustHost: true,
  session: { strategy: "database" },
  pages: {
    signIn: "/memories/sign-in",
  },
  providers: [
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
    async signIn({ user }) {
      if (user.id && user.email) {
        await ensureProfileForUser({
          userId: user.id,
          email: user.email,
          name: user.name,
        });
      }
      return true;
    },
  },
});
