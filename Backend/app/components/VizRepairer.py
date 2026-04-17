from ..utils import component_utils, llm_utils

class VizRepairer():
    """Fix visualization code based on feedback"""

    def __init__(self):
        pass

    def repare(
        self, 
        summary,
        code, 
        error_msg,
        error_trace,
        model_name,
        client,
        library):
        """Fix a code spec based on error message"""

        messages = [
            {
                "role": "system", 
                "content": [
                    {
                        "type": "text",
                        "text": component_utils.get_viz_repairer_sys_prompt(summary, 
                                                                            library),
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
                        "text": component_utils.get_viz_repairer_user_prompt(code,
                                                                             error_msg,
                                                                             error_trace
                                                                            ),
                        "cache_control": {
                            "type": "ephemeral"
                        }
                    }
                ]
            }
        ]
        
        try:
            llm_repaired_code = llm_utils.get_llm_answer(client, 
                                                        model_name, 
                                                        messages, 
                                                        )
            
            messages.append(
                {
                    "role": "assistant",
                    "content": llm_repaired_code
                }
            )
            return {
                "llm_repaired_code": llm_repaired_code,
                "repair_prompt": messages
            }
                
        except Exception as e:
            print(f"Error al intentar reparar el código de visualización: {e}")
            raise ValueError(
                "Error al intentar reparar el código de visualización."
            )

        