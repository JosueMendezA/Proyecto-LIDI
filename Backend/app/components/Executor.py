import json
import queue
import threading
import pandas as pd
import ast
import importlib
import re
import traceback
import io
from pydantic.dataclasses import dataclass
from typing import Any, Dict, Optional, Union
from dataclasses import field
from pathlib import Path
from PIL import Image
import matplotlib
import matplotlib.pyplot as plt
matplotlib.use('Agg')

@dataclass
class ChartExecutorResponse:
    """Response from a visualization execution"""
    goal_question: Optional[str]
    status: bool
    code: str
    library: str
    goal_visualization: Optional[Union[str, dict]] = field(default=None)
    processed_dataframe: Optional[Any] = None
    error: Optional[Dict] = None
    output_filename: Optional[str] = None
    plot_public_url: Optional[str] = None

    def __post_init__(self):
        # Si goal_visualization es un dict, se convierte a JSON string
        if isinstance(self.goal_visualization, dict):
            self.goal_visualization = json.dumps(self.goal_visualization)


def preprocess_code(code):
    code = code.replace("<imports>", "").replace(
        "<stub>", "").replace("<transforms>", "").replace("python", "")
    if "chart, data_filtered = plot(data)" in code:
        index = code.find("chart, data_filtered = plot(data)")
        if index != -1:
            code = code[:index + len("chart, data_filtered = plot(data)")]
    if "```" in code:
        pattern = r"```(?:\w+\n)?([\s\S]+?)```"
        matches = re.findall(pattern, code)
        if matches:
            code = matches[0]
    if "import" in code:
        index = code.find("import")
        if index != -1:
            code = code[index:]
    code = code.replace("```", "")
    if "chart, data_filtered = plot(data)" not in code:
        code = code + "\nchart, data_filtered = plot(data)"
    code = code.replace("aspd", "as pd")

    return code


def get_globals_dict(code_string, data):
    tree = ast.parse(code_string)

    imported_modules = []
    for node in tree.body:
        if isinstance(node, ast.Import):
            for alias in node.names:
                module = importlib.import_module(alias.name)
                imported_modules.append((alias.name, alias.asname, module))
        elif isinstance(node, ast.ImportFrom):
            module = importlib.import_module(node.module)
            for alias in node.names:
                obj = getattr(module, alias.name)
                imported_modules.append(
                    (f"{node.module}.{alias.name}", alias.asname, obj))
    globals_dict = {}
    for module_name, alias, obj in imported_modules:
        if alias:
            globals_dict[alias] = obj
        else:
            globals_dict[module_name.split(".")[-1]] = obj

    ex_dicts = {"pd": pd, "data": data, "plt": plt}
    globals_dict.update(ex_dicts)
    return globals_dict


class ChartExecutor:
    def __init__(self) -> None:
        pass

    def _run_execution(
        self,
        code,
        ex_locals,
        goal_with_code,
        queue_result,
        output_filename: Optional[str] = None
    ):
        """Ejecuta el código y guarda el resultado en una cola"""
        try:
            # print("Paso 4: Ejecutando código")
            exec(code, ex_locals)

            # print("Paso 5: Código ejecutado")

            # print("Paso 6: Verificando 'chart'")
            if "chart" not in ex_locals:
                raise ValueError("El código no definió la variable 'chart'")

            # print("Paso 7: Generando imagen")

            # Configurar el estilo del gráfico
            plt.gca().set_frame_on(False)
            plt.grid(color="lightgray", linestyle="dashed", zorder=-10)
            # Guardar la imagen
            img_buffer = io.BytesIO()
            plt.savefig(
                img_buffer,
                format="png",
                dpi=200,
                bbox_inches='tight'
            )
            img_buffer.seek(0) # Rebobinar el buffer para leerlo
            
            # Abrir con Pillow y convertir a WebP optimizado
            with Image.open(img_buffer) as img:
                if img.mode in ("RGBA", "P"):
                    img = img.convert("RGB")
                
                webp_buffer = io.BytesIO()
                img.save(webp_buffer, format="webp", quality=95)
                webp_buffer.seek(0)
                
            # guardar en local
            with open(output_filename, "wb") as f:
                f.write(webp_buffer.getvalue())

            # print(f"Paso 8: Imagen guardada en {output_path}")

            processed_df = None
            for key, value in ex_locals.items():
                if isinstance(value, pd.DataFrame) and key == 'data_filtered':
                    processed_df = value  # Selecciona el último DataFrame que apareció en el codigo

            result = ChartExecutorResponse(
                goal_question=goal_with_code["question"],
                goal_visualization=goal_with_code["visualization"],
                status=True,
                code=code,
                library=goal_with_code["library"],
                processed_dataframe=processed_df,
                output_filename=output_filename,
                # plot_public_url=supabase_public_url
            )
        except Exception as exception_error:
            # print(f"Error en ejecución:\n{str(exception_error)}")
            # print(f"Traceback:\n{traceback.format_exc()}")
            result = ChartExecutorResponse(
                goal_question=goal_with_code["question"],
                goal_visualization=goal_with_code["visualization"],
                status=False,
                code=code,
                library=goal_with_code["library"],
                error={
                    "message": str(exception_error),
                    "traceback": traceback.format_exc(),
                },
                output_filename=output_filename
            )
        finally:
            plt.clf()
            plt.close('all')
            # print("Paso 10: Estado limpiado")

        queue_result.put(result)

    def execute(
        self,
        data,
        goal_with_code,
        return_error,
        timeout_seconds,
        output_filename: Optional[str] = None
    ):
        charts = []
        code = preprocess_code(goal_with_code["code"])
        # print(f"Paso 1: Código preprocesado:\n{code}")

        try:
            # print("Paso 2: Limpiando estado de matplotlib")
            plt.clf()
            plt.close('all')

            # print("Paso 3: Preparando globals")
            code = code.replace("aspd", "as pd")
            ex_locals = get_globals_dict(code, data)
            queue_result = queue.Queue()
            thread = threading.Thread(
                target=self._run_execution,
                args=(
                    code,
                    ex_locals,
                    goal_with_code,
                    queue_result,
                    output_filename 
                )
            )
            thread.start()
            thread.join(timeout=timeout_seconds)

            if thread.is_alive():
                print(
                    f"Timeout: La ejecución excedió {timeout_seconds} segundos"
                )
                # No podemos matar el hilo directamente en Python, pero marcamos el timeout
                charts.append(
                    ChartExecutorResponse(
                        goal_question=goal_with_code["question"],
                        goal_visualization=goal_with_code["visualization"],
                        status=False,
                        code=code,
                        library=goal_with_code["library"],
                        error={
                            "message": f"Timeout: La ejecución excedió {timeout_seconds} segundos",
                            "traceback": "",
                        },
                        output_filename=output_filename
                    )
                )
            else:
                result = queue_result.get_nowait()
                charts.append(result)

        except Exception as exception_error:
            print(f"Error al ejecutar código:\n{str(exception_error)}")
            print(f"Traceback:\n{traceback.format_exc()}")
            if return_error:
                charts.append(
                    ChartExecutorResponse(
                        goal_question=goal_with_code["question"],
                        goal_visualization=goal_with_code["visualization"],
                        status=False,
                        code=code,
                        library=goal_with_code["library"],
                        error={
                            "message": str(exception_error),
                            "traceback": traceback.format_exc(),
                        },
                        output_filename=output_filename
                    )
                )
        finally:
            plt.close('all')
            # print("Paso 11: Estado limpiado")

        # print("Paso 12: Ejecución completada")

        return charts
