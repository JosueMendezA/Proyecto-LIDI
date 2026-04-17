import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const secret = process.env.AUTH_SECRET;
  const backendUrl = process.env.BACKEND_URL;

  if (!secret || !backendUrl) {
    return NextResponse.json({ error: "Configuracion invalida" }, { status: 500 });
  }

  // leer el body tal cual viene (para no romper si no es JSON perfecto)
  const payloadText = await req.text();

  // cookies posibles (https y http)
  const cookieCandidates = ["__Secure-authjs.session-token", "authjs.session-token"];

  let rawJwt =
    (await getToken({ req, secret, raw: true })) as unknown as string | null;

  if (!rawJwt) {
    for (const cookieName of cookieCandidates) {
      rawJwt =
        (await getToken({ req, secret, raw: true, cookieName })) as unknown as
          | string
          | null;
      if (rawJwt) break;
    }
  }

  if (!rawJwt) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  try {
    const cleanBackend = backendUrl.replace(/\/$/, "");

    // NOTAA: IMPORTANTE: aqui debe llamar al BACKEND, no a /api/generate-plot
    const res = await fetch(`${cleanBackend}/generate-plot`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        Authorization: `Bearer ${rawJwt}`,
      },
      body: payloadText,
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