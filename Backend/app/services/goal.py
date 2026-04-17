from ..components.Goal import GoalExplorer
from fastapi import HTTPException


def generate_goals(
    summary,
    model_name,
    client,
    persona,
    num_goals
):
    goal = GoalExplorer()
    
    try:
        return goal.generate(
            summary,
            model_name,
            client,
            persona,
            num_goals
        )
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error al generar objetivos de visualización: {str(e)}"    
        )
