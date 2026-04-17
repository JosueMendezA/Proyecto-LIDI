"use client";

import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { usePlatformStore, GoalSelection, Goal } from "@/store/platformStore";
import { toast } from "sonner";
import { Lightbulb, Loader2, ArrowUp } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormMessage,
} from "@/components/ui/form";
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    Carousel,
    CarouselContent,
    CarouselItem,
    CarouselNext,
    CarouselPrevious
} from "@/components/ui/carousel";

export default function GoalContent() {
    const {
        summaryData,
        profile,
        thread_id,
        goal,
        setGoal,
        goals,
        setGoals
    } = usePlatformStore();
    const [mode, setMode] = useState<"manual" | "ai" | null>(null);
    const [loading, setLoading] = useState(false);

    const FormGoalSchema = z.object({
        goal: z
            .string()
            .trim()
            .superRefine((val, ctx) => {
                if (val === "") return; //permite vacio
                const words = val.split(/\s+/).filter(Boolean);

                // contener al menos una palabra válida con letras
                if (!/[A-Za-zÁÉÍÓÚáéíóúñÑ]+/.test(val)) {
                    ctx.addIssue({
                        code: "custom",
                        message: "Debe contener al menos una palabra válida.",
                    });
                    return;
                }

                if (words.length > 100) {
                    ctx.addIssue({
                        code: "custom",
                        message: "Máximo 100 palabras.",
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

    const goalForm = useForm<z.infer<typeof FormGoalSchema>>({
        resolver: zodResolver(FormGoalSchema),
        defaultValues: {
            goal: "",
        },
    });


    useEffect(() => {
        if (summaryData === null) {
            setGoals([]);
            setGoal(null);
            setMode(null);
        } else {
            setMode("manual");
        }
    }, [summaryData, thread_id, setGoal, setGoals]);

    const handleAIGoals = async () => {
        if (profile) {
            try {
                setGoals([]);
                setLoading(true);
                setMode("ai");
                const raw_result = await fetch("/api/generate-goals", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        thread_id: thread_id,
                        persona: profile,
                        num_goals: 5
                    })
                });

                const result = await raw_result.json();

                if (!raw_result.ok) {
                    const msg =
                        result?.detail ||
                        result?.error ||
                        "Error desconocido, por favor notificar al soporte técnico.";
                    toast.error("Error al generar objetivos de visualización", {
                        description: msg,
                    });
                    throw new Error(msg);
                }

                const mappedGoals: Goal[] = result.goals.map((p: Goal) => ({
                    index: p.index,
                    question: p.question,
                    visualization: typeof p.visualization === "object"
                        ? JSON.stringify(p.visualization)
                        : p.visualization, rationale: p.rationale
                }));
                setGoals(mappedGoals);
            } catch (error) {
                if (error instanceof TypeError) {
                    // Server frontend caído o red desconectada
                    toast.error("Servidor frontend no disponible", {
                        description: "No se pudo conectar con el servidor frontend. Intente más tarde o comuníquese con soporte técnico.",
                    });
                }
                setGoals([]);
            } finally {
                setLoading(false);
            }
        } else {
            toast.error("Por favor, selecciona o genera un perfil antes de generar objetivos con IA.");
        }
    };

    function onSubmit(data: z.infer<typeof FormGoalSchema>) {
        if (data.goal.trim() === "") {
            setGoal(null);
        } else {
            setMode("manual");
            setGoals([]);
            const manualGoalSelection: GoalSelection = {
                question: data.goal,
                visualization: "-"
            };
            setGoal(manualGoalSelection);
        }
    };

    const handleAIselectedGoal = (goal: Goal) => {
        const goalSelection: GoalSelection = {
            question: goal.question,
            visualization: goal.visualization
        };
        setGoal(goalSelection);
    }

    return (
        <div className="flex flex-col items-center justify-center mt-6">
            {summaryData && (
                <>
                    <h1 className="self-start text-xs md:text-base font-bold mb-2">¿Cuál es tu objetivo?</h1>
                    <Label className="self-start text-xs md:text-base font-normal" htmlFor="goal">Describe tu objetivo para adaptarlo a las visualizaciones o haz clic en el ícono de la izquierda para generar posibles objetivos utilizando Inteligencia Artificial.</Label>
                    <div className="flex items-center w-full my-3">
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size={"icon"}
                                    onClick={handleAIGoals}
                                    className="
                                    mr-3 cursor-pointer relative p-3 md:p-6
                                    rounded-full bg-green-300 hover:bg-green-200
                                    hover:scale-105
                                    "
                                >
                                    {loading ? (
                                        <Loader2 className="size-9 p-1 animate-spin relative" />
                                    ) : (
                                        <>
                                            {mode !== "ai" && (
                                                <span
                                                    className="absolute inline-flex size-4/5 rounded-full bg-green-300 animate-ping"
                                                    style={{ animationDuration: '1s' }}
                                                >
                                                </span>
                                            )}
                                            <Lightbulb
                                                className="relative size-7 md:size-10 p-1"
                                            />
                                        </>
                                    )}
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p>Generar objetivos <br /> de visualización con IA</p>
                            </TooltipContent>
                        </Tooltip>
                        <Form {...goalForm}>
                            <form className="flex w-full" onSubmit={goalForm.handleSubmit(onSubmit)}>
                                <FormField
                                    control={goalForm.control}
                                    name="goal"
                                    render={({ field }) => {
                                        const valueMatchesGoal =
                                            goal !== null &&
                                            field.value.trim() !== "" &&
                                            field.value === goal.question;

                                        return (
                                            <FormItem className="flex-1">
                                                <FormControl>
                                                    <Input
                                                        {...field}
                                                        placeholder="total de ventas, histograma de la columna x, gráfico de barras de la columna y ...."
                                                        className={`text-xs md:text-base w-full ${valueMatchesGoal ? "bg-green-200" : ""}`}
                                                        onChange={(e) => {
                                                            field.onChange(e);
                                                            const val = e.target.value;

                                                            if (val === "") {
                                                                setGoal(null);
                                                                setMode(goals.length > 0 ? "ai" : null);
                                                            } else {
                                                                setMode("manual");
                                                            }
                                                        }}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        );
                                    }}
                                />

                                <Button
                                    type="submit"
                                    variant="outline"
                                    className="ml-2 cursor-pointer"
                                >
                                    <ArrowUp className="w-7 h-7" />
                                </Button>
                            </form>
                        </Form>

                    </div>

                    {/* carrusel de objetivos (goals) */}

                    {mode === "ai" && goals.length > 0 && (
                        <div className="w-full px-8">
                            <Carousel>
                                <CarouselContent>
                                    {goals.map((p, idx) => (
                                        <CarouselItem key={idx} className="md:basis-1/2 lg:basis-1/3">
                                            <div className="py-1">
                                                <Card className={`text-xs md:text-base break-words hyphens-auto gap-2 py-3 ${goal?.question === p.question ? "bg-green-200" : ""}`}>
                                                    <CardHeader>
                                                        <CardTitle className="h-10 md:h-20 overflow-y-auto pb-2 border-b-1 border-gray-400">
                                                            {p.question}
                                                        </CardTitle>
                                                        <CardDescription className="text-xs md:text-base h-8 md:h-15 overflow-y-auto">
                                                            {p.visualization}
                                                        </CardDescription>
                                                    </CardHeader>
                                                    <CardContent className="h-20 md:h-40 overflow-y-auto">
                                                        {p.rationale}
                                                    </CardContent>
                                                    <CardFooter>
                                                        <Button
                                                            variant="outline"
                                                            className="text-xs md:text-base cursor-pointer"
                                                            onClick={() => handleAIselectedGoal(p)}
                                                            disabled={goal?.question === p.question}
                                                        >
                                                            Seleccionar
                                                        </Button>
                                                    </CardFooter>
                                                </Card>
                                            </div>
                                        </CarouselItem>
                                    ))}
                                </CarouselContent>
                                <CarouselPrevious className="cursor-pointer" />
                                <CarouselNext className="cursor-pointer" />
                            </Carousel>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};