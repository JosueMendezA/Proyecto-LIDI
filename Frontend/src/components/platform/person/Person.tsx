"use client";

import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { usePlatformStore, Profile } from "@/store/platformStore";
import { toast } from "sonner";
import { BotMessageSquare, Loader2, ArrowUp } from "lucide-react";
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
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import {
    Carousel,
    CarouselContent,
    CarouselItem,
    CarouselNext,
    CarouselPrevious
} from "@/components/ui/carousel";

export default function PersonContent() {
    const {
        summaryData,
        thread_id,
        profile,
        profiles,
        setProfile,
        setProfiles
    } = usePlatformStore();
    const [mode, setMode] = useState<"manual" | "ai" | null>(null);
    const [loading, setLoading] = useState(false);

    const FormPersonSchema = z.object({
        person: z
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

                if (words.length > 50) {
                    ctx.addIssue({
                        code: "custom",
                        message: "Máximo 50 palabras.",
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

    const personForm = useForm<z.infer<typeof FormPersonSchema>>({
        resolver: zodResolver(FormPersonSchema),
        defaultValues: {
            person: "",
        },
    });

    useEffect(() => {
        if (summaryData === null) {
            setMode(null);
            setProfiles([]);
            setProfile(null);
        }
    }, [summaryData, thread_id, setProfile, setProfiles]);


    const handleAIProfiles = async () => {
        try {
            setProfile(null);
            setLoading(true);
            const raw_result = await fetch("/api/generate-personas", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    thread_id,
                    num_profiles: 5,
                }),
                credentials: "include",
            });

            const result = await raw_result.json();

            if (!raw_result.ok) {
                const msg =
                    result?.detail ||
                    result?.error ||
                    "Error desconocido, por favor notificar al soporte técnico.";
                toast.error("Error al generar perfiles de usuario", {
                    description: msg,
                });
                throw new Error(msg);
            }

            const mappedProfiles: Profile[] = result.personas.map((p: Profile) => ({
                persona: p.persona,
                rationale: p.rationale
            }));
            setProfiles(mappedProfiles);
            setMode("ai");
        } catch (error) {
            if (error instanceof TypeError) {
                // Server frontend caído o red desconectada
                toast.error("Servidor frontend no disponible", {
                    description: "No se pudo conectar con el servidor frontend. Intente más tarde o comuníquese con soporte técnico.",
                });
            }
            setProfiles([]);
        } finally {
            setLoading(false);
        }
    };

    function onSubmit(data: z.infer<typeof FormPersonSchema>) {
        if (data.person.trim() === "") {
            setProfile(null);
        } else {
            setMode("manual");
            setProfiles([]);
            setProfile(data.person);
        }
    };

    const handleAIselectedProfile = (profileName: string) => {
        setProfile(profileName);
    }

    return (
        <div className="flex flex-col items-center justify-center">
            {summaryData && (
                <>
                    <h1 className="self-start font-bold mb-2 text-xs md:text-base">¿Quién eres?</h1>
                    <Label className="self-start font-normal text-xs md:text-base" htmlFor="person">Describe brevemente tu perfil para adaptarlo a las visualizaciones o haz clic en el ícono de la izquierda para generar posibles perfiles utilizando Inteligencia Artificial.</Label>
                    <div className="flex items-center w-full my-3">
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    size="icon"
                                    variant="ghost"
                                    className="
                                    mr-3 cursor-pointer relative p-3 md:p-6
                                    rounded-full bg-green-300 hover:bg-green-200
                                    hover:scale-105
                                    "
                                    onClick={handleAIProfiles}
                                >

                                    {loading ? (
                                        <Loader2
                                            className="size-9 p-1 animate-spin relative"

                                        />
                                    ) : (
                                        <>
                                            {mode !== "ai" && (
                                                <span
                                                    className="absolute inline-flex size-4/5 rounded-full bg-green-300 animate-ping"
                                                    style={{ animationDuration: '1s' }}
                                                >
                                                </span>
                                            )}
                                            <BotMessageSquare
                                                className="relative size-7 md:size-10 p-1"
                                            />
                                        </>
                                    )}
                                </Button>

                            </TooltipTrigger>
                            <TooltipContent>
                                <p>Generar perfiles con IA</p>
                            </TooltipContent>
                        </Tooltip>
                        <Form {...personForm}>
                            <form className="flex w-full" onSubmit={personForm.handleSubmit(onSubmit)}>
                                <FormField
                                    control={personForm.control}
                                    name="person"
                                    render={({ field }) => {
                                        const valueMatchesProfile =
                                            profile !== null &&
                                            field.value.trim() !== "" &&
                                            field.value === profile;

                                        return (
                                            <FormItem className="flex-1">
                                                <FormControl>
                                                    <Input
                                                        {...field}
                                                        placeholder="economista, analista de datos, biólogo...."
                                                        className={`text-xs md:text-base w-full ${valueMatchesProfile ? "bg-green-200" : ""}`}
                                                        onChange={(e) => {
                                                            field.onChange(e);
                                                            const val = e.target.value;

                                                            if (val === "") {
                                                                setProfile(null);
                                                                setMode(profiles.length > 0 ? "ai" : null);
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

                    {/* carrusel de perfiles */}

                    {mode === "ai" && profiles.length > 0 && (
                        <div className="px-8 w-full">
                            <Carousel>
                                <CarouselContent>
                                    {profiles.map((p, idx) => (
                                        <CarouselItem key={idx} className="md:basis-1/2 lg:basis-1/3">
                                            <div className="py-1">
                                                <Card className={`text-xs md:text-base break-words hyphens-auto gap-2 py-3 ${profile === p.persona ? "bg-green-200" : ""}`}>
                                                    <CardHeader>
                                                        <CardTitle className="h-10 md:h-12 overflow-y-auto pb-2 border-b-1 border-gray-400">
                                                            {p.persona}
                                                        </CardTitle>
                                                    </CardHeader>
                                                    <CardContent className="h-25 md:h-40 overflow-y-auto">
                                                        {p.rationale}
                                                    </CardContent>
                                                    <CardFooter>
                                                        <Button
                                                            variant="outline"
                                                            className="text-xs md:text-base cursor-pointer"
                                                            onClick={() => handleAIselectedProfile(p.persona)}
                                                            disabled={profile === p.persona}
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