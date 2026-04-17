// siguiendo las guias de table de shadcn https://ui.shadcn.com/docs/components/data-table#basic-table
"use client";

import { ColumnDef } from "@tanstack/react-table";
import React from "react";
import { ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip";

export type SummaryRow = {
    columna: string;
    tipo: string;
    descripcion_columna: string | null;
    promedio: number | null;
    desv_est: number | null;
    min: number | null;
    max: number | null;
    observaciones: string | null;
    num_valores_unicos: number;
    conteo_nulos: number;
};

// Componente separado para la celda con tooltip
const TruncatedCell = ({ value }: { value: string }) => {
    const spanRef = React.useRef<HTMLSpanElement>(null);
    const [isTruncated, setIsTruncated] = React.useState(false);

    React.useEffect(() => {
        const el = spanRef.current;
        if (el) {
            setIsTruncated(el.scrollWidth > el.clientWidth);
        }
    }, [value]);

    const spanElement = (
        <span
            ref={spanRef}
            className="block overflow-hidden text-ellipsis"
        >
            {value}
        </span>
    );

    if (!isTruncated) return spanElement;

    return (
        <Tooltip delayDuration={500}>
            <TooltipTrigger asChild>
                {spanElement}
            </TooltipTrigger>
            <TooltipContent>
                {value}
            </TooltipContent>
        </Tooltip>
    );
};

export const columns: ColumnDef<SummaryRow>[] = [
    {
        accessorKey: "columna",
        size: 120,
        minSize: 100,
        maxSize: 120,
        enableHiding: false,
        header: ({ column }) => {
            return (
                <Button
                    variant="ghost"
                    size={"table_header"}
                    className="text-xs md:text-sm cursor-pointer hover:bg-gray-300"
                    onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                >
                    Columna
                    <ArrowUpDown className="h-4 w-4" />
                </Button>
            )
        },
        cell: ({ row }) => {
            const value = String(row.getValue("columna"));
            return <TruncatedCell value={value} />;
        },
    },
    {
        accessorKey: "tipo",
        size: 80,
        minSize: 80,
        maxSize: 80,
        header: ({ column }) => {
            return (
                <Button
                    variant="ghost"
                    size={"table_header"}
                    className="text-xs md:text-sm cursor-pointer hover:bg-gray-300"
                    onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                >
                    Tipo
                    <ArrowUpDown className="h-4 w-4" />
                </Button>
            )
        },
    },
    {
        accessorKey: "descripcion_columna",
        // enableResizing: true,
        size: 250,
        minSize: 250,
        maxSize: 250,
        header: ({ column }) => {
            return (
                <Button
                    variant="ghost"
                    size={"table_header"}
                    className="text-xs md:text-sm cursor-pointer hover:bg-gray-300"
                    onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                >
                    Descripción de la Columna
                    <ArrowUpDown className="h-4 w-4" />
                </Button>
            )
        },
    },
    {
        accessorKey: "promedio",
        size: 120,
        minSize: 120,
        maxSize: 120,
        header: ({ column }) => {
            return (
                <Button
                    variant="ghost"
                    size={"table_header"}
                    className="text-xs md:text-sm cursor-pointer hover:bg-gray-300"
                    onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                >
                    Promedio
                    <ArrowUpDown className="h-4 w-4" />
                </Button>
            )
        },
    },
    {
        accessorKey: "desv_est",
        size: 180,
        minSize: 180,
        maxSize: 180,
        header: ({ column }) => {
            return (
                <Button
                    variant="ghost"
                    size={"table_header"}
                    className="text-xs md:text-sm cursor-pointer hover:bg-gray-300"
                    onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                >
                    Desviación Estándar
                    <ArrowUpDown className="h-4 w-4" />
                </Button>
            )
        },
    },
    {
        accessorKey: "min",
        size: 110,
        minSize: 110,
        maxSize: 110,
        header: ({ column }) => {
            return (
                <Button
                    variant="ghost"
                    size={"table_header"}
                    className="text-xs md:text-sm cursor-pointer hover:bg-gray-300"
                    onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                >
                    Mínimo
                    <ArrowUpDown className="h-4 w-4" />
                </Button>
            )
        },
    },
    {
        accessorKey: "max",
        size: 110,
        minSize: 110,
        maxSize: 110,
        header: ({ column }) => {
            return (
                <Button
                    variant="ghost"
                    size={"table_header"}
                    className="text-xs md:text-sm cursor-pointer hover:bg-gray-300"
                    onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                >
                    Máximo
                    <ArrowUpDown className="h-4 w-4" />
                </Button>
            )
        },
    },
    {
        accessorKey: "observaciones",
        size: 250,
        minSize: 250,
        maxSize: 250,
        header: ({ column }) => {
            return (
                <Button
                    variant="ghost"
                    size={"table_header"}
                    className="text-xs md:text-sm cursor-pointer hover:bg-gray-300"
                    onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                >
                    Observaciones
                    <ArrowUpDown className="h-4 w-4" />
                </Button>
            )
        },
    },
    {
        accessorKey: "num_valores_unicos",
        size: 220,
        minSize: 220,
        maxSize: 220,
        header: ({ column }) => {
            return (
                <Button
                    variant="ghost"
                    size={"table_header"}
                    className="text-xs md:text-sm cursor-pointer hover:bg-gray-300"
                    onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                >
                    Número de Valores Únicos
                    <ArrowUpDown className="h-4 w-4" />
                </Button>
            )
        },
    },
    {
        accessorKey: "conteo_nulos",
        size: 160,
        minSize: 160,
        maxSize: 160,
        header: ({ column }) => {
            return (
                <Button
                    variant="ghost"
                    size={"table_header"}
                    className="text-xs md:text-sm cursor-pointer hover:bg-gray-300"
                    onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                >
                    Conteo de Nulos
                    <ArrowUpDown className="h-4 w-4" />
                </Button>
            )
        },
    },
];