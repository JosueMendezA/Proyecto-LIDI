import json_repair
from pydantic import BaseModel
from typing import List
from ..utils import component_utils, llm_utils


class Persona(BaseModel):
    persona: str
    rationale: str


class DataPersona(BaseModel):
    personas: List[Persona]


class PersonaExplorer:

    def __init__(self):
        pass

    def generate(self, summary, model_name, client, n):
        """Generate personas given a summary of data"""

        json_schema = DataPersona.model_json_schema()

        messages = [
            {
                "role": "system", 
                "content": [
                    {
                        "type": "text",
                        "text": component_utils.get_persona_sys_prompt(),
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
                        "text": component_utils.get_persona_user_prompt(n, summary),
                        "cache_control": {
                            "type": "ephemeral"
                        }
                    }
                ]
            },
        ]
        try:
            llm_personas = llm_utils.get_llm_answer(
                client, model_name, messages, guided_json=json_schema
            )
        except Exception as e:
            print(f"Error al intentar obtener una respuesta del LLM para generar personas: {e}")
            raise ValueError(
                "Error al intentar obtener una respuesta del LLM para generar personas."
            )
            
        try:
            return json_repair.repair_json(
                llm_personas, ensure_ascii=False, return_objects=True
            )
        except Exception as e:
            print(f"Error de formato en las personas generadas: {e}")
            raise ValueError(
                """El modelo no devolvió un objeto JSON válido al intentar generar personas. 
                Considera usar un modelo más grande o un modelo con mayor longitud máxima de tokens.
                """
            )
