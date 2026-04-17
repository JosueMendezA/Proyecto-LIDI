from pydantic import BaseModel

# Schema específico para el request del endpoint /generate-personas
class GoalsRequest(BaseModel):
    thread_id: str
    persona: str
    num_goals: int
    
class GoalSelection(BaseModel):
    question: str
    visualization: str