import json_repair
from pydantic import BaseModel
from typing import List
from ..utils import component_utils, llm_utils


class Goal(BaseModel):
    index: int
    question: str
    visualization: str
    rationale: str


class DataGoals(BaseModel):
    goals: List[Goal]


class GoalExplorer:

    def __init__(self):
        pass

    def generate(
        self,
        summary,
        model_name,
        client,
        persona="A highly skilled data analyst who can come up with complex, insightful goals about data",
        n=5,
    ):
        """
        Genera objetivos a partir de un resumen de datos
        """

        json_schema = DataGoals.model_json_schema()

        messages = [
            {
                "role": "system", 
                "content": [
                    {
                        "type": "text",
                        "text": component_utils.get_goal_sys_prompt(),
                        "cache_control": {
                            "type": "ephemeral"
                        }
                    }
                ],
            },
            {
                "role": "user",
                "content": [
                    {
                        "type": "text",
                        "text": component_utils.get_goal_user_prompt(summary, persona, n),
                        "cache_control": {
                            "type": "ephemeral"
                        }
                    }
                ],
            },
        ]
        try:
            llm_goals = llm_utils.get_llm_answer(
            client, model_name, messages, guided_json=json_schema
            )
        except Exception as e:
            print(f"Error al intentar obtener una respuesta del LLM para generar objetivos de visualización: {e}")
            raise ValueError(
            "Error al intentar obtener una respuesta del LLM para generar objetivos de visualización."
            )
            
        try:
            return json_repair.repair_json(
                llm_goals, ensure_ascii=False, return_objects=True
            )
        except Exception as e:
            print(f"Error de formato en los objetivos de visualización: {e}")
            raise ValueError(
                """El modelo no devolvió un objeto JSON válido al intentar generar los 
                objetivos de visualización. Considera usar un modelo más grande o 
                uno con mayor longitud máxima de tokens."""
            )