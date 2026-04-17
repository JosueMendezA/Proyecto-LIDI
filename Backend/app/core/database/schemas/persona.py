from pydantic import BaseModel

# Schema específico para el request del endpoint /generate-personas
class PersonasRequest(BaseModel):
    thread_id: str
    num_profiles: int