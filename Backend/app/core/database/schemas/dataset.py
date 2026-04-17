import uuid
from datetime import datetime
from pydantic import BaseModel
from typing import Optional, Any

class DatasetBase(BaseModel):
    original_name: str | None = None
    storage_path: str | None = None
    is_demo: bool | None = False
    llm_description: str | None = None
    summary: Optional[dict[str, Any]] = None

class DatasetCreate(DatasetBase):
    # No se necesita nada extra para la creación inicial, ya que el placeholder se actualiza después
    pass

class DatasetUpdate(DatasetBase):
    # Todos los campos son opcionales para permitir actualizaciones parciales
    pass

class Dataset(DatasetBase):
    id: uuid.UUID
    user_id: uuid.UUID
    created_at: datetime
    
    class Config:
        from_attributes = True
        
# Schema específico para la respuesta del endpoint /edit-column-desc
class EditColumnDescRequest(BaseModel):
    dataset_id: uuid.UUID
    column_name: str
    new_description: str
    
# Schema específico para la respuesta del endpoint /edit-summ-desc
class EditSummDescRequest(BaseModel):
    dataset_id: uuid.UUID
    new_description: str