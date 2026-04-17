"use client";

import React, { useEffect, useState } from "react";
import { Database, ChevronDown, Check } from "lucide-react";
import { usePlatformStore } from "@/store/platformStore";
import { toast } from "sonner";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuSub,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar";

export default function AppSidebarDatasetDropdown() {
  const [datasets, setDatasets] = useState<string[]>([]);
  const { selectedDataset, setDataset } = usePlatformStore();

  useEffect(() => {
    const loadDatasets = async () => {
      try {
        const res = await fetch("/api/get-demo-datasets");
        const data = await res.json();
        if (!res.ok) {
          const msg =
            data?.detail ||
            data?.error ||
            "Error desconocido, por favor notificar al soporte técnico.";
          toast.error("Error al obtener los datasets demos.", {
            description: msg,
          });
          throw new Error(msg);
        }
        setDatasets(data);
      } catch (error) {
        if (error instanceof TypeError) {
          // Server frontend caído o red desconectada
          toast.error("Servidor frontend no disponible", {
            description:
              "No se pudo conectar con el servidor frontend. Intente más tarde o comuníquese con soporte técnico.",
          });
        }
      }
    };

    loadDatasets();
  }, []);

  return (
    <Collapsible className="group/collapsible">
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton asChild>
            <span className="text-sm md:text-base cursor-pointer">
              <Database />
              Elije un dataset
              <ChevronDown
                className="ml-auto transition-transform duration-300 group-data-[state=open]/collapsible:rotate-180"
              />
            </span>
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent
          className="data-[state=closed]:max-h-0 data-[state=open]:max-h-40"
        >
          <SidebarMenuSub>
            {datasets.map((df, idx) => (
              <SidebarMenuSubItem
                key={idx}
                onClick={() => setDataset(df)}
                className="flex items-center justify-between flex-wrap cursor-pointer break-all"
              >
                <span
                  className={`text-xs sm:text-sm ${selectedDataset === df ? "font-semibold" : ""
                    }`}
                >
                  {df}
                </span>
                {selectedDataset === df && (
                  <Check className="w-4 h-4 text-green-400" />
                )}
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  );
};