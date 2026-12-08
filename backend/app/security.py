import os
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi import Response

ENV = os.getenv("ENV", "development")
SECRET = os.getenv("JWT_SECRET", "")
if ENV == "production" and len(SECRET) < 32:
    raise RuntimeError("JWT_SECRET must be set (>= 32 chars) in production")
SECRET = SECRET or "dev-insecure-change-me"

ALGO = "HS256"
EXPIRE_MIN = int(os.getenv("JWT_EXPIRES_MIN", "60"))
COOKIE_SECURE = os.getenv("COOKIE_SECURE", "false").lower() == "true"
COOKIE = "aft_token"


def hash_pw(p: str) -> str:
    return bcrypt.hashpw(p.encode(), bcrypt.gensalt(rounds=12)).decode()


def verify_pw(p: str, h: str) -> bool:
    try:
        return bcrypt.checkpw(p.encode(), h.encode())
    except ValueError:
        return False


DUMMY_HASH = hash_pw("timing-equalizer")


def create_token(user_id: int, version: int) -> str:
    now = datetime.now(timezone.utc)
    payload = {"sub": str(user_id), "ver": version, "iat": now, "exp": now + timedelta(minutes=EXPIRE_MIN)}
    return jwt.encode(payload, SECRET, algorithm=ALGO)


def decode_token(token: str) -> dict | None:
    try:
        return jwt.decode(token, SECRET, algorithms=[ALGO])
    except jwt.PyJWTError:
        return None


def set_auth_cookie(response: Response, token: str) -> None:
    response.set_cookie(COOKIE, token, httponly=True, samesite="strict",
                        secure=COOKIE_SECURE, max_age=EXPIRE_MIN * 60, path="/")


def clear_auth_cookie(response: Response) -> None:
    response.delete_cookie(COOKIE, path="/", httponly=True, samesite="strict", secure=COOKIE_SECURE)
