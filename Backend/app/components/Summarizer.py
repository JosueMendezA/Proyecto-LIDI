import json_repair
import pandas as pd
import warnings
from ..utils import component_utils, llm_utils
from pydantic import BaseModel
from typing import List


class FieldInfo(BaseModel):
    name: str
    description: str
    semantic_type: str


class DatasetAnnotation(BaseModel):
    dataset_description: str
    fields: List[FieldInfo]


class Summarizer():
    def __init__(self):
        self.summary = None
        
    def _truncate(self, value, max_len=100):
        if isinstance(value, str) and len(value) > max_len:
            return value[:max_len] + "..."
        return value

    def check_type(self, dtype, value):
        """
        Convierte el valor al tipo correcto para asegurar que es serializable con JSON
        """

        if "float" in str(dtype):
            # return float(value)
            return f"{float(value):.2f}"

        elif "int" in str(dtype):
            # return int(value)
            return f"{int(value):.2f}"

        else:
            return value

    def get_column_properties(self, df, n_samples):
        """
        Obtener las propiedades de cada columna en un DataFrame pandas
        """

        properties_list = []
        for column in df.columns:
            dtype = df[column].dtype
            properties = {}

            properties["na_count"] = int(df[column].isna().sum())
            properties["non_na_count"] = len(df) - properties["na_count"]

            # Detectar números
            if pd.api.types.is_numeric_dtype(df[column]):
                properties["dtype"] = "number"
                properties["mean"] = self.check_type(dtype, df[column].mean())
                properties["std"] = self.check_type(dtype, df[column].std())
                properties["min"] = self.check_type(dtype, df[column].min())
                properties["max"] = self.check_type(dtype, df[column].max())

            # Boolean
            elif pd.api.types.is_bool_dtype(df[column]):
                properties["dtype"] = "boolean"

            # Fechas y tiempos
            elif pd.api.types.is_datetime64_any_dtype(df[column]):
                properties["dtype"] = "date"
            elif dtype == object:
                # Intentar detectar fecha completa
                try:
                    with warnings.catch_warnings():
                        warnings.simplefilter("ignore")
                        pd.to_datetime(df[column], errors="raise")
                    properties["dtype"] = "date"
                except Exception:
                    # Intentar detectar hora
                    try:
                        pd.to_datetime(df[column], format="%H:%M:%S", errors="raise")
                        properties["dtype"] = "time"
                    except Exception:
                        # Categoría vs string
                        if df[column].nunique() < 10:
                            properties["dtype"] = "category"
                        else:
                            properties["dtype"] = "string"

            elif pd.api.types.is_categorical_dtype(df[column]):
                properties["dtype"] = "category"

            else:
                properties["dtype"] = str(dtype)

            # Añadir min/max para fechas o horas
            if properties["dtype"] in ["date", "time"]:
                cast_col = None
                if properties["dtype"] == "date":
                    try:
                        cast_col = pd.to_datetime(df[column], errors="coerce")
                    except Exception:
                        cast_col = pd.Series([pd.NaT] * len(df[column]))
                elif properties["dtype"] == "time":
                    try:
                        cast_col = pd.to_datetime(df[column], format="%H:%M:%S", errors="coerce").dt.time
                    except Exception:
                        cast_col = pd.Series([None] * len(df[column]))

                if cast_col is not None:
                    try:
                        if properties["dtype"] == "date":
                            if pd.notna(cast_col.min()):
                                properties["min"] = cast_col.min().isoformat()
                            if pd.notna(cast_col.max()):
                                properties["max"] = cast_col.max().isoformat()
                        elif properties["dtype"] == "time":
                            if cast_col.min() is not None:
                                properties["min"] = cast_col.min().strftime("%H:%M:%S")
                            if cast_col.max() is not None:
                                properties["max"] = cast_col.max().strftime("%H:%M:%S")
                    except Exception:
                        properties["min"] = None
                        properties["max"] = None

            # Info de valores distintos
            properties["num_unique_values"] = df[column].nunique()

            # Info para ejemplos (samples)
            non_null_values = df[column][df[column].notnull()].unique()
            num_samples = min(int(n_samples), len(non_null_values))            
            samples = (
                pd.Series(non_null_values)
                .sample(num_samples, random_state=42)
                .apply(lambda v: self._truncate(v, 100))
                .tolist()
                if num_samples > 0
                else []
            )
            properties["samples"] = samples

            properties_list.append(
                {"column": column, "properties": properties}
            )

        return properties_list

    def enrich(self,
               base_summary,
               model_name,
               client
               ):
        """
        Enriquecer el resumen de datos con descripciones
        """

        json_schema = DatasetAnnotation.model_json_schema()

        messages = [
            {
                "role": "system", 
                "content": [
                    {
                        "type": "text",
                        "text": component_utils.get_summarizer_sys_prompt(),
                        "cache_control": {
                            "type": "ephemeral"
                        }
                    }
                ]
            },
            {
                "role": "user", 
                "content": [
                    {
                        "type": "text",
                        "text": component_utils.get_summarizer_user_prompt(base_summary),
                        "cache_control": {
                            "type": "ephemeral"
                        }
                    }
                ]
            },
        ]
        try:
            enriched_summary = llm_utils.get_llm_answer(
                client,
                model_name,
                messages,
                guided_json=json_schema
            )
            
        except Exception as e:
            print(f"Error al intentar obtener una respuesta del LLM para generar el resumen del dataset: {e}")
            raise ValueError(
                 "Error al intentar obtener una respuesta del LLM para generar el resumen del dataset."
            )   
        try:
            return json_repair.repair_json(enriched_summary, ensure_ascii=False, return_objects=True)
        except Exception as e:
            print(f"Error de formato en el resumen: {e}")
            raise ValueError(
                f"""El modelo no devolvió un objeto JSON válido al intentar generar el 
                resumen del dataset.
                Considera usar un modelo más grande o un modelo con mayor longitud máxima de tokens.""")

    def summarize(self,
                  dataframe_name,
                  data,
                  client,
                  model_name,
                  summary_method,
                  n_samples
                  ):
        """
        Resumir datos de un DataFrame de pandas o de una ubicación de archivo.
        summary_method => default, sin descripciones de llm
        summary_method => llm, con desc de llm
        summary_method => columns, sin llm, solo nombres de columnas
        """

        data_properties = self.get_column_properties(data, n_samples)

        # construcción del resumen de una sola etapa por defecto (default)
        base_summary = {
            "file_name": dataframe_name,
            "fields": data_properties,
        }

        if summary_method == "LLM":
            # resumen con enriquecimiento de llm
            llm_summary = self.enrich(
                base_summary,
                model_name,
                client
            )

            # Unificar y agregar la información del llm en el primer resumen
            base_summary["llm_desc"] = llm_summary['dataset_description']
            for field in base_summary['fields']:
                column_name = field['column']
                # Buscar el campo correspondiente en el segundo diccionario
                matching_field = next(
                    (item for item in llm_summary['fields'] if item['name'] == column_name), None)
                if matching_field:
                    # Agregar la descripción al primer diccionario
                    field['properties']['llm_description'] = matching_field['description']
                else:
                    # Si no hay coincidencia, se pone "-"
                    field['properties']['llm_description'] = "-"

        return data, base_summary, llm_summary
