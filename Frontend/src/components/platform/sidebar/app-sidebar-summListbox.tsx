"use client";

import * as React from "react";
import { SidebarMenuItem, SidebarMenuButton } from "@/components/ui/sidebar";
import { Sparkle } from "lucide-react";
import { usePlatformStore } from "@/store/platformStore";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const summMethodOptions = [
  { id: 1, method: "LLM" },
  { id: 2, method: "Por defecto" },
  { id: 3, method: "Columnas" },
];


export default function AppSidebarMethodSelect() {
  const { selectedSummMethod, setSummMethod } = usePlatformStore();

  return (
    <SidebarMenuItem>
      <SidebarMenuButton className="pointer-events-none" asChild>
        <span className="text-sm md:text-base">
          <Sparkle />
          Método de resumen
        </span>
      </SidebarMenuButton>
        <Select
          value={selectedSummMethod || undefined}
          onValueChange={(val) => setSummMethod(val)}
        >
          <SelectTrigger className="w-full h-30 cursor-pointer">
            <SelectValue placeholder="LLM" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {summMethodOptions.map((opt) => (
                <SelectItem key={opt.id} value={opt.method}>
                  {opt.method}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
    </SidebarMenuItem>
  );
};