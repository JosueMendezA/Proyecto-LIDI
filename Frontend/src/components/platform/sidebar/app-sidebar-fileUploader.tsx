"use client";

import React from "react";
import { Upload, ChevronDown } from "lucide-react";
import Dropzone from "@/components/ui/dropzone";
import { usePlatformStore } from "@/store/platformStore";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { SidebarMenuItem, SidebarMenuButton } from "@/components/ui/sidebar";

export default function AppSidebarFileUploader() {
  const { setFile, uploadedFile } = usePlatformStore();

  return (
    <Collapsible
      className="group/collapsible"
    >
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton asChild>
            <span className="text-sm md:text-base cursor-pointer">
              <Upload />
              Sube tu dataset
              <ChevronDown
                className="ml-auto transition-transform duration-300 group-data-[state=open]/collapsible:rotate-180"
              />
            </span>
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent className="max-h-30 overflow-auto">
          <div className="p-2 break-all">
            <Dropzone onFileSelected={setFile} uploadedFile={uploadedFile} />
          </div>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  );
};