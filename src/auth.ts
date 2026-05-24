import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

const allowedEmails = (process.env.ALLOWED_EMAILS ?? "")
  .split(",")
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Google({
      // Force account chooser so wrong account can be switched
      authorization: {
        params: {
          prompt: "select_account",
        },
      },
    }),
  ],
  callbacks: {
    async signIn({ user }) {
      if (allowedEmails.length === 0) {
        // Fail closed: if no whitelist is configured, no one can sign in.
        return false;
      }
      const email = user?.email?.toLowerCase();
      if (!email) return false;
      return allowedEmails.includes(email);
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
});
