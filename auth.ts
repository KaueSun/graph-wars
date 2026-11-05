import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
export const { handlers, auth, signIn } = NextAuth({
  providers:
    process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET
      ? [GitHub]
      : [],
  session: { strategy: "jwt" },
  callbacks: {
    jwt({ token, account }) {
      if (account)
        token.playerId = `${account.provider}:${account.providerAccountId}`;
      return token;
    },
    session({ session, token }) {
      if (session.user) session.user.id = String(token.playerId ?? token.sub);
      return session;
    },
  },
});
