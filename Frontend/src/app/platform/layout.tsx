"use client";

import AppSidebar from "@/components/platform/sidebar/app-sidebar";
import Header from "@/components/platform/header/Header";
import HeaderBanner from "@/components/platform/header/HeaderBanner";
import { SidebarProvider } from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/sonner";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function PlatformLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
    }
  }, [status, router]);

  return (
    <SidebarProvider>
      <main className="flex w-screen h-screen overflow-hidden">
        <AppSidebar />

        <div className="flex flex-col min-w-0 size-full">
          <HeaderBanner />
          <div className="flex flex-col h-full pt-4 pb-8 px-6 md:px-10 overflow-y-auto">
            <Header />
            {children}
          </div>
        </div>
      </main>

      <Toaster richColors />
    </SidebarProvider>
  );
}
