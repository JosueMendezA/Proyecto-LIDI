//Archivo nuevo creado por josue
import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const plotId = searchParams.get("plotId");

  const secret = process.env.AUTH_SECRET;
  const backendUrl = process.env.BACKEND_URL;

  if (!plotId) {
    return NextResponse.json({ error: "Falta plotId" }, { status: 400 });
  }

  if (!secret || !backendUrl) {
    return NextResponse.json({ error: "Configuracion invalida" }, { status: 500 });
  }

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
    const safePlotId = encodeURIComponent(plotId);

    // backend espera plot_id
    const res = await fetch(
      `${cleanBackend}/get-plot-history?plot_id=${safePlotId}`,
      {
        headers: { Authorization: `Bearer ${rawJwt}` },
        cache: "no-store",
      }
    );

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