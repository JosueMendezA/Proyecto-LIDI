import uuid
from sqlalchemy.orm import Session
from app.core.database import schemas
from app.core.database.models import models

def get_user(db: Session, user_id: uuid.UUID):
    return db.query(models.User).filter(models.User.id == user_id).first()

def get_user_by_google_id(db: Session, google_id: str):
    return db.query(models.User).filter(models.User.google_id == google_id).first()

def get_user_by_email(db: Session, email: str):
    return db.query(models.User).filter(models.User.email == email).first()

def create_user(db: Session, user: schemas.UserCreate):
    db_user = models.User(
        google_id=user.google_id,
        email=user.email,
        name=user.name,
        avatar_url=user.avatar_url,
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

def get_or_create_user(db: Session, payload: dict) -> models.User:
    """Busca un usuario por email y lo crea si no existe."""
    user = get_user_by_email(db, payload["email"])
    if not user:
        user_data = schemas.UserCreate(
            google_id=payload.get("sub"),
            email=payload["email"],
            name=payload.get("name"),
            avatar_url=payload.get("picture"),
        )
        user = create_user(db, user_data)
    return user