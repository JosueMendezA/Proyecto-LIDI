import { usePlatformStore } from "@/store/platformStore";
import { useSession } from "next-auth/react";
import { useEffect } from "react";
import { HighlightText } from "@/components/ui/highlight-text";
import TypingText from "@/components/ui/typing-text";

export default function Header() {
    const { data: session } = useSession();
    const {
        actual_user,
        setActualUser,
        hide_header
    } = usePlatformStore();

    useEffect(() => {
        // Solo actualiza si hay un usuario en la sesión y actual_user es null
        if (session?.user && !actual_user) {
            const userName = session.user.name || session.user.email || "Usuario";
            setActualUser(userName);
        }
    }, [session, actual_user, setActualUser]);

    return (
        <>
            {!hide_header && (
                <header className="flex flex-col pb-20 size-full px-5 md:px-10 lg:px-30 justify-center items-center">
                    <span className="text-gray-950 text-center text-xs xs:text-2xl font-bold">
                        {actual_user || "..."}, {" "}
                        <TypingText
                            // text={[
                            //     "Transforma tus datos en visualizaciones impactantes.",
                            //     "Construido por y para investigadores.",
                            //     "Impulsa tu análisis con IA avanzada."
                            // ]}
                            text={[
                                "¿Que deseas visualizar hoy?",
                                "¿Tienes nuevos datos?",
                                "¿Quieres probar nuevas ideas?"
                            ]}
                            typingSpeed={50}
                            pauseDuration={8000}
                            showCursor={true}
                            cursorCharacter="|"
                            className="text-2xl font-bold text-center inline-block"
                            // textColors={["#4CA6EA", "#53A77A", "#676767"]}
                            textColors={["#676767"]}
                            variableSpeed={{ min: 60, max: 80 }}
                        />
                    </span>

                    <p className="text-gray-950 text-center text-xs md:text-base mt-5">
                        Para comenzar,{" "}
                        <HighlightText
                            text="utiliza la barra lateral"
                            className="px-2 py-1 rounded-lg"
                            inView={true}
                            inViewOnce={false}
                            transition={{ duration: 2, ease: "easeOut" }}
                        />{" "}
                        para subir tus datos o seleccionar un conjunto de datos de prueba.
                    </p>
                </header>
            )}
        </>

    );
};