from sqlalchemy.orm import Session
from app.core.database.models import models
from app.core.database.schemas import visualization as schemas
from sqlalchemy.orm.attributes import flag_modified
import uuid


def create_visualization(db: Session, viz_data: schemas.VisualizationCreate) -> models.Visualization:
    db_viz = models.Visualization(
        thread_id=viz_data.thread_id,
        persona=viz_data.persona,
        goal=viz_data.goal,
        generated_code=viz_data.generated_code,
        plot_path=viz_data.plot_path,
        public_url=viz_data.public_url,
        updated_at=viz_data.updated_at,
        gen_prompt=viz_data.gen_prompt,
        edit_prompt=viz_data.edit_prompt,
        repair_prompt=viz_data.repair_prompt,
        edit_count=viz_data.edit_count,
        repair_count=viz_data.repair_count
    )
    db.add(db_viz)
    db.commit()
    db.refresh(db_viz)
    return db_viz

def update_visualization(db: Session, visualization_id: uuid.UUID, viz_data: schemas.VisualizationUpdate) -> models.Visualization:
    db_viz = db.query(models.Visualization).filter(models.Visualization.id == visualization_id).first()
    if not db_viz:
        return None
    
    updates = viz_data.model_dump(exclude_unset=True)

    for key, value in updates.items():
        setattr(db_viz, key, value)
        
    flag_modified(db_viz, "edit_prompt")
    flag_modified(db_viz, "repair_prompt")
    
    db.commit()
    db.refresh(db_viz)
    return db_viz

def delete_visualization(db: Session, visualization_id: uuid.UUID):
    db_viz = db.query(models.Visualization).filter(models.Visualization.id == visualization_id).first()
    if db_viz:
        db.delete(db_viz)
        db.commit()
    return db_viz

def get_visualization_by_id(db: Session, visualization_id: uuid.UUID, user_id: uuid.UUID) -> models.Visualization:
    """
    Obtiene una visualización por ID asegurando que pertenezca al usuario.
    Incluye el join con Thread → User para validar propiedad.
    """
    return (
        db.query(models.Visualization)
        .join(models.Thread)
        .filter(
            models.Visualization.id == visualization_id,
            models.Thread.user_id == user_id
        )
        .first()
    )
    
def get_all_visualizations_by_thread_id(db: Session, thread_id: uuid.UUID, user_id: uuid.UUID) -> models.Visualization:

    return (
        db.query(models.Visualization)
        .join(models.Thread)
        .filter(
            models.Thread.id == thread_id,
            models.Thread.user_id == user_id
        )
        .all()
    )

