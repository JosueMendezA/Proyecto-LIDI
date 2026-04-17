import { NextResponse } from "next/server";

export async function GET() {
  const backendUrl = process.env.BACKEND_URL;
  try {
    const res = await fetch(`${backendUrl}/api/demo_datasets`);
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      { error: "No se pudo conectar con el servidor del backend. Intente más tarde o contáctese con el soporte técnico." },
      { status: 503 }
    );
  }
}
