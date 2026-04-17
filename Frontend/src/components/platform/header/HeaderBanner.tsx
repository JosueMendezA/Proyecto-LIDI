/* eslint-disable @next/next/no-img-element */

import { useSidebar, SidebarTrigger } from "@/components/ui/sidebar";

export default function HeaderBanner() {
  const {
    isMobile,
  } = useSidebar();

  return (
    <div className="bg-gray-600 px-2 py-1 flex flex-wrap items-center justify-between">
      {isMobile && (
        <SidebarTrigger className="cursor-pointer text-white" />
      )}
      <img
        src="/images/logo_uda.png"
        alt="Logo UDA"
        className="object-cover h-5 md:h-6"
      />
      <img
        src="/images/logo_lidi_blanco.png"
        alt="Logo LIDI"
        className="object-cover h-9 md:h-11"
      />
    </div>
  );
};