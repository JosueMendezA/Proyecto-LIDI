"use client";
///libreria para mejor robustez
import { toast} from "sonner";
import { useEffect, useState } from "react";
import React from "react";
import AppSidebarDatasetDropdown from "@/components/platform/sidebar/app-sidebar-datasetsDropdown";
import AppSidebarFileUploader from "@/components/platform/sidebar/app-sidebar-fileUploader";
// import AppSidebarMethodSelect from "@/components/platform/sidebar/app-sidebar-summListbox";
import { signOut } from "next-auth/react";
import { Settings, LogOut } from "lucide-react";
import AppSidebarThreads from "@/components/platform/sidebar/app-sidebar-threads";
import { Button } from "@/components/ui/button";
import { usePlatformStore } from "@/store/platformStore";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarHeader,
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  useSidebar,
  SidebarTrigger,
} from "@/components/ui/sidebar";


export default function AppSidebar() {
  const {
    setStartSummary,
    setSummaryData,
    setPlotUrls,
    setProfile,
    setGoal,
  } = usePlatformStore();
  const { open, isMobile } = useSidebar();

  const handleStart = () => {
    setSummaryData(null);
    setStartSummary(true);
    setProfile(null);
    setGoal(null);
    setPlotUrls([]);
  };
  //AQUI guardamos en memoria la lista del historial y la traemos del backend (via proxy).

const [threads, setThreads] = useState<ThreadItem[]>([]);
const [threadsLoading, setThreadsLoading] = useState(false);

useEffect(() => {
  const load = async () => {
    try {
      setThreadsLoading(true);

      // Llama al proxy del frontend que ya autenticamos con cookies/JWT
      const res = await fetch("/api/get-threads-for-user", { cache: "no-store" });
      if (!res.ok) throw new Error(`get-threads-for-user ${res.status}`);

      const data = await res.json();
      setThreads(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error("Error cargando historial:", e);
      setThreads([]);
    } finally {
      setThreadsLoading(false);
    }
  };

    load();
}, []);
//hasta qui llega el nuevo bloque.......

type ThreadItem = {
  id: string;
  title?: string;
  dataset_name?: string;
  created_at?: string;
  updated_at?: string | null;
};
  
  return (
    <Sidebar
      collapsible="icon"
    // className="[--sidebar-width-icon:3rem]"
    >
      <SidebarHeader className="text-lg sm:text-2xl flex items-center">
        {open ? (
          <div className="flex justify-between items-center w-full">
            <span className="whitespace-nowrap">LIDI AI</span>
            {!isMobile && <SidebarTrigger className="cursor-pointer" />}
          </div>
        ) : (
          !isMobile && <SidebarTrigger className="cursor-pointer" />
        )}
      </SidebarHeader>
      {/* usando md para el efecto que al abrir el sidebar en desktop se vea 
      el contenido ya cuando se ha abierto el sidebar y no antes, evitando ese feo scrollbar 
      y la aparicion de letras a medida que se abre el sidebar */}

      {/* <SidebarContent
        className="
        md:opacity-0 
        md:group-data-[state=expanded]:opacity-100 
        md:group-data-[state=expanded]:delay-200
        "
      > */}

      {/* lo siguiente hace lo mismo pero usando el prop isMobile del hook useSidebar */}
      <SidebarContent
        className={`flex flex-col h-full ${!isMobile
          ? "opacity-0 group-data-[state=expanded]:opacity-100 group-data-[state=expanded]:delay-200"
          : ""
          }`}
      >
        {/* Area de trabajo */}
        <SidebarGroup className="group-data-[collapsible=icon]:hidden">
          <SidebarGroupLabel>Área de trabajo</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <AppSidebarDatasetDropdown />
              <AppSidebarFileUploader />
              {/* <AppSidebarMethodSelect /> */}

              <SidebarMenuItem className="flex justify-center mt-2">
                <Button
                  onClick={handleStart}
                  variant="outline"
                  className="cursor-pointer w-5/6"
                >
                  Iniciar
                </Button>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        {/* Área de hilos del usuario */}
        {/* <SidebarGroupLabel className="px-4 py-0">Hilos</SidebarGroupLabel> */}
        <SidebarGroup className="group-data-[collapsible=icon]:hidden overflow-y-auto">
          <SidebarGroupLabel>Historial</SidebarGroupLabel>
.......................          
          
          {threadsLoading && (
            <div className="px-2 py-2 text-sm opacity-70">Cargando...</div>
          )}

          {!threadsLoading && threads.length === 0 && (
            <div className="px-2 py-2 text-sm opacity-70">Sin historial</div>
          )}
          
          {threads.map((t) => (
            <button
              key={t.id}
              className="w-full text-left px-2 py-2 rounded hover:bg-muted"
              onClick={() => console.log("Thread seleccionado:", t.id)}
            >
              <div className="text-sm font-medium">
                {t.title ?? `Thread ${t.id.slice(0, 6)}`}
              </div>

              <div className="text-xs opacity-70">
                {t.dataset_name ?? ""}
                {t.created_at ? ` · ${new Date(t.created_at).toLocaleString()}` : ""}
              </div>
            </button>
          ))}
....................... 
          <SidebarGroupContent>
            <AppSidebarThreads />
          </SidebarGroupContent>
        </SidebarGroup>

      </SidebarContent>

      {/* Footer y configuraciones */}
      <SidebarFooter className="border-t-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton asChild>
                  <span className="text-sm md:text-base cursor-pointer flex items-center gap-2">
                    <Settings className="w-4 h-4" />
                    Configuración
                  </span>
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-48">
                <DropdownMenuItem
                  className="cursor-pointer text-red-600 hover:bg-red-50"
                  onClick={() => signOut({ callbackUrl: "/login" })}
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Cerrar sesión</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
};