from pydantic import BaseModel

# Schema específico para el request del endpoint /generate-plot
class GoalSelection(BaseModel):
    question: str
    visualization: str


class PlotRequest(BaseModel):
    thread_id: str
    profile: str
    goal: GoalSelection
    library: str


class EditPlotRequest(BaseModel):
    thread_id: str
    plot_id: str
    instruction: str


class DeletePlotRequest(BaseModel):
    thread_id: str
    plot_id: str