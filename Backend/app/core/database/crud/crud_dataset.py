import uuid
from sqlalchemy.orm import Session
from app.core.database import schemas
from app.core.database.models import models
from sqlalchemy.orm.attributes import flag_modified


def create_dataset_placeholder(db: Session, user_id: uuid.UUID) -> models.Dataset:
    """Crea una entrada de dataset con valores temporales solo para obtener un ID.
    Estos valores se actualizarán inmediatamente después de procesar el archivo.
    """
    db_dataset = models.Dataset(
        user_id=user_id,
        original_name="placeholder",
        storage_path="placeholder",
        llm_description="{}",
        summary=None
    )
    db.add(db_dataset)
    db.commit()
    db.refresh(db_dataset)
    return db_dataset


def update_dataset(db: Session, dataset_id: uuid.UUID, dataset_data: schemas.DatasetUpdate) -> models.Dataset:
    """Actualiza un dataset existente con nueva información."""
    db_dataset = db.query(models.Dataset).filter(models.Dataset.id == dataset_id).first()
    if db_dataset:
        update_data = dataset_data.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(db_dataset, key, value)
        db.commit()
        db.refresh(db_dataset)
    return db_dataset

def delete_dataset(db: Session, dataset_id: uuid.UUID):
    """Elimina un dataset de la base de datos."""
    db_dataset = db.query(models.Dataset).filter(models.Dataset.id == dataset_id).first()
    if db_dataset:
        db.delete(db_dataset)
        db.commit()
    return db_dataset

def get_dataset_info(db: Session, dataset_id: uuid.UUID):
    return db.query(models.Dataset).filter(models.Dataset.id == dataset_id).first()

def update_column_description(
    db: Session,
    dataset_id: uuid.UUID,
    column_name: str,
    new_description: str
):
    """Actualiza la descripción de una columna en dataset_columns y en el JSON summary del dataset."""
    # Actualizar dataset_columns
    column = (
        db.query(models.DatasetColumn)
        .filter(
            models.DatasetColumn.dataset_id == dataset_id,
            models.DatasetColumn.column_name == column_name,
        )
        .first()
    )

    if not column:
        return None

    column.llm_description = new_description
    db.commit()
    db.refresh(column)

    # Actualizar también el campo summary (jsonb) del dataset
    dataset = (
        db.query(models.Dataset)
        .filter(models.Dataset.id == dataset_id)
        .first()
    )

    if dataset and dataset.summary:
        summary = dataset.summary
        # Buscar la columna dentro del JSON
        if "df_enriched" in summary:
            for col in summary["df_enriched"]:
                if col.get("columna") == column_name:
                    col["descripcion_columna"] = new_description
                    break
            # Actualizar el JSON en BD
            dataset.summary = summary
            flag_modified(dataset, "summary")
            
            db.commit()
            db.refresh(dataset)

    return column

def update_summary(
    db: Session,
    dataset_id: uuid.UUID,
    new_description: str
):
    """Actualiza el resumen de un dataset."""
    dataset = (
        db.query(models.Dataset)
        .filter(models.Dataset.id == dataset_id)
        .first()
    )

    if not dataset:
        return None

    dataset.llm_description = new_description
    flag_modified(dataset, "llm_description")
    
    db.commit()
    db.refresh(dataset)
    
    # Actualizar también el campo llm_desc en el summary (jsonb) del dataset
    if dataset and dataset.summary:
        summary = dataset.summary
        summary["llm_desc"] = new_description
        dataset.summary = summary
        flag_modified(dataset, "summary")
        
        db.commit()
        db.refresh(dataset)
        
    return dataset
