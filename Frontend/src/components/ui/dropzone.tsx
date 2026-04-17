import React, { useState } from "react";

type DropzoneProps = {
  onFileSelected: (file: File) => void;
  uploadedFile: File | null;
};

const MAX_FILE_SIZE = 2 * 1024 * 1024 * 1024; // 2GB

// const ACCEPTED_TYPES = [
//   "application/json",
//   "text/csv",
//   "application/vnd.ms-excel", // .xls
//   "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", // .xlsx
//   "application/octet-stream", // parquet/feather (comprobar si algunos navegadores lo reconocen así)
//   "text/tab-separated-values", // .tsv
// ];

const ACCEPTED_EXTENSIONS = ".json,.csv,.xls,.xlsx,.parquet,.feather,.tsv";

const Dropzone: React.FC<DropzoneProps> = ({ onFileSelected, uploadedFile }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateFile = (file: File): boolean => {
    if (file.size > MAX_FILE_SIZE) {
      setError("El archivo supera el límite de 2GB.");
      return false;
    }

    const extension = file.name.split(".").pop()?.toLowerCase();
    const validExtensions = ["json", "csv", "xls", "xlsx", "parquet", "feather", "tsv"];

    if (!extension || !validExtensions.includes(extension)) {
      setError("Formato de archivo no permitido.");
      return false;
    }

    setError(null);
    return true;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (validateFile(file)) {
        onFileSelected(file);
      }
      e.target.value = ""; // reset input
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (validateFile(file)) {
        onFileSelected(file);
      }
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  return (
    <div
      className="flex items-center justify-center w-full h-full"
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
    >
      <label
        htmlFor="dropzone-file"
        className={`flex flex-col p-2 items-center justify-center cursor-pointer w-full rounded border border-dashed transition-colors
          ${isDragging ? "bg-gray-200 dark:bg-gray-600" : "bg-white dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600"}
        `}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          className="size-5 mb-2"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5"
          />
        </svg>

        <div className="flex flex-col items-center justify-center break-all text-center">
          {uploadedFile ? (
            <p className="text-[10px] sm:text-xs text-green-500 font-medium">
              Archivo seleccionado: {uploadedFile.name}
            </p>
          ) : (
            <p className="text-xs md:text-sm text-gray-500 dark:text-gray-400">
              Haz clic o arrastra tu dataset aquí
            </p>
          )}
          <p className="text-[10px] sm:text-xs text-gray-500 dark:text-gray-400">
            Formatos aceptados: JSON, CSV, XLS, XLSX, PARQUET, FEATHER, TSV (máx. 2GB)
          </p>
          {error && (
            <p className="text-[10px] sm:text-xs text-red-500 mt-1">{error}</p>
          )}
        </div>

        <input
          id="dropzone-file"
          type="file"
          accept={ACCEPTED_EXTENSIONS}
          onChange={handleFileChange}
          className="hidden"
        />
      </label>
    </div>
  );
};

export default Dropzone;
