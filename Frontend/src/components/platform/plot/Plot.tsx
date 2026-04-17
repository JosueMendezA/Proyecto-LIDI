/* eslint-disable @next/next/no-img-element */

"use client";

import { useState, useEffect } from "react";
import { ChartNoAxesCombined, Loader2, Trash } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { usePlatformStore, PlotItem } from "@/store/platformStore";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

// aceptar al menos dos palabras en la edición del plot
const FormPlotEditSchema = z.object({
  change: z
    .string()
    .trim()
    .refine((val) => val.split(/\s+/).filter(Boolean).length >= 2, {
      message: "Al menos dos palabras.",
    }),
});

// codigo agregado por josue m
type PlotHistoryItem = {
  version_number: number;
  action_type: string; //////// generate | edit | repair
  created_at: string | null;
  url: string; ////// public_url relativo (users/.../plots/...webp)
  plot_metadata?: {
    plotPerson?: string;
    plotGoal?: any;
    plotCode?: string;
    gen_prompt?: any;
    edit_prompt?: any;
    repair_prompt?: any;
    public_url?: String;
  };
};

export default function PlotContent() {
  const thread_id = usePlatformStore((s) => s.thread_id);
  const profile = usePlatformStore((s) => s.profile);
  const goal = usePlatformStore((s) => s.goal);
  const plotUrls = usePlatformStore((s) => s.plotUrls);
  const summaryData = usePlatformStore((s) => s.summaryData);

  const [loadingPlot, setLoadingPlot] = useState(false);
  const [loadingEditPlot, setLoadingEditPlot] = useState(false);
  const [selectedImage, setSelectedImage] = useState<PlotItem | null>(null);

  // Historial (versions)
  const [plotHistory, setPlotHistory] = useState<PlotHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    console.log("selectedImage", selectedImage);
  }, [selectedImage]);

  // ✅ Cargar historial cada vez que cambia el plot seleccionado o su updatedAt
  useEffect(() => {
    const loadHistory = async () => {
      const plotId = selectedImage?.plotId;

      if (!plotId) {
        setPlotHistory([]);
        return;
      }

      try {
        setHistoryLoading(true);

        const res = await fetch(
          `/api/get-plot-history?plotId=${encodeURIComponent(plotId)}`,
          { cache: "no-store" }
        );

        if (!res.ok) throw new Error(`get-plot-history ${res.status}`);

        const data = await res.json();
        setPlotHistory(Array.isArray(data) ? data : []);
      } catch (e) {
        console.error("Error cargando historial:", e);
        setPlotHistory([]);
      } finally {
        setHistoryLoading(false);
      }
    };

    loadHistory();
  }, [selectedImage?.plotId, selectedImage?.plotUpdatedAt]);

  //modificacion: ya que aqui se guarda el grafico que el usuario selecciono
  const editPlotForm = useForm<z.infer<typeof FormPlotEditSchema>>({
    resolver: zodResolver(FormPlotEditSchema),
    defaultValues: {
      change: "",
    },
  });

  //------------------------------------------------------------------------------------------
  const handleAIPlots = async () => {
    if (profile && goal) {
      setLoadingPlot(true);
      try {
        const raw_newPlot = await fetch("/api/generate-plot", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            thread_id,
            profile: profile,
            goal: goal
              ? {
                question: goal.question,
                visualization: goal.visualization,
              }
              : null,
            library: "seaborn",
          }),
        });

        const newPlot = await raw_newPlot.json();

        if (!raw_newPlot.ok) {
          const msg =
            newPlot?.detail ||
            newPlot?.error ||
            "Error desconocido, por favor notificar al soporte técnico.";
          toast.error("Error al generar la visualización", {
            description: msg,
          });
          throw new Error(msg);
        }

        usePlatformStore.getState().addPlot(newPlot);
      } catch (error) {
        if (error instanceof TypeError) {
          toast.error("Servidor frontend no disponible", {
            description:
              "No se pudo conectar con el servidor frontend. Intente más tarde o comuníquese con soporte técnico.",
          });
        }
      } finally {
        setLoadingPlot(false);
      }
    } else {
      toast.error("Debes definir tu perfil y objetivo.");
    }
  };

  const handleDeletePlot = async (plotId: string) => {
    try {
      const response = await fetch("/api/delete-plot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ thread_id, plot_id: plotId }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        const msg =
          errorData?.detail ||
          errorData?.error ||
          "Error desconocido, por favor notificar al soporte técnico.";
        toast.error("Error al eliminar el gráfico", {
          description: msg,
        });
        throw new Error(msg);
      }

      usePlatformStore.getState().removePlot(plotId);
      toast.success("Gráfico eliminado correctamente.");
    } catch (error) {
      if (error instanceof TypeError) {
        toast.error("Servidor frontend no disponible", {
          description:
            "No se pudo conectar con el servidor frontend. Intente más tarde o comuníquese con soporte técnico.",
        });
      }
    }
  };

  const handleEditPlot = async (change: string) => {
    setLoadingEditPlot(true);
    if (!selectedImage) return;
    try {
      const raw_updated_plot = await fetch("/api/edit-plot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          thread_id,
          plot_id: selectedImage.plotId,
          instruction: change,
        }),
      });

      const updatedPlot = await raw_updated_plot.json();

      if (!raw_updated_plot.ok) {
        const msg =
          updatedPlot?.detail ||
          updatedPlot?.error ||
          "Error desconocido, por favor notificar al soporte técnico.";
        toast.error("Error al editar el gráfico", {
          description: msg,
        });
        throw new Error(msg);
      }

      usePlatformStore.getState().updatePlot(updatedPlot);
      toast.success("Gráfico editado correctamente.");
      setSelectedImage(updatedPlot);
      editPlotForm.reset();
    } catch (error) {
      if (error instanceof TypeError) {
        toast.error("Servidor frontend no disponible", {
          description:
            "No se pudo conectar con el servidor frontend. Intente más tarde o comuníquese con soporte técnico.",
        });
      }
    } finally {
      setLoadingEditPlot(false);
    }
  };

  function onSubmit(data: z.infer<typeof FormPlotEditSchema>) {
    handleEditPlot(data.change);
  }

  return (
    <div className="flex flex-col items-center justify-center mt-6">
      {summaryData && (
        <>
          <h1 className="self-start text-xs md:text-base font-bold mb-2">
            Construye tu visualización
          </h1>
          <p className="flex items-start text-xs md:text-base font-normal w-full">
            Perfil actual:{" "}
            <span className="ml-2 text-green-500">{profile || ""}</span>
          </p>
          <p className="flex items-start text-xs md:text-base font-normal w-full">
            Objetivo actual:{" "}
            <span className="ml-2 text-green-500">{goal?.question ?? ""}</span>
          </p>
          <div className="flex justify-center items-center w-full py-2">
            <Button
              variant="outline"
              size={"lg"}
              onClick={handleAIPlots}
              className="mt-2 cursor-pointer bg-green-300 opacity-80 hover:bg-green-200"
            >
              {loadingPlot ? (
                <Loader2 className="size-8 p-1 animate-spin relative" />
              ) : (
                <>
                  <ChartNoAxesCombined />
                  Generar gráfico
                </>
              )}
            </Button>
          </div>

          {/* Galería de imágenes generadas (plots) */}
          {plotUrls.length > 0 && (
            <>
              <h2 className="text-xs md:text-base self-start font-bold mb-3">
                Galería de Gráficos
              </h2>
              <div className="w-full max-h-120 overflow-y-auto overflow-x-hidden border-2 rounded-lg">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 p-2">
                  {plotUrls.map((plot) => (
                    <div
                      key={plot.plotId}
                      className="relative group overflow-hidden rounded-lg"
                    >
                      <div className="w-full h-48">
                        <img
                          src={`/api/plots/${plot.url}?v=${plot.plotUpdatedAt}`}
                          alt={`Gráfico ${plot.plotId}`}
                          className="w-full h-full object-cover cursor-pointer transition-transform duration-200 ease-in-out hover:scale-105"
                          onClick={() => setSelectedImage(plot)}
                        />
                      </div>

                      {/* Botón eliminar */}
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="destructive"
                            size={"icon"}
                            className="cursor-pointer absolute top-1 right-1 hover:bg-red-500"
                          >
                            <Trash className="w-3 h-3 md:w-4 md:h-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>¿Está seguro?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Esta acción no se puede deshacer. El gráfico será
                              eliminado permanentemente.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel className="cursor-pointer">
                              Cancelar
                            </AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDeletePlot(plot.plotId)}
                              className="cursor-pointer bg-destructive text-white hover:bg-destructive/70"
                            >
                              Eliminar
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* dialog para ver la imagen en grande */}
          <Dialog open={!!selectedImage} onOpenChange={() => setSelectedImage(null)}>
            <DialogContent className="sm:max-w-[90vw] max-h-[90vh] p-3 overflow-y-auto overflow-x-hidden">
              <DialogHeader className="text-left">
                <DialogTitle>Visualización</DialogTitle>
              </DialogHeader>

              <Tabs defaultValue="vista_previa">
                <TabsList className="sticky top-0 z-30">
                  <TabsTrigger value="vista_previa" className="cursor-pointer">
                    Vista previa
                  </TabsTrigger>
                  <TabsTrigger value="metadata" className="cursor-pointer">
                    Metadata
                  </TabsTrigger>
                  <TabsTrigger value="historial" className="cursor-pointer">
                    Historial
                  </TabsTrigger>
                </TabsList>

                {/* Vista previa + editar */}
                <TabsContent value="vista_previa">
                  <div className="flex flex-col justify-center items-center">
                    <div className="flex justify-end w-full sticky top-0">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            className="cursor-pointer mr-4"
                          >
                            Editar gráfico
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <Form {...editPlotForm}>
                            <form onSubmit={editPlotForm.handleSubmit(onSubmit)}>
                              <DialogHeader>
                                <DialogTitle>Editar gráfico</DialogTitle>
                                <DialogDescription>
                                  Nuestro servicio de Inteligencia Artificial se
                                  encargará de actualizarlo según tus indicaciones.&nbsp;
                                  <span className="text-xs text-red-500">
                                    ¡No olvides guardar el gráfico actual, una vez editado,
                                    no podrás recuperarlo!
                                  </span>
                                </DialogDescription>
                              </DialogHeader>

                              <FormField
                                control={editPlotForm.control}
                                name="change"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel className="mt-2">
                                      Solicita un cambio
                                    </FormLabel>
                                    <FormControl>
                                      <Input
                                        type="text"
                                        placeholder="cámbialo a un gráfico de barras, utiliza colores pasteles...."
                                        {...field}
                                      />
                                    </FormControl>
                                    <FormDescription>
                                      {loadingEditPlot ? (
                                        <span className="flex items-center justify-start">
                                          <Loader2 className="w-6 h-6 mr-2 animate-spin" />
                                          <span> Editando el gráfico, por favor espera...</span>
                                        </span>
                                      ) : (
                                        "Describe el cambio que deseas realizar en el gráfico."
                                      )}
                                    </FormDescription>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />

                              <DialogFooter className="pt-2">
                                <DialogClose asChild>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="cursor-pointer"
                                  >
                                    Cancelar
                                  </Button>
                                </DialogClose>
                                <Button type="submit" size="sm" className="cursor-pointer">
                                  Aplicar
                                </Button>
                              </DialogFooter>
                            </form>
                          </Form>
                        </DialogContent>
                      </Dialog>
                    </div>

                    {selectedImage && (
                      <div className="flex justify-center">
                        <img
                          src={`/api/plots/${selectedImage.url}?v=${selectedImage.plotUpdatedAt}`}
                          alt="Gráfico seleccionado en tamaño grande"
                          className="object-fill"
                        />
                      </div>
                    )}
                  </div>
                </TabsContent>

                {/* Metadata */}
                <TabsContent value="metadata">
                  <div className="flex flex-col p-3 w-full max-w-full">
                    <div>
                      <h2 className="text-lg font-semibold"> Perfil utilizado </h2>
                      <p className="text-green-500">
                        {selectedImage?.plotMetadata?.plotPerson}
                      </p>
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold">
                        Objetivo de visualización utilizado
                      </h2>
                      <p className="text-green-500">
                        {selectedImage?.plotMetadata?.plotGoal?.question}
                      </p>
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold">
                        Código de programación utilizado
                      </h2>
                      <div className="relative mt-2 w-full max-w-full overflow-x-auto rounded-xl bg-zinc-900 text-zinc-100">
                        <pre className="p-4 text-sm whitespace-pre-wrap break-words break-all">
                          <code className="font-mono">
                            {selectedImage?.plotMetadata?.plotCode}
                          </code>
                        </pre>
                        <span className="absolute top-2 right-3 text-xs text-zinc-500">
                          Python code
                        </span>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                {/* Historial */}
                <TabsContent value="historial" className="mt-4">
                  {historyLoading && (
                    <div className="text-sm opacity-70">Cargando historial...</div>
                  )}

                  {!historyLoading && plotHistory.length === 0 && (
                    <div className="text-sm opacity-70">
                      Sin historial aún (todavía no guardamos versiones).
                    </div>
                  )}

                  {!historyLoading && plotHistory.length > 0 && (
                    <div className="space-y-3">
                      {plotHistory.map((h) => (
                        <div
                          key={`${h.version_number}-${h.action_type}-${h.created_at ?? ""}`}
                          className="border rounded p-3"
                        >
                          <div className="text-sm font-medium">
                            Version {h.version_number} · {h.action_type}
                          </div>

                          <div className="text-xs opacity-70">
                            {h.created_at
                              ? new Date(h.created_at).toLocaleString()
                              : "sin fecha"}
                          </div>

                          <div className="mt-2">
                            <img
                              src={`/api/plots/${h.url}?v=${encodeURIComponent(
                                h.created_at ?? String(h.version_number)
                              )}`}
                              className="w-full max-h-64 object-contain"
                              alt={`version-${h.version_number}`}
                            />
                          </div>

                          <div className="mt-3 text-xs space-y-2">
                            <div>
                              <div className="opacity-70">Perfil:</div>
                              <div className="text-green-500">{h.plot_metadata?.plotPerson ?? "-"}</div>
                            </div>

                            <div>
                              <div className="opacity-70">Objetivo:</div>
                              <div className="text-green-500">
                                {h.plot_metadata?.plotGoal?.question ?? "-"}
                              </div>
                            </div>

                            {/* (Opcional) Código de esa versión */}
                            <details className="mt-2">
                              <summary className="cursor-pointer opacity-70">Ver código</summary>
                              <div className="relative mt-2 w-full max-w-full overflow-x-auto rounded-xl bg-zinc-900 text-zinc-100">
                                <pre className="p-3 text-xs whitespace-pre-wrap break-words break-all">
                                  <code className="font-mono">{h.plot_metadata?.plotCode ?? "-"}</code>
                                </pre>
                                <span className="absolute top-2 right-3 text-[10px] text-zinc-500">Python</span>
                              </div>
                            </details>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
} 