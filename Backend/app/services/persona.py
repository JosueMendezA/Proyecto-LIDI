from ..components.Persona import PersonaExplorer
from fastapi import HTTPException


def generate_personas(
    summary,
    model_name,
    client,
    num_profiles
):
    person = PersonaExplorer()
    
    try:
        return person.generate(
            summary,
            model_name,
            client,
            num_profiles
        )
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error al generar perfiles de usuario. {str(e)}"
        )
