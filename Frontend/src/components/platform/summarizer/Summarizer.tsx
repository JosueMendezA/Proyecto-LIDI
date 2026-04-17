// siguiendo las guias de table de shadcn https://ui.shadcn.com/docs/components/data-table#basic-table
"use client";

import { useEffect, useState } from "react";
import { SquarePen } from "lucide-react";
import { columns } from "@/components/platform/summarizer/Summarizer_table_columns";
import { DataTable } from "@/components/platform/summarizer/data_table";
import { usePlatformStore, AllThreadsByUser } from "@/store/platformStore";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { zodResolver } from "@hookform/resolvers/zod";
import { ShimmeringText } from "@/components/ui/shimmering-text";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from "@/components/ui/dialog";

export default function SummarizerContent() {
  const {
    selectedDataset,
    uploadedFile,
    selectedSummMethod,
    startSummary,
    summaryData,
    description,
    dataset_id,
    setStartSummary,
    setSummaryData,
    setThreadId,
    setDescription,
    setHideHeader,
    setDatasetId,
  } = usePlatformStore();
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  const FormSummEditSchema = z.object({
    new_desc: z
      .string()
      .trim()
      .superRefine((val, ctx) => {
        const words = val.split(/\s+/).filter(Boolean);

        if (words.length < 2 || words.length > 50) {
          ctx.addIssue({
            code: "custom",
            message: "Debe tener entre 2 y 50 palabras.",
          });
        }

        const longWord = words.find(w => w.length > 50);
        if (longWord) {
          ctx.addIssue({
            code: "custom",
            message: `La palabra "${longWord}" supera los 50 caracteres.`,
          });
        }
      }),
  });


  const editSummDescForm = useForm<z.infer<typeof FormSummEditSchema>>({
    resolver: zodResolver(FormSummEditSchema),
    defaultValues: {
      new_desc: description || "",
    },
  });

  useEffect(() => {
    if (description) {
      editSummDescForm.reset({ new_desc: description });
    }
  }, [description, editSummDescForm, dialogOpen]);

  useEffect(() => {
    if (!startSummary) return;

    const runSummary = async () => {
      setHideHeader(true);
      setIsLoading(true);
      try {
        const formData = new FormData();

        if (uploadedFile) {
          formData.append("file", uploadedFile);
        } else if (selectedDataset) {
          formData.append("dataset_name", selectedDataset);
        }

        formData.append("summary_method", selectedSummMethod || "");

        const raw_result = await fetch("/api/generate-summarize", {
          method: "POST",
          body: formData,
          credentials: "include",
        });

        const result = await raw_result.json();

        if (!raw_result.ok) {
          // Mensaje del fetch al backend ("detail" o "error")
          const msg =
            result?.detail ||
            result?.error ||
            "Error desconocido, por favor notificar al soporte técnico.";

          toast.error("Error al generar el resumen", { description: msg });
          throw new Error(msg);
        }

        // console.log(result);
        setDescription(result["summary"]["llm_desc"]);
        setSummaryData(result["summary"]["df_enriched"]);
        setThreadId(result["thread_id"]);
        setDatasetId(result["dataset_id"]);
        const newThreadPlaceholder = {
          id: result["thread_id"],
          title: result["thread_title"],
          dataset_name: "-",
          created_at: "-",
          updated_at: "-",
        }
        const typedNewThread = newThreadPlaceholder as AllThreadsByUser;
        usePlatformStore.getState().addThread(typedNewThread);

      } catch (error) {
        if (error instanceof TypeError) {
          // Server frontend caído o red desconectada
          toast.error("Servidor frontend no disponible", {
            description: "No se pudo conectar con el servidor frontend. Intente más tarde o comuníquese con soporte técnico.",
          });
        }
        setHideHeader(false);
        setSummaryData(null);
      } finally {
        setIsLoading(false);
        setStartSummary(false);
      }
    };

    runSummary();
  }, [startSummary, selectedDataset, uploadedFile, selectedSummMethod, setStartSummary, setSummaryData, setThreadId, setDescription, setDatasetId, setHideHeader]);

  const handleSummDescChange = async (newDesc: string) => {
    try {
      const raw_response = await fetch("/api/edit-summ-desc", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dataset_id,
          new_description: newDesc,
        }),
      });

      const updatedResponse = await raw_response.json();

      if (!raw_response.ok) {
        const msg =
          updatedResponse?.detail ||
          updatedResponse?.error ||
          "Error desconocido, por favor notificar al soporte técnico.";
        toast.error("Error al editar la descripción del dataset.", {
          description: msg,
        });
        throw new Error(msg);
      }

      toast.success("Descripción del dataset editada correctamente.");
      setDescription(newDesc);
      setDialogOpen(false);
    } catch (error) {
      if (error instanceof TypeError) {
        // Server frontend caído o red desconectada
        toast.error("Servidor frontend no disponible", {
          description: "No se pudo conectar con el servidor frontend. Intente más tarde o comuníquese con soporte técnico.",
        });
      }
    }
  }


  function onSubmit(data: z.infer<typeof FormSummEditSchema>) {
    const newDesc = data.new_desc.trim();
    const oldDesc = (description ?? "").trim();

    // Si no cambia, cerrar el modal
    if (newDesc === oldDesc) {
      setDialogOpen(false);
      return;
    }
    handleSummDescChange(newDesc);
  }

  return (
    <div>
      {isLoading ? (
        <div className="flex h-[70vh] justify-center items-center">
          {/* <Loader2 className="w-8 h-8 animate-spin" /> */}
          <ShimmeringText
            text="LIDI AI está procesando tus datos..."
            // duration={1}
            // shimmeringColor="#ffffff"
            className="text-2xl font-semibold"
            wave
          />
        </div>
      ) : (
        <>
          {summaryData && (
            <>
              <h1 className="self-start text-xs md:text-base font-bold mb-2">Resumen</h1>

              <p className="w-full text-xs md:text-base mb-4">
                {description}

                <SquarePen
                  className="inline-block size-5 ml-1 cursor-pointer hover:scale-110"
                  onClick={() => setDialogOpen(true)}
                />
              </p>

              {/* {console.log("tabla render")} */}
              <DataTable columns={columns} data={summaryData} />
            </>
          )}
          {/* Diálogo para editar resumen generado por IA */}
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogContent className="max-w-5/6">
              <Form {...editSummDescForm}>
                <form onSubmit={editSummDescForm.handleSubmit(onSubmit)}>
                  <DialogHeader>
                    <DialogTitle className="text-sm md:text-base max-w-full mt-3">
                      Editar la descripción del conjunto de datos
                    </DialogTitle>
                  </DialogHeader>

                  <FormField
                    control={editSummDescForm.control}
                    name="new_desc"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Textarea
                            className="min-h-30 w-full text-xs md:text-sm break-normal mt-3"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          Modifica la descripción del dataset si no es acertada.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <DialogFooter className="flex justify-end gap-2 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setDialogOpen(false)}
                      className="text-xs md:text-sm"
                    >
                      Cancelar
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      className="text-xs md:text-sm"
                    >
                      Guardar
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
};