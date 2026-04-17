"use client";

import { useEffect, useRef, useState } from "react";
import { usePlatformStore, AllThreadsByUser } from "@/store/platformStore";
import { SidebarMenuButton } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { MoreHorizontal } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { useSidebar } from "@/components/ui/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormMessage,
} from "@/components/ui/form";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    DropdownMenuGroup
} from "@/components/ui/dropdown-menu";

const FormThreadEditSchema = z.object({
  new_title: z
    .string()
    .trim()
    .superRefine((val, ctx) => {
      const words = val.split(/\s+/).filter(Boolean);

      if (words.length < 1 || words.length > 10) {
        ctx.addIssue({
          code: "custom",
          message: "Debe tener entre 1 y 10 palabras.",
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


export default function AppSidebarThreads() {
    const {
        allThreads,
        setAllThreads,
        setSummaryData,
        setDescription,
        setThreadId,
        setProfile,
        setGoal,
        setPlotUrls,
        setHideHeader,
        setProfiles,
        setGoals,
        setDatasetId,
    } = usePlatformStore();


    useEffect(() => {
        (async () => {
            try {
                const raw_result = await fetch("/api/get-threads-for-user");
                const result = await raw_result.json();
                if (!raw_result.ok) {
                    const msg =
                        result?.detail ||
                        result?.error ||
                        "Error desconocido, por favor notificar al soporte técnico.";
                    toast.error("Error al obtener los hilos del usuario.", {
                        description: msg,
                    });
                    throw new Error(msg);
                }

                const threadsTyped = result as AllThreadsByUser[];
                setAllThreads(threadsTyped);
            } catch (error) {
                if (error instanceof TypeError) {
                    // Server frontend caído o red desconectada
                    toast.error("Servidor frontend no disponible", {
                        description: "No se pudo conectar con el servidor frontend. Intente más tarde o comuníquese con soporte técnico.",
                    });
                }
            }
        })();
    }, [setAllThreads]);


    const handleThreadSelection = async (threadId: string) => {
        setHideHeader(true);
        try {
            const raw_result = await fetch("/api/get-thread-by-id", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id: threadId }),
            });

            const result = await raw_result.json();
            if (!raw_result.ok) {
                const msg =
                    result?.detail ||
                    result?.error ||
                    "Error desconocido, por favor notificar al soporte técnico.";
                toast.error("Error al obtener el hilo seleccionado.", {
                    description: msg,
                });
                throw new Error(msg);
            }

            const thread_info = result.thread_info;
            const dataset_summary = result.dataset_summary;
            const plots_info = result.plots_info;

            setDescription(dataset_summary["llm_desc"]);
            setSummaryData(dataset_summary["df_enriched"]);
            setThreadId(thread_info.id);
            setDatasetId(thread_info.dataset_id);
            setProfile(thread_info.last_person);
            setGoal(thread_info.last_goal);
            setPlotUrls(plots_info);
            setProfiles([]);
            setGoals([]);
        } catch (error) {
            if (error instanceof TypeError) {
                // Server frontend caído o red desconectada
                toast.error("Servidor frontend no disponible", {
                    description: "No se pudo conectar con el servidor frontend. Intente más tarde o comuníquese con soporte técnico.",
                });
            }
        }
    };

    const deleteThread = async (threadId: string) => {
        try {
            const raw_result = await fetch("/api/delete-thread", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ thread_id: threadId }),
            });

            const result = await raw_result.json();
            if (!raw_result.ok) {
                const msg =
                    result?.detail ||
                    result?.error ||
                    "Error desconocido, por favor notificar al soporte técnico.";
                toast.error("Error al eliminar el hilo.", {
                    description: msg,
                });
                throw new Error(msg);
            }

            usePlatformStore.getState().removeThread(threadId);
            // resetear todo si el thread eliminado es el actual
            const currentThreadId = usePlatformStore.getState().thread_id;
            if (currentThreadId === threadId) {
                setThreadId(null);
                setSummaryData(null);
                setDescription(null);
                setProfile(null);
                setGoal(null);
                setPlotUrls([]);
                setProfiles([]);
                setGoals([]);
                setHideHeader(false);
            }

            toast.success("Hilo del historial eliminado correctamente.");
        } catch (error) {
            if (error instanceof TypeError) {
                // Server frontend caído o red desconectada
                toast.error("Servidor frontend no disponible", {
                    description: "No se pudo conectar con el servidor frontend. Intente más tarde o comuníquese con soporte técnico.",
                });
            }
        }
    };

    return (
        <div>
            {allThreads?.map((thread) => (
                <ThreadItem
                    key={thread.id}
                    thread={thread}
                    onSelect={handleThreadSelection}
                    onDelete={deleteThread}
                />
            ))}
        </div>
    );
}

// Componente por Thread
// Esto es únicamente para que el tooltip se muestre solo cuando el texto esté truncado

function ThreadItem({
    thread,
    onSelect,
    onDelete,
}: {
    thread: AllThreadsByUser;
    onSelect: (id: string) => void;
    onDelete: (id: string) => void;
}) {
    const textRef = useRef<HTMLSpanElement>(null);
    const [isTruncated, setIsTruncated] = useState(false);
    const [showDeleteDialog, setShowDeleteDialog] = useState(false)
    const [showEditDialog, setShowEditDialog] = useState(false)
    const { isMobile } = useSidebar();

    const editThreadForm = useForm<z.infer<typeof FormThreadEditSchema>>({
        resolver: zodResolver(FormThreadEditSchema),
        defaultValues: {
            new_title: thread.title,
        },

    })

    useEffect(() => {
        if (showEditDialog) {
            editThreadForm.reset({
                new_title: thread.title,
            });
        }
    }, [showEditDialog, thread.title, editThreadForm]);

    const handleEditThread = async (change: string) => {
        try {

            const raw_updated_thread = await fetch("/api/edit-thread", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ thread_id: thread.id, new_title: change }),
            });

            const updated_thread = await raw_updated_thread.json();
            if (!raw_updated_thread.ok) {
                const msg =
                    updated_thread?.detail ||
                    updated_thread?.error ||
                    "Error desconocido, por favor notificar al soporte técnico.";
                toast.error("Error al editar el nombre del hilo.", {
                    description: msg,
                });
                throw new Error(msg);
            }

            usePlatformStore.getState().updateThread(updated_thread);
            toast.success("Nombre actualizado correctamente.");
            editThreadForm.reset();
            setShowEditDialog(false);

        } catch (error) {
            if (error instanceof TypeError) {
                // Server frontend caído o red desconectada
                toast.error("Servidor frontend no disponible", {
                    description: "No se pudo conectar con el servidor frontend. Intente más tarde o comuníquese con soporte técnico.",
                });
            }
        }
    }

    function onSubmit(data: z.infer<typeof FormThreadEditSchema>) {

        const newTitle = data.new_title.trim();
        const oldTitle = thread.title.trim();

        // Si no cambia, cerrar el modal
        if (newTitle === oldTitle) {
            setShowEditDialog(false);
            return;
        }
        handleEditThread(newTitle);
    }

    useEffect(() => {
        const checkTruncation = () => {
            const el = textRef.current;
            if (el) setIsTruncated(el.scrollWidth > el.clientWidth);
        };
        checkTruncation();
        window.addEventListener("resize", checkTruncation);
        return () => window.removeEventListener("resize", checkTruncation);
    }, [thread.title]);

    const textElement = (
        <span
            ref={textRef}
            onClick={() => onSelect(thread.id)}
            className="text-sm md:text-base w-full truncate cursor-pointer"
        >
            {thread.title}
        </span>
    );

    return (
        <div className="flex w-full justify-between items-center">
            <div className="w-5/6 truncate cursor-pointer">
                <SidebarMenuButton className="cursor-pointer">
                    {isTruncated ? (
                        <Tooltip delayDuration={500}>
                            <TooltipTrigger asChild>{textElement}</TooltipTrigger>
                            <TooltipContent>
                                <span>{thread.title}</span>
                            </TooltipContent>
                        </Tooltip>
                    ) : (
                        textElement
                    )}
                </SidebarMenuButton>
            </div>

            <DropdownMenu modal={isMobile}>
                <DropdownMenuTrigger asChild className="w-1/6">
                    <Button
                        variant="ghost"
                        className="h-8 w-8 p-0 cursor-pointer hover:bg-gray-300"
                    >
                        <span className="sr-only">Abrir menú</span>
                        <MoreHorizontal className="h-4 w-4" />
                    </Button>
                </DropdownMenuTrigger>

                <DropdownMenuContent align="start">
                    <DropdownMenuGroup>
                        {/* Editar hilo */}
                        <DropdownMenuItem
                            className="cursor-pointer"
                            onSelect={() => {
                                setShowEditDialog(true);
                            }}
                        >
                            Cambiar nombre
                        </DropdownMenuItem>

                        {/* Eliminar hilo */}
                        <DropdownMenuItem
                            variant="destructive"
                            className="cursor-pointer"
                            onSelect={() => {
                                setShowDeleteDialog(true);
                            }}
                        >
                            Eliminar
                        </DropdownMenuItem>
                    </DropdownMenuGroup>
                </DropdownMenuContent>
            </DropdownMenu>

            {/* Dialog de editar hilo */}

            <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
                <DialogContent>
                    <Form {...editThreadForm}>
                        <form onSubmit={editThreadForm.handleSubmit(onSubmit)}>
                            <DialogHeader>
                                <DialogTitle>Editar hilo</DialogTitle>
                            </DialogHeader>

                            <FormField
                                control={editThreadForm.control}
                                name="new_title"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormControl>
                                            <Input
                                                type="text"
                                                className="mt-3"
                                                {...field}
                                            />
                                        </FormControl>
                                        <FormDescription>
                                            Escribe el nuevo nombre del hilo.
                                        </FormDescription>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <DialogFooter className="pt-2">
                                <DialogClose asChild>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="cursor-pointer"
                                    >
                                        Cancelar
                                    </Button>
                                </DialogClose>
                                <Button
                                    type="submit"
                                    size="sm"
                                    className="cursor-pointer"
                                >
                                    Editar
                                </Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>

            {/* Dialog de eliminar hilo */}

            <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>¿Está seguro?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Esta acción no se puede deshacer.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="cursor-pointer">
                            Cancelar
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={() => onDelete(thread.id)}
                            className="cursor-pointer bg-destructive text-white hover:bg-destructive/70"
                        >
                            Eliminar
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}