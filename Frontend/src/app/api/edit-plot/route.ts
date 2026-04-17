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

  // El body lo manda Plot.tsx (ej: { plot_id, instruction, thread_id, ... })
  const payload = await req.json();

  // Intentamos cookie https y cookie http (para que no falle a veces)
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

    // OJO: aquí SIEMPRE debe ir el BACKEND, no /api/edit-plot
    const res = await fetch(`${cleanBackend}/edit-plot`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        Authorization: `Bearer ${rawJwt}`,
      },
      body: JSON.stringify(payload),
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