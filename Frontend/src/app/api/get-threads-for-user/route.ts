import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const secret = process.env.AUTH_SECRET;
  const backendUrl = process.env.BACKEND_URL;

  if (!secret || !backendUrl) {
    return NextResponse.json({ error: "Configuracion invalida" }, { status: 500 });
  }

  // Intentamos cookie https y cookie http (para que no falle "a veces")
  const cookieCandidates = ["__Secure-authjs.session-token", "authjs.session-token"];

  let rawJwt: string | null = null;

  // 1) intenta con default (sin cookieName) primero
  rawJwt = (await getToken({ req, secret, raw: true })) as unknown as string | null;

  // 2) si no sale, prueba cookies conocidas
  if (!rawJwt) {
    for (const cookieName of cookieCandidates) {
      rawJwt = (await getToken({
        req,
        secret,
        raw: true,
        cookieName,
      })) as unknown as string | null;

      if (rawJwt) break;
    }
  }

  if (!rawJwt) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  try {
    const cleanBackend = backendUrl.replace(/\/$/, "");

    const res = await fetch(`${cleanBackend}/get-all-threads`, {
      headers: {
        Authorization: `Bearer ${rawJwt}`,
      },
      cache: "no-store",
    });

    const body = await res.text();

    return new NextResponse(body, {
      status: res.status,
      headers: {
        "content-type": res.headers.get("content-type") ?? "application/json",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: "No se pudo conectar con el backend", details: String(err) },
      { status: 503 }
    );
  }
}
