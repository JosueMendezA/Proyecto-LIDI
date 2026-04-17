import { NextResponse } from "next/server";

export function middleware() {
  // solo permite el matcher, no hace nada más
  return NextResponse.next();
}

export const config = {
  matcher: [
    // Aplica el middleware a todas las rutas dinámicas
    // (sin interferir con /api, assets, ni imágenes estáticas)
    "/((?!api|_next/static|_next/image|.*\\.(?:png|jpg|jpeg|svg|ico|webp|css|js)$).*)",
  ],
};
