# backend/app/services/summarize.py

import os
from fastapi import HTTPException
from ..components.Summarizer import Summarizer
from ..utils.utils import read_dataframe, summarize_properties_to_df

def run_summarize(
    is_demo_dataset: bool,
    raw_dataset_path: str,
    output_dataset_dir: str,
    file_name: str,
    client,
    model: str,
    method: str,
):
    summ = Summarizer()
    try:
        dataframe = read_dataframe(raw_dataset_path, encoding="utf-8")
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error inesperado al leer el dataset: {str(e)}"
        )
    
    # Si no es demo, se hace la ruta del parquet
    parquet_dataframe_path = raw_dataset_path if is_demo_dataset else None

    if not is_demo_dataset:
        os.makedirs(output_dataset_dir, exist_ok=True)

        parquet_filename = "data.parquet"
        parquet_dataframe_path = os.path.join(output_dataset_dir, parquet_filename)
        
        try:
            dataframe.to_parquet(parquet_dataframe_path)
        except Exception as e:
            # Si falla Parquet, intentamos guardar en CSV
            parquet_filename = "data.csv"
            parquet_dataframe_path = os.path.join(output_dataset_dir, parquet_filename)
            try:
                dataframe.to_csv(parquet_dataframe_path, index=False, encoding="utf-8")
            except Exception as csv_e:
                raise HTTPException(
                    status_code=500,
                    detail=f"No se pudo guardar el dataset en Parquet ni en CSV: Parquet error: {str(e)}, CSV error: {str(csv_e)}"
                )

    try:
        _, summary, _ = summ.summarize(
            file_name, dataframe, client, model, method, n_samples=3
        )
        
        return {
            "llm_desc": summary.get("llm_desc", ""),
            "df_enriched": summarize_properties_to_df(
                summary["fields"], get_pd_df=False
            ),
            "parquet_dataframe_path": parquet_dataframe_path,
        }
    except Exception as e:
        # Si falla el resumen, se borra el parquet recién creado para no dejar basura
        if not is_demo_dataset and parquet_dataframe_path and os.path.exists(parquet_dataframe_path):
            os.remove(parquet_dataframe_path)
        raise HTTPException(
            status_code=500, detail=f"Error al generar resumen del dataset: {str(e)}"
        )