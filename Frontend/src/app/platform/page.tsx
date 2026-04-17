"use client";
{/* lo que se muestra al ingresar a /platform */ }

import SummarizerContent from "@/components/platform/summarizer/Summarizer";
import PersonContent from "@/components/platform/person/Person";
import GoalContent from "@/components/platform/goal/Goal";
import PlotContent from "@/components/platform/plot/Plot";

export default function PlatformPage() {
  return (
    <div className="flex flex-col">
      <SummarizerContent />
      <PersonContent />
      <GoalContent />
      <PlotContent />
    </div>
  );
}
