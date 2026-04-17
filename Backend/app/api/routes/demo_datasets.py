from fastapi import APIRouter
from pathlib import Path

router = APIRouter()

DEMO_DATASETS_DIR = Path(__file__).resolve().parent.parent.parent.parent / "demo_datasets"

@router.get("/demo_datasets")
def list_datasets():
    return [f.name for f in DEMO_DATASETS_DIR.glob("*") if (f.is_file() and (".git" not in f.name))]