import uuid
from pydantic import BaseModel, EmailStr

class UserBase(BaseModel):
    email: EmailStr
    name: str | None = None
    avatar_url: str | None = None

class UserCreate(UserBase):
    google_id: str

class User(UserBase):
    id: uuid.UUID
    
    class Config:
        from_attributes = True