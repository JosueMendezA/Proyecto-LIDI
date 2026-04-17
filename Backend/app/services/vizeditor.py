# backend/app/services/vizeditor.py

import pandas as pd
import os
from ..components.Executor import ChartExecutor
from ..components.VizEditor import VizEditor
from ..components.VizRepairer import VizRepairer
from fastapi import HTTPException

MAX_TRIES = 3

def edit_plot(
    summary: str,
    model: str,
    client,
    goal: dict,
    library: str,
    dataframe_path: str,
    plots_dir: str,
    code: str,
    instruction: str,
    plot_id: str,
    is_demo: bool
):
    """
    Edita una visualización existente siguiendo la guía de vizgenerator.
    """
    viz_editor = VizEditor()
    viz_rep = VizRepairer()
    chart_ex = ChartExecutor()

    # Se define la ruta de salida ANTES de cualquier operación
    output_filename = f"{plot_id}.webp"
    output_plot_path = os.path.join(plots_dir, output_filename)
    edit_prompt = "-"
    repair_prompt = "-"

    # Obtener nuevo código del LLM
    try:
        goal_with_code = viz_editor.edit(summary, goal, model, client, code, instruction, library)
        edit_prompt = goal_with_code["edit_prompt"]
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error al editar el código de visualización: {str(e)}"
        )

    try:
        if is_demo:
            dataframe = pd.read_csv(dataframe_path, encoding="utf-8")
        else:
            dataframe = pd.read_parquet(dataframe_path)
    except Exception as e:
        try:
            dataframe = pd.read_csv(dataframe_path, encoding="utf-8")
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Error al intentar leer el dataset almacenado: {str(e)}",
            )

    # Bucle de intentos de ejecución y reparación
    last_error_details = {}
    for _ in range(MAX_TRIES):
        if last_error_details:
            repaired_code = viz_rep.repare(
                summary=summary,
                code=last_error_details["code"],
                error_msg=last_error_details["msg"],
                error_trace=last_error_details["traceback"],
                model_name=model,
                client=client,
                library=library
            )
            goal_with_code["code"] = repaired_code["llm_repaired_code"]
            repair_prompt = repaired_code["repair_prompt"]

        charts = chart_ex.execute(
            data=dataframe,
            goal_with_code=goal_with_code,
            return_error=True,
            timeout_seconds=30,
            output_filename=output_plot_path
        )

        if charts[0].status:
            # Si la ejecución tuvo éxito
            return {
                "plot_filename": output_filename,
                "code": goal_with_code["code"],
                "plot_path": output_plot_path,
                "edit_prompt": edit_prompt,
                "repair_prompt": repair_prompt
            }
        else:
            last_error_details = {
                "code": charts[0].code,
                "msg": charts[0].error["message"],
                "traceback": charts[0].error["traceback"]
            }
            # Si el error es un Timeout, por ahora no se repara, se sale antes.
            if "Timeout" in last_error_details["msg"]:
                raise HTTPException(
                    status_code=500,
                    detail="La edición de tu visualización está tardando demasiado. Intenta con otra instrucción."
                )

    # Si luego de los intentos no hubo éxito
    raise HTTPException(
        status_code=500,
        detail=f"No se pudo editar la visualización :c Intenta con otra instrucción."
    )
