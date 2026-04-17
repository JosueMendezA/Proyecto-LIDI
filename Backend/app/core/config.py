from dotenv import load_dotenv
import os
from pathlib import Path

# Cargar el archivo .env
env_path = Path(__file__).resolve().parent.parent.parent / ".env"
load_dotenv(dotenv_path=env_path)

class Settings:
    API_KEY: str = os.getenv("OPENROUTER_API_KEY")
    BASE_URL: str = os.getenv("OPENROUTER_BASE_URL")
    MODEL_NAME: str = os.getenv("OPENROUTER_MODEL_NAME")
    FRONTEND_URL: str = os.getenv("FRONTEND_URL")
    DATABASE_URL: str = os.getenv("DATABASE_URL")
    DATABASE_SCHEMA: str = os.getenv("DATABASE_SCHEMA")
    SECRET_KEY: str = os.getenv("SECRET_KEY")
    PERSISTENT_DATA_PATH: str = os.getenv("PERSISTENT_DATA_PATH")
    
settings = Settings()
