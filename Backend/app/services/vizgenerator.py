import pandas as pd
import os
from ..components.VizGenerator import VizGenerator
from ..components.VizRepairer import VizRepairer
from ..components.Executor import ChartExecutor
from fastapi import HTTPException

MAX_TRIES = 3

def generate_plot(
    summary: str,
    model: str,
    client,
    goal: dict,
    library: str,
    dataframe_path: str,
    plots_dir: str,
    plot_id: str, # Este es el visualization_id de la BD
    is_demo: bool
):
    viz_gen = VizGenerator()
    viz_rep = VizRepairer()

    # Se define la ruta de salida ANTES de cualquier operación
    output_filename = f"{plot_id}.webp"
    output_plot_path = os.path.join(plots_dir, output_filename)
    gen_prompt = "-"
    repair_prompt = "-"

    try:
        goal_with_code = viz_gen.generate(summary, goal, model, client, library)
        gen_prompt = goal_with_code["gen_prompt"]
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error al generar el código de visualización: {str(e)}",
        )

    chart_ex = ChartExecutor()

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
        if last_error_details: # Si estamos en un reintento, reparamos el código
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

        # Pasar la ruta de salida completa al ejecutor
        charts = chart_ex.execute(
            data=dataframe,
            goal_with_code=goal_with_code,
            return_error=True,
            timeout_seconds=30,
            output_filename=output_plot_path, # Le decimos exactamente dónde guardar
        )

        if charts[0].status:
            # Si la ejecución tuvo éxito
            return {
                "plot_filename": output_filename,
                "code": goal_with_code["code"],
                "plot_path": output_plot_path,
                "gen_prompt": gen_prompt,
                "repair_prompt": repair_prompt
            }
        else:
            # Si falló, se guardan los detalles del error para el siguiente intento
            last_error_details = {
                "code": charts[0].code,
                "msg": charts[0].error["message"],
                "traceback": charts[0].error["traceback"]
            }
            # Si el error es un Timeout, por ahora no se repara, se sale antes.
            if "Timeout" in last_error_details["msg"]:
                 raise HTTPException(
                    status_code=500,
                    detail=f"Tu visualización está tardando demasiado. Por favor intenta con un objetivo o perfil distinto.",
                )

    # Si luego de los intentos no hubo éxito
    raise HTTPException(
        status_code=500,
        detail=f"No se pudo generar la visualización :c Por favor intenta con otro objetivo.",
    )