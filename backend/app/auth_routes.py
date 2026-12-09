import time

from fastapi import APIRouter, Cookie, HTTPException, Request, Response
from slowapi.util import get_remote_address
from sqlalchemy import select

from .deps import CurrentUser, DB, log, norm, user_out
from .limits import limiter
from .models import Role, User
from .schemas import LoginIn, RegisterIn
from .security import COOKIE, DUMMY_HASH, clear_auth_cookie, create_token, decode_token, hash_pw, set_auth_cookie, verify_pw
from .services import _failed, login_locked

router = APIRouter()


@router.post("/api/auth/register", status_code=201)
@limiter.limit("10/minute")
def register(request: Request, body: RegisterIn, response: Response, db: DB):
    email = norm(body.email)
    if db.scalar(select(User.id).where(User.email == email)):
        raise HTTPException(400, "Email already used")
    athlete = db.scalar(select(Role).where(Role.name == "athlete"))  # публично — только спортсмен
    u = User(role_id=athlete.id, email=email, name=body.name.strip(),
             password_hash=hash_pw(body.password))
    db.add(u)
    db.commit()
    db.refresh(u)
    set_auth_cookie(response, create_token(u.id, u.token_version))
    return user_out(u)


@router.post("/api/auth/login")
@limiter.limit("10/minute")
def login(request: Request, body: LoginIn, response: Response, db: DB):
    email = norm(body.email)
    if login_locked(email):
        raise HTTPException(429, "Too many attempts, try again later")
    u = db.scalar(select(User).where(User.email == email))
    ok = verify_pw(body.password, u.password_hash if u else DUMMY_HASH)
    if not u or not ok:
        _failed[email].append(time.monotonic())
        log.warning("failed login for %s from %s", email, get_remote_address(request))
        raise HTTPException(401, "Wrong email or password")
    _failed.pop(email, None)
    set_auth_cookie(response, create_token(u.id, u.token_version))
    return user_out(u)


@router.post("/api/auth/logout")
def logout(response: Response, db: DB, aft_token: str | None = Cookie(default=None, alias=COOKIE)):
    payload = decode_token(aft_token) if aft_token else None
    if payload:
        user = db.get(User, int(payload["sub"]))
        if user and payload.get("ver") == user.token_version:
            user.token_version += 1  # старый токен перестаёт работать везде
            db.commit()
    clear_auth_cookie(response)
    return {"ok": True}


@router.get("/api/auth/me")
def me(u: CurrentUser):
    return user_out(u)

