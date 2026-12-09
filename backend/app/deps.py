import logging
from typing import Annotated

from fastapi import Cookie, Depends, HTTPException
from sqlalchemy.orm import Session

from .database import get_db
from .models import User
from .security import COOKIE, decode_token


log = logging.getLogger("aft")


DB = Annotated[Session, Depends(get_db)]


def current_user(db: DB, aft_token: str | None = Cookie(default=None, alias=COOKIE)) -> User:
    if not aft_token:
        raise HTTPException(401, "Not authenticated")
    payload = decode_token(aft_token)
    if not payload:
        raise HTTPException(401, "Invalid token")
    user = db.get(User, int(payload["sub"]))
    if not user or payload.get("ver") != user.token_version:
        raise HTTPException(401, "Session expired")
    return user


CurrentUser = Annotated[User, Depends(current_user)]


def require_role(*roles: str):
    def dep(u: CurrentUser) -> User:
        if u.role.name not in roles:
            raise HTTPException(403, "Access denied")
        return u
    return dep


Staff = Annotated[User, Depends(require_role("trainer", "admin"))]


Admin = Annotated[User, Depends(require_role("admin"))]


def norm(email: str) -> str:
    return email.strip().lower()


def user_out(u: User) -> dict:
    return {"id": u.id, "name": u.name, "email": u.email, "role": u.role.name,
            "language": u.language, "goal": u.goal, "weight": u.weight}

