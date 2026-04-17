import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import jwt from "jsonwebtoken";
import { JWT } from "next-auth/jwt";

export const { auth, handlers, signIn, signOut } = NextAuth({
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  session: {
    strategy: "jwt",
    // maxAge: 0.10 * 60,
    maxAge: 3 * 24 * 60 * 60,
  },
  secret: process.env.AUTH_SECRET,

  // Configuración de cookies para Auth.js v5
  cookies: {
    sessionToken: {
      name: "__Secure-authjs.session-token",
      options: {
        httpOnly: true,
        sameSite: 'strict',
        path: '/',
        secure: true
      },
    },
  },

  jwt: {
    // maxAge: 0.10 * 60,
    maxAge: 3 * 24 * 60 * 60,
    encode: async ({ secret, token }) => {
      const payload = {
        ...token,
        iat: Math.floor(Date.now() / 1000),
      };

      return jwt.sign(payload, secret as string, {
        algorithm: "HS256",
      });
    },
    decode: async ({ secret, token }) => {
      return jwt.verify(token!, secret as string, {
        algorithms: ["HS256"],
      }) as JWT;
    },
  },

  callbacks: {
    async jwt({ token, account, profile }) {
      // Primera vez que inicia sesión
      if (account && profile) {
        token.email = profile.email;
        token.name = profile.name;
        token.picture = profile.picture;
        token.sub = profile.sub ?? undefined;
      }
      return token;
    },

    async session({ session, token }) {
      // Pasar info del token a la sesión para uso en el frontend
      if (token) {
        session.user.email = token.email as string;
        session.user.name = token.name as string;
        session.user.image = token.picture as string;
      }
      return session;
    },
  },
});