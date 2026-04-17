import pandas as pd
import yaml
import re
import logging
from io import BytesIO
from fastapi import HTTPException

logger = logging.getLogger(__name__)


def _read_csv_auto(file_location, encoding):
    """
    Intenta leer CSV con distintos separadores comunes.
    """
    for sep in [",", ";", "\t", "|"]:
        try:
            df = pd.read_csv(file_location, encoding=encoding, sep=sep)
            # Validar que leyó algo
            if df.shape[1] > 1 or not df.empty:
                return df
        except Exception:
            continue # continuar intentando con otro separador
    raise HTTPException(
        status_code=422,
        detail="No se pudo leer el CSV con separadores comunes (, ; \\t |)"
    )


def load_config(config_path="config/config.yaml"):
    """
    Cargar configuración desde un archivo yaml
    """
    with open(config_path, "r") as file:
        config = yaml.safe_load(file)

    return config


def read_dataframe_from_bytes(file_bytes):
    return pd.read_csv(BytesIO(file_bytes), encoding="utf-8")


def read_dataframe(file_location, encoding='utf-8'):
    file_extension = file_location.split('.')[-1].lower()

    read_funcs = {
        'json': lambda: pd.read_json(file_location, orient='records', encoding=encoding),
        'csv': lambda: _read_csv_auto(file_location, encoding),
        'xls': lambda: pd.read_excel(file_location),
        'xlsx': lambda: pd.read_excel(file_location),
        'parquet': pd.read_parquet,
        'feather': pd.read_feather,
        'tsv': lambda: pd.read_csv(file_location, sep="\t", encoding=encoding)
    }

    if file_extension not in read_funcs:
        raise HTTPException(
            status_code=415,
            detail=f"Tipo de archivo no soportado: .{file_extension}"
        )

    try:
        df = read_funcs[file_extension]()
    except UnicodeDecodeError as e:
        logger.error(f"Error de codificación al leer {file_location}: {e}")
        raise HTTPException(
            status_code=422,
            detail="Error de codificación: el archivo no está en UTF-8 válido"
        )
    except ValueError as e:
        logger.error(f"Error de valor al leer {file_location}: {e}")
        raise HTTPException(
            status_code=422,
            detail=f"Error de formato en el dataset: {str(e)}"
        )
    except Exception as e:
        logger.exception(f"Error inesperado al leer {file_location}: {e}")
        raise HTTPException(
            status_code=500,
            detail="Error inesperado al procesar el dataset"
        )

    if df.empty:
        raise HTTPException(
            status_code=400,
            detail="El dataset está vacío o no contiene filas"
        )

    if df.columns.empty:
        raise HTTPException(
            status_code=400,
            detail="El dataset no tiene columnas válidas"
        )

    cleaned_df = clean_column_names(df)

    return cleaned_df


def clean_column_names(df: pd.DataFrame) -> pd.DataFrame:
    """
    Limpia todos los nombres de columna del DataFrame dado.
    param df: El DataFrame con nombres de columnas posiblemente sucios.
    :return: Una copia del DataFrame con los nombres de las columnas limpios.
    """

    cleaned_df = df.copy()
    cleaned_df.columns = [clean_column_name(col) for col in cleaned_df.columns]
    return cleaned_df


def clean_column_name(col_name: str) -> str:
    """
    Limpia el nombre de una columna sustituyendo los caracteres especiales y los espacios por guiones bajos,
    reemplazando tildes por vocales sin tilde y 'ñ' por 'ni'.
    :param col_name: El nombre de la columna a limpiar.
    :return: Una cadena limpiada válida como nombre de columna.
    """

    # Diccionario de reemplazos para tildes y ñ
    reemplazos = {
        'á': 'a',
        'é': 'e',
        'í': 'i',
        'ó': 'o',
        'ú': 'u',
        'Á': 'A',
        'É': 'E',
        'Í': 'I',
        'Ó': 'O',
        'Ú': 'U',
        'ñ': 'ni',
        'Ñ': 'Ni'
    }
    # Aplicar reemplazos de tildes y ñ
    resultado = col_name.strip()
    for caracter_con_tilde, caracter_sin_tilde in reemplazos.items():
        resultado = resultado.replace(caracter_con_tilde, caracter_sin_tilde)

    return re.sub(r'[^0-9a-zA-Z_]', '_', resultado).strip()


def summarize_properties_to_df(properties_list, get_pd_df=False):
    """
    Convierte la lista de propiedades de columnas en un DataFrame.

    Parámetros:
        properties_list (list): Lista de diccionarios con propiedades de cada columna.

    Retorna:
        pd.DataFrame: DataFrame con la información estructurada.
    """
    rows = []

    for item in properties_list:
        column_name = item["column"]
        properties = item["properties"]

        row = {
            "columna": column_name,
            "tipo": properties.get("dtype", ""),
            "descripcion_columna": properties.get("llm_description", None),
            "promedio": properties.get("mean", None),
            "desv_est": properties.get("std", None),
            "min": properties.get("min", None),
            "max": properties.get("max", None),
            # "observaciones": ", ".join(map(str, properties.get("samples", []))),  # Convertir lista a string
            "observaciones": str(properties.get("samples", [])),
            "num_valores_unicos": properties.get("num_unique_values", None),
            "conteo_nulos": properties.get("na_count", None),
            # "conteo_no_nulos": properties.get("non_na_count", None),
        }

        rows.append(row)

    if get_pd_df:
        return pd.DataFrame(rows)
    else:
        return rows


def clean_code_snippet(code_string):
    # Extract code snippet using regex
    cleaned_snippet = re.search(r'```(?:\w+)?\s*([\s\S]*?)\s*```', code_string)

    if cleaned_snippet:
        cleaned_snippet = cleaned_snippet.group(1)
    else:
        cleaned_snippet = code_string

    # remove non-printable characters
    # cleaned_snippet = re.sub(r'[\x00-\x1F]+', ' ', cleaned_snippet)

    return cleaned_snippet
