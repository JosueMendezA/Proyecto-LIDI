// siguiendo las guias de table de shadcn https://ui.shadcn.com/docs/components/data-table#basic-table
"use client";
import { SummaryRow } from "@/components/platform/summarizer/Summarizer_table_columns";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { usePlatformStore } from "@/store/platformStore";
import { SquarePen, Eye } from "lucide-react";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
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
import {
  ColumnDef,
  ColumnFiltersState,
  SortingState,
  VisibilityState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[]
  data: TData[]
};

export function DataTable<TData, TValue>({
  columns,
  data,
}: DataTableProps<TData, TValue>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});

  const [dialogOpen, setDialogOpen] = useState(false);
  const [readOnlyDialogOpen, setReadOnlyDialogOpen] = useState(false);
  const [selectedRow, setSelectedRow] = useState<SummaryRow | null>(null);
  const [textAreaValue, setTextAreaValue] = useState<string | null>(null);

  const updateColSummaryDescription = usePlatformStore((s) => s.updateColSummaryDescription);
  const dataset_id = usePlatformStore((s) => s.dataset_id);

  const FormColDescEditSchema = z.object({
    new_col_desc: z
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

  const editColDescForm = useForm<z.infer<typeof FormColDescEditSchema>>({
    resolver: zodResolver(FormColDescEditSchema),
    defaultValues: {
      new_col_desc: textAreaValue || "",
    },
  });

  useEffect(() => {
    if (textAreaValue) {
      editColDescForm.reset({ new_col_desc: textAreaValue });
    }
  }, [textAreaValue, editColDescForm, dialogOpen]);

  function onSubmit(data: z.infer<typeof FormColDescEditSchema>) {
    const newDesc = data.new_col_desc.trim();
    const oldDesc = (textAreaValue ?? "").trim();
    // Si no cambia, cerrar el modal
    if (newDesc === oldDesc) {
      setDialogOpen(false);
      return;
    }
    handleEditColDesc(selectedRow?.columna ?? "", newDesc);
  }

  const table = useReactTable({
    data,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
    },
    // enableColumnResizing: true,
    // columnResizeMode: "onChange",
    initialState: {
      pagination: {
        pageSize: 5,
      },
    },
  });

  // info de la paginación
  const totalRows = table.getPrePaginationRowModel().rows.length;
  const pageSize = table.getState().pagination.pageSize;
  const pageIndex = table.getState().pagination.pageIndex;

  const start = pageIndex * pageSize + 1;
  const end = Math.min((pageIndex + 1) * pageSize, totalRows);


  const handleEditColDesc = async (columnName: string, newDescription: string) => {
    try {
      const raw_result = await fetch("/api/edit-column-desc", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dataset_id: dataset_id,
          column_name: columnName,
          new_description: newDescription,
        }),
      });
      const result = await raw_result.json();
      if (!raw_result.ok) {
        const msg =
          result?.detail ||
          result?.error ||
          "Error desconocido, por favor notificar al soporte técnico.";
        toast.error("Error al editar el hilo.", {
          description: msg,
        });
        throw new Error(msg);
      }
      updateColSummaryDescription(columnName, newDescription);
      setTextAreaValue(newDescription);
      toast.success("Descripción actualizada");
    } catch (error) {
      if (error instanceof TypeError) {
        // Server frontend caído o red desconectada
        toast.error("Servidor frontend no disponible", {
          description: "No se pudo conectar con el servidor frontend. Intente más tarde o comuníquese con soporte técnico.",
        });
      }
    } finally {
      setDialogOpen(false);
    }
  };

  return (
    <>
      {/* filtros */}
      <div className="flex items-center py-2">
        <Input
          placeholder="Filtrar columnas..."
          value={(table.getColumn("columna")?.getFilterValue() as string) ?? ""}
          onChange={(event) =>
            table.getColumn("columna")?.setFilterValue(event.target.value)
          }
          className="max-w-sm text-xs md:text-base"
        />
        {/* visibilidad */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="ml-auto cursor-pointer text-xs md:text-base">
              Ver
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="max-w-50 max-h-50 overflow-x-auto">
            {table
              .getAllColumns()
              .filter(
                (column) => column.getCanHide()
              )
              .map((column) => {
                return (
                  <DropdownMenuCheckboxItem
                    key={column.id}
                    className="capitalize text-xs md:text-base"
                    checked={column.getIsVisible()}
                    onCheckedChange={(value) =>
                      column.toggleVisibility(!!value)
                    }
                  >
                    {column.id}
                  </DropdownMenuCheckboxItem>
                )
              })}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {/* tabla principal */}
      <div className="rounded-md border">
        <Table
          className="text-xs md:text-sm"
          style={{ tableLayout: 'fixed' }}
        >
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead
                      key={header.id}
                      style={{
                        width: header.getSize(),
                      }}
                      className="border-x"
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => {
                const typedRow = row.original as SummaryRow;
                return (
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() && "selected"}
                  >
                    {row.getVisibleCells().map((cell) => {
                      const isDescriptionColumn = cell.column.id === "descripcion_columna";
                      const isSampleValuesColumn = cell.column.id === "observaciones";
                      const cellValue = cell.getValue() as string;

                      const cellContent = (
                        <TableCell
                          key={cell.id}
                          style={{
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            textAlign: "left",
                          }}
                          className="border-x"
                        // className={`border-x ${isDescriptionColumn ? "" : ""
                        //   }`}
                        >
                          {isDescriptionColumn ? (
                            <span className="w-full flex items-center">
                              <span className="w-5/6 overflow-hidden text-ellipsis">
                                {flexRender(cell.column.columnDef.cell, cell.getContext())}
                              </span>
                              <SquarePen
                                className="size-5 ml-auto cursor-pointer hover:scale-110"
                                onClick={() => {
                                  setSelectedRow(typedRow);
                                  setTextAreaValue(cellValue);
                                  setDialogOpen(true);
                                }}
                              >
                              </SquarePen>

                            </span>
                          ) : isSampleValuesColumn ? (
                            <span className="w-full flex items-center">
                              <span className="max-w-5/6 overflow-hidden text-ellipsis">
                                {flexRender(cell.column.columnDef.cell, cell.getContext())}
                              </span>
                              <Eye
                                className="size-5 ml-auto cursor-pointer hover:scale-110"
                                onClick={() => {
                                  setSelectedRow(typedRow);
                                  setTextAreaValue(cellValue);
                                  setReadOnlyDialogOpen(true);
                                }}
                              >
                              </Eye>

                            </span>
                          ) : (
                            flexRender(cell.column.columnDef.cell, cell.getContext())
                          )}
                        </TableCell>
                      );
                      return cellContent;
                    })}
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center"
                >
                  Sin resultados.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      {/* Diálogo para editar descripción */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-5/6">
          <Form {...editColDescForm}>
            <form onSubmit={editColDescForm.handleSubmit(onSubmit)}>
              <DialogHeader>
                <DialogTitle className="text-sm md:text-base max-w-full mt-3">
                  Editar descripción de: <span className="font-semibold break-all">{selectedRow?.columna}</span>
                </DialogTitle>
              </DialogHeader>
              <FormField
                control={editColDescForm.control}
                name="new_col_desc"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Textarea
                        className="min-h-30 w-full text-xs md:text-sm break-normal mt-3"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Modifica la descripción de la columna si no es acertada.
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
                  className="text-xs md:text-sm"
                >
                  Guardar
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      {/* Diálogo ver las observaciones */}
      <Dialog open={readOnlyDialogOpen} onOpenChange={setReadOnlyDialogOpen}>
        <DialogContent className="max-w-5/6">
          <DialogHeader>
            <DialogTitle className="text-sm md:text-base max-w-full">
              Observaciones de: <span className="font-semibold break-all">{selectedRow?.columna}</span>
            </DialogTitle>
          </DialogHeader>
          <Textarea
            className="min-h-30 w-full text-xs md:text-sm break-normal"
            value={textAreaValue || ""}
            readOnly
          />

        </DialogContent>
      </Dialog>
      {/* // paginacion */}
      <div className="flex flex-wrap items-center justify-between py-2">
        <span className="text-xs md:text-sm text-muted-foreground">
          {start}–{end} de {totalRows}
        </span>
        {/* botones de paginacion: anterior y siguiente */}
        <div className="space-x-2">
          <Button
            className="text-xs md:text-base cursor-pointer"
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            Anterior
          </Button>

          <Button
            className="text-xs md:text-base cursor-pointer"
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Siguiente
          </Button>
        </div>
      </div>
    </>
  )
}