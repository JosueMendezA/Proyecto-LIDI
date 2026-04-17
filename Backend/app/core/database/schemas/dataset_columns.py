from pydantic import BaseModel
from typing import Optional, Any
import uuid

class DatasetColumnBase(BaseModel):
    column_name: str
    dtype: Optional[str] = None
    na_count: Optional[int] = None
    non_na_count: Optional[int] = None
    num_unique_values: Optional[int] = None
    min_value: Optional[str] = None
    max_value: Optional[str] = None
    mean_value: Optional[str] = None
    std_value: Optional[str] = None
    samples: Optional[Any] = None
    llm_description: Optional[str] = None
    llm_semantic_type: Optional[str] = None

class DatasetColumnCreate(DatasetColumnBase):
    pass

class DatasetColumnResponse(DatasetColumnBase):
    id: uuid.UUID
    dataset_id: uuid.UUID

    class Config:
        from_attributes = True
