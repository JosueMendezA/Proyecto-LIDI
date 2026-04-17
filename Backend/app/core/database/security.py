from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError
from sqlalchemy.orm import Session
from app.core.database.database import get_db
from app.core.database.models import models
from app.core.config import settings
from app.core.database.crud import crud_user

SECRET_KEY = settings.SECRET_KEY
ALGORITHM = "HS256"
auth_scheme = HTTPBearer()


def get_current_active_user(
    credentials: HTTPAuthorizationCredentials = Depends(auth_scheme),
    db: Session = Depends(get_db),
) -> models.User:
    token = credentials.credentials
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])

        if "email" not in payload:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token inválido: falta email",
                headers={"WWW-Authenticate": "Bearer"},
            )

        return crud_user.get_or_create_user(db, payload)

    except JWTError as e:
        print("Error al decodificar JWT:", e)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No se pudieron validar las credenciales",
            headers={"WWW-Authenticate": "Bearer"},
        )
