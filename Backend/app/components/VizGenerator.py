from .Scaffold import ChartScaffold
from ..utils import component_utils, llm_utils


class VizGenerator():
    """Generate visualizations from prompt"""

    def __init__(self):
        pass

    def generate(
        self,
        summary,
        goal,
        model_name,
        client,
        library
    ):
        """Generate visualization code given a summary and a goal"""

        chartsc = ChartScaffold()
        library_template, library_instructions = chartsc.get_template(
            goal["question"],
            goal["visualization"],
            library
        )

        messages = [
            {
                "role": "system", "content": [
                    {
                        "type": "text",
                        "text": component_utils.get_viz_generator_sys_prompt(
                            summary,
                            lang="spanish"
                        ),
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
                        "text": component_utils.get_viz_generator_user_prompt(
                            library_instructions,
                            library_template
                        ),
                        "cache_control": {
                            "type": "ephemeral"
                        }
                    }
                ]
            },
        ]
        
        try:
            
            llm_code_string = llm_utils.get_llm_answer(
                client,
                model_name,
                messages,
            )
            messages.append(
                {
                    "role": "assistant",
                    "content": llm_code_string
                }
            )
            return {
                "question": goal["question"],
                "visualization": goal["visualization"],
                "library": library,
                "code": llm_code_string,
                "gen_prompt": messages
            }
        except Exception as e:
            print(f"Error al intentar obtener una respuesta del LLM para generar el código de visualización: {e}")
            raise ValueError(
                "Error al intentar obtener una respuesta del LLM para generar el código de visualización."
            )
        
        
