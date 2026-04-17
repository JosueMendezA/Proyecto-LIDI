/* eslint-disable @next/next/no-img-element */

"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
// import Link from "next/link";
import { ChevronDown, ChevronUp, ZapIcon } from "lucide-react";
import { WritingText } from "@/components/ui/writing-text";
import {
    Wallpaper,
    Upload,
    Brain,
    Users,
    ChartNoAxesCombined,
    ScanSearch
} from "lucide-react";
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"

export default function LandingPage() {
    const router = useRouter();
    const secondSectionRef = useRef<HTMLDivElement | null>(null);
    const firstSectionRef = useRef<HTMLDivElement | null>(null);

    const scrollToNext = () =>
        secondSectionRef.current?.scrollIntoView({ behavior: "smooth" });

    const scrollToPrevious = () =>
        window.scrollTo({ top: 0, behavior: "smooth" });
    // firstSectionRef.current?.scrollIntoView({ behavior: "smooth" });

    return (
        <main className="flex flex-col overflow-x-hidden">
            <header className="flex w-full justify-center md:justify-start min-h-[5vh] px-10 pt-5 bg-sky-50">
                <Wallpaper className="size-6" />
                <span className="ml-3 font-medium">LIDI-AI</span>
            </header>
            <section
                className="relative flex flex-wrap min-h-[95vh] px-10 bg-sky-50"
                ref={firstSectionRef}
            >
                <div className="flex flex-col justify-center w-full md:w-1/2 md:pr-5 md:-mt-20">
                    {/* <h1 className="font-bold text-2xl md:text-3xl lg:text-5xl text-center md:text-left">
                        Transforma tus datos en conocimiento con Inteligencia Artificial
                    </h1> */}
                    <WritingText
                        text="Transforma tus datos en conocimiento con Inteligencia Artificial"
                        className="font-bold text-2xl md:text-3xl lg:text-5xl text-center md:text-left"
                        inView={true}
                        inViewOnce={false}
                        transition={{
                            type: "spring",
                            bounce: 0,
                            duration: 2,
                            delay: 0.3
                        }}
                    />
                    <h3 className="pt-3 md:pt-5 text-justify md:text-left text-sm md:text-base">
                        Carga tus conjuntos de datos y deja que la Inteligencia Artificial los analice,
                        perfile y cree automáticamente impresionantes visualizaciones adaptadas
                        a tus objetivos. No es necesario realizar ningún trabajo manual.
                    </h3>
                    <div className="flex flex-wrap justify-center gap-3 md:justify-start mt-8">
                        <Button
                            size="lg"
                            className='shadow-xl shadow-orange-500/90 scale-100 
                                        hover:scale-110 cursor-pointer 
                                        bg-transparent bg-gradient-to-r from-amber-600 
                                        via-amber-600/60 to-amber-600 [background-size:200%_auto] 
                                        text-white hover:bg-transparent hover:bg-[99%_center] 
                                        focus-visible:ring-amber-600/20 dark:from-amber-400 
                                        dark:via-amber-400/60 dark:to-amber-400 
                                        dark:focus-visible:ring-amber-400/40'

                            onClick={() => router.push("/login")}
                        >
                            Comenzar
                            <ZapIcon />
                        </Button>

                        {/* <Button
                            variant={"outline"}
                            size={"lg"}
                            className="cursor-pointer"
                            asChild
                        >
                            <Link
                                href="https://www.youtube.com/"
                                target="_blank"
                            >
                                Ver tutorial
                            </Link>
                        </Button> */}
                    </div>
                </div>
                <div className="flex w-full md:w-1/2 items-start md:items-center justify-center md:-mt-20">
                    <img
                        src="/images/landing.png"
                        alt="Landing Image"
                        className="object-cover rounded-lg shadow-lg max-h-80"
                    />
                </div>

                <div className="absolute bottom-10 left-1/2 -translate-x-1/2">
                    <button
                        onClick={scrollToNext}
                        className="animate-bounce cursor-pointer rounded-full bg-white/70 p-3 shadow-md hover:bg-white transition"
                    >
                        <ChevronDown className="size-5 md:size-10 text-sky-700" />
                    </button>
                </div>

            </section>

            <section
                ref={secondSectionRef}
                className="flex flex-col min-h-[100vh] px-10 bg-white"
            >
                <div className="flex flex-col justify-center items-center my-auto py-5">
                    <div>
                        <h1 className="font-bold text-2xl md:text-3xl lg:text-5xl text-center">¿Cómo funciona?</h1>
                        <h3 className="pt-3 md:pt-5 text-justify md:text-left text-sm md:text-base">LIDI-AI utiliza el poder de los grandes modelos de lenguaje o LLMs para transformar tus datos en conocimiento.</h3>
                    </div>
                    <div className="flex flex-wrap justify-center items-center gap-5 pt-5">
                        <Card className="size-70 text-center bg-sky-50">
                            <CardHeader>
                                <CardTitle>Datos</CardTitle>
                                <CardDescription>
                                    Sube tus datos en varios formatos,
                                    y nuestro sistema se encargará del resto.
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <Upload className="mx-auto size-15" />
                            </CardContent>
                            <CardFooter>
                                <span className="italic">
                                    Pueden estar en formatos
                                    como CSV, Excel, JSON, entre otros.
                                </span>
                            </CardFooter>
                        </Card >

                        <Card className="size-70 text-center bg-sky-50">
                            <CardHeader>
                                <CardTitle>Resumen</CardTitle>
                                <CardDescription>
                                    Nuestro sistema resume los datos en una representación
                                    compacta pero informativa, muy útil para LLMs.
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <Brain className="mx-auto size-15" />
                            </CardContent>
                            <CardFooter>
                                <span className="italic">
                                    &quot;Este dataset contiene información sobre ventas...&quot;
                                </span>
                            </CardFooter>
                        </Card>

                        <Card className="size-70 text-center bg-sky-50">
                            <CardHeader>
                                <CardTitle>Personas</CardTitle>
                                <CardDescription>
                                    Selecciona o descríbe tu perfil para adaptar las visualizaciones
                                    a tus necesidades.
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <Users className="mx-auto size-15" />
                            </CardContent>
                            <CardFooter>
                                <span className="italic">
                                    &quot;Economista, investigador de mercado, analista de datos...&quot;
                                </span>
                            </CardFooter>
                        </Card>

                        <Card className="size-70 text-center bg-sky-50">
                            <CardHeader>
                                <CardTitle>Objetivos</CardTitle>
                                <CardDescription>
                                    Selecciona o describe tus objetivos de visualización para
                                    adaptar las visualizaciones a tus metas.
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <ScanSearch className="mx-auto size-15" />

                            </CardContent>
                            <CardFooter>
                                <span className="italic">
                                    &quot;Total de ventas, histograma de precios...&quot;
                                </span>
                            </CardFooter>
                        </Card>

                        <Card className="size-70 text-center bg-sky-50">
                            <CardHeader>
                                <CardTitle>Visualizaciones</CardTitle>
                                <CardDescription>
                                    Convierte tus metas en visualizaciones claras y personalizables.
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <ChartNoAxesCombined className="mx-auto size-15" />

                            </CardContent>
                            <CardFooter>
                                <span className="italic">
                                    !También puedes editarla!, &quot;cambia el grafico a...&quot;
                                </span>
                            </CardFooter>
                        </Card>

                    </div>
                </div>
            </section>

            <section className="relative flex flex-wrap min-h-[95vh] px-10 bg-sky-50">
                <div className="absolute top-10 left-1/2 -translate-x-1/2">
                    <button
                        onClick={scrollToPrevious}
                        className="animate-bounce cursor-pointer rounded-full bg-white/70 p-3 shadow-md hover:bg-white transition"
                    >
                        <ChevronUp className="size-5 md:size-10 text-sky-700" />
                    </button>
                </div>

                <div className="flex flex-col justify-center items-center w-full">
                    <h1
                        className="font-bold text-2xl md:text-3xl lg:text-5xl text-center"
                    >
                        El proyecto
                    </h1>
                    <h3
                        className="pt-3 md:pt-5 text-justify md:text-left text-sm md:text-base"
                    >
                        LIDI-AI es un producto del Laboratorio de Investigación y Desarrollo en Informática (LIDI)
                        de la Universidad del Azuay, en Cuenca, Ecuador. Surge como una iniciativa para integrar
                        inteligencia artificial y ciencia de datos en la generación automatizada de visualizaciones,
                        permitiendo a investigadores, docentes y estudiantes analizar conjuntos de datos de forma
                        intuitiva y asistida por IA.
                    </h3>
                </div>

            </section>

            <footer className="min-h-[5vh] bg-sky-50">
                <p className="text-center text-sm text-gray-500 m-auto">
                    &copy; {new Date().getFullYear()} Plataforma de Visualización. Todos los derechos reservados.
                </p>
            </footer>

        </main>
    );
}
