from ..utils import component_utils, llm_utils


class VizEditor():
    """Edit visualizations from prompt"""

    def __init__(self):
        pass

    def edit(
        self,
        summary,
        goal,
        model_name,
        client,
        code,
        instruction,
        library
    ):
        """Edit a code spec based on instructions"""

        messages = [
            {
                "role": "system",
                "content": [
                    {
                        "type": "text",
                        "text": component_utils.get_viz_editor_sys_prompt(
                            summary,
                            lib=library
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
                        "text": component_utils.get_viz_editor_user_prompt(
                            code,
                            instruction
                        ),
                        "cache_control": {
                            "type": "ephemeral"
                        }
                    }
                ]
            }
        ]
        
        try:
            
            llm_edited_code = llm_utils.get_llm_answer(
                client,
                model_name,
                messages,
            )
            
            messages.append(
                {
                    "role": "assistant",
                    "content": llm_edited_code
                }
            )
            
            return {
                "question": goal["question"],
                "visualization": goal["visualization"],
                "library": library,
                "code": llm_edited_code,
                "edit_prompt": messages
            }
        except Exception as e:
            print(f"Error al intentar editar el código de visualización en VizEditor: {e}")
            raise ValueError(
                "Error al intentar editar el código de visualización."
            )
        
