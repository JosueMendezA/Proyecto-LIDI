"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function MainPage() {
  const router = useRouter();

  useEffect(() => {
    // Redirige a /landing automáticamente
    router.push("/landing");
  }, [router]);

  return (
    <div className="flex flex-col items-center justify-center h-screen">
      Cargando...
    </div>
  );
}
