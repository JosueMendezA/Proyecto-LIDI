import uuid
from sqlalchemy.orm import Session
from app.core.database.models import models
from app.core.database import schemas

def create_dataset_column(
    db: Session, dataset_id: uuid.UUID, column_data: schemas.DatasetColumnCreate
) -> models.DatasetColumn:
    """Crea una columna asociada a un dataset."""
    db_column = models.DatasetColumn(
        dataset_id=dataset_id,
        column_name=column_data.column_name,
        dtype=column_data.dtype,
        na_count=column_data.na_count,
        non_na_count=column_data.non_na_count,
        num_unique_values=column_data.num_unique_values,
        min_value=column_data.min_value,
        max_value=column_data.max_value,
        mean_value=column_data.mean_value,
        std_value=column_data.std_value,
        samples=column_data.samples,
        llm_description=column_data.llm_description,
        llm_semantic_type=column_data.llm_semantic_type,
    )
    db.add(db_column)
    db.commit()
    db.refresh(db_column)
    return db_column


def bulk_insert_dataset_columns(
    db: Session, dataset_id: uuid.UUID, columns_data: list[schemas.DatasetColumnCreate]
):
    """Inserta múltiples columnas en una sola operación."""
    db_columns = [
        models.DatasetColumn(
            dataset_id=dataset_id,
            column_name=c.column_name,
            dtype=c.dtype,
            na_count=c.na_count,
            non_na_count=c.non_na_count,
            num_unique_values=c.num_unique_values,
            min_value=c.min_value,
            max_value=c.max_value,
            mean_value=c.mean_value,
            std_value=c.std_value,
            samples=c.samples,
            llm_description=c.llm_description,
            llm_semantic_type=c.llm_semantic_type,
        )
        for c in columns_data
    ]
    db.add_all(db_columns)
    db.commit()
    return db_columns


def get_columns_by_dataset(db: Session, dataset_id: uuid.UUID) -> list[models.DatasetColumn]:
    """Obtiene todas las columnas de un dataset por su ID."""
    return db.query(models.DatasetColumn).filter(models.DatasetColumn.dataset_id == dataset_id).all()
