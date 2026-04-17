import { NextResponse } from 'next/server';

const BACKEND_URL = process.env.BACKEND_URL;

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string[] }> }
) {
  // Reconstruir la ruta de la imagen a partir de los segmentos de la URL
  // Si la URL es /api/plots/users/123/plot.webp,
  // params.slug será ['users', '123', 'plot.webp']
  const { slug } = await context.params;
  const imagePath = slug.join('/');

  // Construir la URL completa para pedir la imagen al backend
  const backendImageUrl = `${BACKEND_URL}/static/${imagePath}`;

  try {
    const imageResponse = await fetch(backendImageUrl, {
      cache: 'no-store', 
    });

    if (!imageResponse.ok) {
      return new NextResponse('Image not found on backend.', {
        status: imageResponse.status,
        statusText: imageResponse.statusText,
      });
    }

    // Clonar los headers para mantener el Content-Type, Content-Length, etc.
    const headers = new Headers(imageResponse.headers);
    
    return new NextResponse(imageResponse.body, {
      status: 200,
      headers,
    });
    
  } catch {
    return new NextResponse('Error proxying image request.', { status: 500 });
  }
}