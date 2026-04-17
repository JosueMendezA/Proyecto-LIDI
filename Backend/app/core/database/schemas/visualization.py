import uuid
from typing import Optional, Any
from datetime import datetime
from pydantic import BaseModel

class VisualizationBase(BaseModel):
    persona: Optional[str] = None
    goal: Optional[dict[str, Any]] = None

class VisualizationCreate(VisualizationBase):
    thread_id: uuid.UUID
    generated_code: Optional[str] = None
    plot_path: Optional[str] = None
    public_url: Optional[str] = None
    updated_at: Optional[datetime] = None
    gen_prompt: Optional[dict[str, Any]] = None
    edit_prompt: Optional[dict[str, Any]] = None
    repair_prompt: Optional[dict[str, Any]] = None
    edit_count: Optional[int] = None
    repair_count: Optional[int] = None

class VisualizationUpdate(BaseModel):
    persona: Optional[str] = None
    goal: Optional[dict[str, Any]] = None
    generated_code: Optional[str] = None
    plot_path: Optional[str] = None
    public_url: Optional[str] = None
    updated_at: Optional[datetime] = None
    gen_prompt: Optional[dict[str, Any]] = None
    edit_prompt: Optional[dict[str, Any]] = None
    repair_prompt: Optional[dict[str, Any]] = None
    edit_count: Optional[int] = None
    repair_count: Optional[int] = None

class VisualizationResponse(VisualizationBase):
    id: uuid.UUID
    thread_id: uuid.UUID
    generated_code: Optional[str] = None
    plot_path: Optional[str] = None
    public_url: Optional[str] = None

    class Config:
        from_attributes = True
