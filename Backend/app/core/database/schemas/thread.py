import uuid
from datetime import datetime
from pydantic import BaseModel
from typing import Any, Optional

class ThreadBase(BaseModel):
    title: str

class ThreadCreate(ThreadBase):
    # No necesita más campos, ya que user_id y dataset_id se pasan directamente a la función CRUD
    pass

class Thread(ThreadBase):
    id: uuid.UUID
    user_id: uuid.UUID
    dataset_id: uuid.UUID
    created_at: datetime
    updated_at: Optional[datetime] = None
    last_person: Optional[str] = None
    last_goal: Optional[dict[str, Any]] = None

    
    class Config:
        from_attributes = True

# Schema específico para la respuesta del endpoint /start-thread
class ThreadResponse(BaseModel):
    thread_id: str
    thread_title: str
    dataset_id: str
    summary: dict | Any
    
# Schema específico para la respuesta del endpoint /get-all-threads
class GetAllThreadResponse(BaseModel):
    id: uuid.UUID
    title: str
    dataset_name: str
    created_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True
        
# Schema específico para el request del endpoint /get-thread-by-id
class GetThreadByIdRequest(BaseModel):
    id: uuid.UUID
    
# Schema específico para la respuesta del endpoint /delete-thread
class DeleteThreadRequest(BaseModel):
    thread_id: uuid.UUID
    
# Schema específico para la respuesta del endpoint /edit-thread
class EditThreadRequest(BaseModel):
    thread_id: uuid.UUID
    new_title: str
    