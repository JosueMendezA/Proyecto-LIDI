import uuid
from sqlalchemy.orm import Session
from app.core.database.models import models

def get_all_threads_by_user_id(db: Session, user_id: uuid.UUID) -> models.Thread | None:
    """Obtiene todos los hilos de un usuario, para mostrarlos en la UI en el sidebar"""
    
    return db.query(models.Thread).filter(
        models.Thread.user_id == user_id
    ).all()

def get_thread_by_id_for_user(db: Session, thread_id: str, user_id: uuid.UUID) -> models.Thread | None:
    """Obtiene un hilo por su ID, asegurando que pertenezca al usuario especificado."""
        
    return db.query(models.Thread).filter(
        models.Thread.id == thread_id, 
        models.Thread.user_id == user_id
    ).first()

def create_thread(db: Session, user_id: uuid.UUID, dataset_id: uuid.UUID, title: str) -> models.Thread:
    """Crea un nuevo hilo para un usuario asociado a un dataset."""
    db_thread = models.Thread(
        user_id=user_id,
        dataset_id=dataset_id,
        title=title
    )
    db.add(db_thread)
    db.commit()
    db.refresh(db_thread)
    return db_thread

def update_thread(db: Session, thread_id: uuid.UUID, updates: dict) -> models.Thread | None:
    """Actualiza campos de un thread específico."""
    db_thread = db.query(models.Thread).filter(models.Thread.id == thread_id).first()
    if not db_thread:
        return None

    for key, value in updates.items():
        setattr(db_thread, key, value)

    db.commit()
    db.refresh(db_thread)
    return db_thread

def delete_thread(db: Session, thread_id:uuid.UUID):
    db_thread = db.query(models.Thread).filter(models.Thread.id == thread_id).first()
    
    if db_thread:
        db.delete(db_thread)
        db.commit()
        
    return db_thread