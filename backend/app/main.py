import json
import logging
import os
import time
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from typing import Annotated
from urllib.parse import urlparse

from fastapi import FastAPI, Depends, HTTPException, Query, Request, Response, Cookie
from fastapi.responses import JSONResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address
from sqlalchemy import select, func, text, update, or_
from sqlalchemy.orm import Session

from .database import Base, engine, get_db, SessionLocal
from .models import (Role, User, Exercise, WorkoutPlan, PlanItem,
                     WorkoutSession, PoseAnalysis, Notification, CoachRequest, Message, AuditLog)
from .schemas import (RegisterIn, LoginIn, ProfileIn, PlanIn, SessionIn,
                      NotifyIn, UserAdminIn, ExerciseIn, RequestIn, RespondIn, MessageIn, ReadIn,
                      PasswordChangeIn)
from .security import (hash_pw, verify_pw, create_token, decode_token, DUMMY_HASH,
                       set_auth_cookie, clear_auth_cookie, COOKIE)
from .seed import run_seed

PROD = os.getenv("ENV", "development") == "production"
log = logging.getLogger("aft")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")


def migrate() -> None:
    """Добавляет колонки, появившиеся после первого релиза, не теряя данных (PostgreSQL)."""
    if engine.dialect.name != "postgresql":
        return
    with engine.begin() as conn:
        conn.execute(text("ALTER TABLE exercises ADD COLUMN IF NOT EXISTS code VARCHAR(30)"))
        conn.execute(text("ALTER TABLE pose_analyses ADD COLUMN IF NOT EXISTS hold_s INTEGER NOT NULL DEFAULT 0"))
        conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0"))


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    migrate()
    with SessionLocal() as db:
        run_seed(db)
    yield


app = FastAPI(
    title="AI Fitness Trainer API",
    lifespan=lifespan,
    docs_url=None if PROD else "/api/docs",
    openapi_url=None if PROD else "/api/openapi.json",
    redoc_url=None,
)
limiter = Limiter(key_func=get_remote_address, default_limits=["300/minute"])
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

DB = Annotated[Session, Depends(get_db)]


@app.middleware("http")
async def security_middleware(request: Request, call_next):
    is_api = request.url.path.startswith("/api/")
    if is_api and request.method not in ("GET", "HEAD", "OPTIONS"):
        origin = request.headers.get("origin")
        if origin and urlparse(origin).hostname != request.url.hostname:
            log.warning("blocked cross-origin %s %s from %s", request.method, request.url.path, origin)
            return JSONResponse({"detail": "Cross-origin request blocked"}, status_code=403)
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("Cross-Origin-Opener-Policy", "same-origin")
    response.headers.setdefault("Cross-Origin-Resource-Policy", "same-origin")
    if is_api:
        response.headers.setdefault("Cache-Control", "no-store")
    return response


@app.exception_handler(Exception)
async def unhandled_error(request: Request, exc: Exception):
    log.exception("unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse({"detail": "Internal error"}, status_code=500)


_failed: dict[str, deque] = defaultdict(deque)
LOCK_WINDOW, LOCK_MAX = 900, 5


def login_locked(email: str) -> bool:
    q, now = _failed[email], time.monotonic()
    while q and now - q[0] > LOCK_WINDOW:
        q.popleft()
    return len(q) >= LOCK_MAX


def admins_count(db: Session) -> int:
    return db.scalar(select(func.count(User.id)).join(User.role).where(Role.name == "admin"))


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


@app.get("/api/health")
def health(db: DB):
    db.execute(text("SELECT 1"))
    return {"ok": True}


@app.post("/api/auth/register", status_code=201)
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


@app.post("/api/auth/login")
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


@app.post("/api/auth/logout")
def logout(response: Response, db: DB, aft_token: str | None = Cookie(default=None, alias=COOKIE)):
    payload = decode_token(aft_token) if aft_token else None
    if payload:
        user = db.get(User, int(payload["sub"]))
        if user and payload.get("ver") == user.token_version:
            user.token_version += 1  # старый токен перестаёт работать везде
            db.commit()
    clear_auth_cookie(response)
    return {"ok": True}


@app.get("/api/auth/me")
def me(u: CurrentUser):
    return user_out(u)


@app.post("/api/profile/password")
@limiter.limit("5/minute")
def change_password(request: Request, body: PasswordChangeIn, response: Response, u: CurrentUser, db: DB):
    if not verify_pw(body.current, u.password_hash):
        audit(db, u, "password.wrong_current")
        db.commit()
        raise HTTPException(400, "Current password is wrong")
    u.password_hash = hash_pw(body.new)
    u.token_version += 1
    audit(db, u, "password.change")
    db.commit()
    set_auth_cookie(response, create_token(u.id, u.token_version))
    return {"ok": True}


@app.patch("/api/profile")
def update_profile(body: ProfileIn, u: CurrentUser, db: DB):
    for k, v in body.model_dump(exclude_none=True).items():
        setattr(u, k, v)
    db.commit()
    return user_out(u)


def exercise_out(e: Exercise) -> dict:
    return {"id": e.id, "name": e.name, "category": e.category,
            "muscle_group": e.muscle_group, "code": e.code}


@app.get("/api/exercises")
def list_exercises(_: CurrentUser, db: DB):
    return [exercise_out(e) for e in db.scalars(select(Exercise).order_by(Exercise.id)).all()]


@app.get("/api/stats")
def my_stats(u: CurrentUser, db: DB):
    count, avg, reps = db.execute(
        select(func.count(WorkoutSession.id), func.avg(PoseAnalysis.form_score),
               func.sum(PoseAnalysis.rep_count))
        .select_from(WorkoutSession)
        .outerjoin(PoseAnalysis, PoseAnalysis.session_id == WorkoutSession.id)
        .where(WorkoutSession.user_id == u.id)
    ).one()
    by_ex = db.execute(
        select(Exercise.id, Exercise.name, func.count(WorkoutSession.id),
               func.avg(PoseAnalysis.form_score), func.sum(PoseAnalysis.rep_count))
        .join(WorkoutSession, WorkoutSession.exercise_id == Exercise.id)
        .outerjoin(PoseAnalysis, PoseAnalysis.session_id == WorkoutSession.id)
        .where(WorkoutSession.user_id == u.id)
        .group_by(Exercise.id)  # имя берётся по первичному ключу
        .order_by(Exercise.id)
    ).all()
    return {
        "sessions": count,
        "avg_score": round(float(avg or 0)),
        "total_reps": int(reps or 0),
        "by_exercise": [{"id": i, "name": n, "sessions": c, "avg_score": round(float(a or 0)),
                         "total_reps": int(r or 0)} for i, n, c, a, r in by_ex],
    }


@app.get("/api/sessions")
def my_sessions(u: CurrentUser, db: DB, limit: int = Query(50, ge=1, le=200)):
    rows = db.execute(
        select(WorkoutSession, PoseAnalysis, Exercise)
        .outerjoin(PoseAnalysis, PoseAnalysis.session_id == WorkoutSession.id)
        .outerjoin(Exercise, Exercise.id == WorkoutSession.exercise_id)
        .where(WorkoutSession.user_id == u.id)
        .order_by(WorkoutSession.id.desc())
        .limit(limit)
    ).all()
    return [{
        "id": s.id, "date": s.started_at.date().isoformat(),
        "exercise": ex.name if ex else None, "exercise_code": ex.code if ex else None,
        "reps": a.rep_count if a else 0, "score": a.form_score if a else 0,
        "hold_s": a.hold_s if a else 0, "feedback": a.feedback if a else "",
    } for s, a, ex in rows]


@app.post("/api/sessions", status_code=201)
@limiter.limit("60/minute")
def create_session(request: Request, body: SessionIn, u: CurrentUser, db: DB):
    if body.exercise_id is not None and not db.get(Exercise, body.exercise_id):
        raise HTTPException(400, "Unknown exercise")
    s = WorkoutSession(user_id=u.id, exercise_id=body.exercise_id)
    db.add(s)
    db.flush()
    db.add(PoseAnalysis(session_id=s.id, rep_count=body.reps, form_score=body.score,
                        feedback=body.feedback, hold_s=body.hold_s))
    db.add(Notification(user_id=u.id, message=f"Session saved: {body.reps} reps, score {body.score}"))
    db.commit()
    return {"ok": True, "id": s.id}


def plan_out(p: WorkoutPlan) -> dict:
    return {"id": p.id, "title": p.title, "athlete_id": p.athlete_id, "trainer_id": p.trainer_id,
            "items": [{"exercise_id": i.exercise_id, "exercise_name": i.exercise.name,
                       "sets_reps": i.sets_reps} for i in p.items]}


@app.get("/api/plans")
def list_plans(u: CurrentUser, db: DB):
    stmt = select(WorkoutPlan).order_by(WorkoutPlan.id.desc())
    if u.role.name == "trainer":
        stmt = stmt.where(WorkoutPlan.trainer_id == u.id)
    elif u.role.name == "athlete":
        stmt = stmt.where(WorkoutPlan.athlete_id == u.id)
    return [plan_out(p) for p in db.scalars(stmt).all()]


@app.post("/api/plans", status_code=201)
def create_plan(body: PlanIn, u: Staff, db: DB):
    athlete = db.get(User, body.athlete_id)
    if not athlete or athlete.role.name != "athlete":
        raise HTTPException(400, "Athlete not found")
    if not db.get(Exercise, body.exercise_id):
        raise HTTPException(400, "Exercise not found")
    if u.role.name == "trainer" and not linked(db, athlete.id, u.id):
        raise HTTPException(403, "Athlete is not your client")
    p = WorkoutPlan(athlete_id=athlete.id, trainer_id=u.id, title=body.title.strip())
    p.items.append(PlanItem(exercise_id=body.exercise_id, sets_reps=body.sets_reps))
    db.add(p)
    db.add(Notification(user_id=athlete.id, message=f"New plan: {p.title}"))
    db.commit()
    db.refresh(p)
    return plan_out(p)


@app.delete("/api/plans/{pid}")
def delete_plan(pid: int, u: Staff, db: DB):
    p = db.get(WorkoutPlan, pid)
    if not p:
        raise HTTPException(404, "Plan not found")
    if u.role.name == "trainer" and p.trainer_id != u.id:
        raise HTTPException(403, "Access denied")
    db.delete(p)
    db.commit()
    return {"ok": True}


def my_clients(db: Session, trainer: User) -> list[User]:
    return db.scalars(select(User).join(CoachRequest, CoachRequest.athlete_id == User.id)
                      .where(CoachRequest.trainer_id == trainer.id, CoachRequest.kind == "join",
                             CoachRequest.status == "accepted").order_by(User.name)).all()


@app.get("/api/athletes")
def list_athletes(u: Staff, db: DB):
    if u.role.name == "admin":
        rows = db.scalars(select(User).join(User.role).where(Role.name == "athlete").order_by(User.name)).all()
    else:
        rows = my_clients(db, u)
    return [{"id": a.id, "name": a.name} for a in rows]


@app.get("/api/notifications")
def my_notifications(u: CurrentUser, db: DB):
    rows = db.scalars(select(Notification).where(Notification.user_id == u.id)
                      .order_by(Notification.id.desc()).limit(50)).all()
    return [{"id": n.id, "message": n.message, "is_read": n.is_read,
             "date": n.created_at.date().isoformat()} for n in rows]


@app.post("/api/notifications/read")
def mark_read(u: CurrentUser, db: DB):
    db.execute(update(Notification)
               .where(Notification.user_id == u.id, Notification.is_read.is_(False))
               .values(is_read=True))
    db.commit()
    return {"ok": True}


@app.get("/api/search")
def search(u: CurrentUser, db: DB, q: str = Query("", max_length=100)):
    term = q.strip().lower()
    if not term:
        return {"exercises": [], "users": [], "plans": [], "trainers": []}

    exercises = [e for e in db.scalars(select(Exercise)).all()
                 if term in json.dumps(e.name, ensure_ascii=False).lower()
                 or term in e.category.lower() or term in e.muscle_group.lower()]

    users, trainers = [], []
    if u.role.name in ("trainer", "admin"):  # спортсмены не видят список пользователей
        users = db.scalars(select(User).where(User.name.icontains(term, autoescape=True)).limit(20)).all()
    if u.role.name == "athlete":
        found = db.scalars(select(User).join(User.role)
                           .where(Role.name == "trainer", User.name.icontains(term, autoescape=True))
                           .limit(20)).all()
        rel = {r.trainer_id: r.status for r in db.scalars(select(CoachRequest).where(
            CoachRequest.athlete_id == u.id, CoachRequest.kind == "join")).all()}
        trainers = [{"id": t.id, "name": t.name, "status": rel.get(t.id)} for t in found]

    plan_stmt = select(WorkoutPlan).where(WorkoutPlan.title.icontains(term, autoescape=True)).limit(20)
    if u.role.name == "trainer":
        plan_stmt = plan_stmt.where(WorkoutPlan.trainer_id == u.id)
    elif u.role.name == "athlete":
        plan_stmt = plan_stmt.where(WorkoutPlan.athlete_id == u.id)
    plans = db.scalars(plan_stmt).all()

    return {
        "exercises": [exercise_out(e) for e in exercises],
        "users": [{"id": x.id, "name": x.name, "role": x.role.name} for x in users],  # без email
        "plans": [{"id": p.id, "title": p.title} for p in plans],
        "trainers": trainers,
    }


def linked(db: Session, athlete_id: int, trainer_id: int) -> bool:
    return db.scalar(select(CoachRequest.id).where(
        CoachRequest.athlete_id == athlete_id, CoachRequest.trainer_id == trainer_id,
        CoachRequest.kind == "join", CoachRequest.status == "accepted")) is not None


def audit(db: Session, actor: User | None, action: str, target: str = "") -> None:
    db.add(AuditLog(actor_id=actor.id if actor else None, action=action, target=target[:120]))


def add_notice(db: Session, user_id: int, text: str) -> None:
    db.add(Notification(user_id=user_id, message=text[:500]))


def requests_out(db: Session, rows: list[CoachRequest]) -> list[dict]:
    """Пакетно грузит спортсменов, тренеров и упражнения: 3 запроса вместо 3 на каждую строку."""
    if not rows:
        return []
    uids = list({r.athlete_id for r in rows} | {r.trainer_id for r in rows})
    users = {u.id: u for u in db.scalars(select(User).where(User.id.in_(uids))).all()}
    eids = list({r.exercise_id for r in rows if r.exercise_id})
    exs = {e.id: e for e in db.scalars(select(Exercise).where(Exercise.id.in_(eids))).all()} if eids else {}
    out = []
    for r in rows:
        a_, t_, ex = users[r.athlete_id], users[r.trainer_id], exs.get(r.exercise_id)
        out.append({"id": r.id, "kind": r.kind, "status": r.status, "message": r.message,
                    "date": r.created_at.date().isoformat(),
                    "athlete": {"id": a_.id, "name": a_.name},
                    "trainer": {"id": t_.id, "name": t_.name},
                    "exercise": ex.name if ex else None})
    return out


def request_out(db: Session, r: CoachRequest) -> dict:
    return requests_out(db, [r])[0]


@app.get("/api/trainers")
def list_trainers(u: CurrentUser, db: DB):
    if u.role.name != "athlete":
        raise HTTPException(403, "Access denied")
    trainers = db.scalars(select(User).join(User.role).where(Role.name == "trainer").order_by(User.name)).all()
    rel = {r.trainer_id: r.status for r in db.scalars(select(CoachRequest).where(
        CoachRequest.athlete_id == u.id, CoachRequest.kind == "join")).all()}
    return [{"id": t.id, "name": t.name, "status": rel.get(t.id)} for t in trainers]


@app.get("/api/coach")
def my_coach(u: CurrentUser, db: DB):
    if u.role.name == "athlete":
        rows = db.scalars(select(User).join(CoachRequest, CoachRequest.trainer_id == User.id)
                          .where(CoachRequest.athlete_id == u.id, CoachRequest.kind == "join",
                                 CoachRequest.status == "accepted").order_by(User.name)).all()
    elif u.role.name == "trainer":
        rows = my_clients(db, u)
    else:
        rows = []
    return [{"id": x.id, "name": x.name} for x in rows]


@app.get("/api/requests")
def list_requests(u: CurrentUser, db: DB):
    if u.role.name == "athlete":
        stmt = select(CoachRequest).where(CoachRequest.athlete_id == u.id)
    elif u.role.name == "trainer":
        stmt = select(CoachRequest).where(CoachRequest.trainer_id == u.id)
    else:
        return []
    rows = db.scalars(stmt.order_by(CoachRequest.id.desc()).limit(100)).all()
    return requests_out(db, rows)


@app.post("/api/requests", status_code=201)
@limiter.limit("20/minute")
def create_request(request: Request, body: RequestIn, u: CurrentUser, db: DB):
    if u.role.name != "athlete":
        raise HTTPException(403, "Access denied")
    trainer = db.get(User, body.trainer_id)
    if not trainer or trainer.role.name != "trainer":
        raise HTTPException(400, "Trainer not found")
    text = body.message.strip()
    if body.kind == "join":
        row = db.scalar(select(CoachRequest).where(CoachRequest.athlete_id == u.id,
                        CoachRequest.trainer_id == trainer.id, CoachRequest.kind == "join"))
        if row and row.status == "accepted":
            raise HTTPException(400, "Already your coach")
        if row and row.status == "pending":
            raise HTTPException(400, "Request already pending")
        if not row:
            row = CoachRequest(athlete_id=u.id, trainer_id=trainer.id, kind="join")
            db.add(row)
        row.status, row.message = "pending", text
        add_notice(db, trainer.id, f"{u.name}: new coach request")
    else:
        if body.exercise_id is None or not db.get(Exercise, body.exercise_id):
            raise HTTPException(400, "Exercise not found")
        if not linked(db, u.id, trainer.id):
            raise HTTPException(400, "Send a coach request first")
        row = CoachRequest(athlete_id=u.id, trainer_id=trainer.id, kind="plan",
                           exercise_id=body.exercise_id, message=text, status="pending")
        db.add(row)
        add_notice(db, trainer.id, f"{u.name}: plan request")
    db.commit()
    db.refresh(row)
    return request_out(db, row)


@app.post("/api/requests/{rid}/respond")
def respond_request(rid: int, body: RespondIn, u: CurrentUser, db: DB):
    if u.role.name != "trainer":
        raise HTTPException(403, "Access denied")
    r = db.get(CoachRequest, rid)
    if not r or r.trainer_id != u.id:
        raise HTTPException(404, "Request not found")
    if r.status != "pending":
        raise HTTPException(400, "Already processed")
    r.status = "accepted" if body.accept else "declined"
    what = "coach request" if r.kind == "join" else "plan request"
    add_notice(db, r.athlete_id, f"{u.name}: your {what} was {r.status}")
    db.commit()
    return request_out(db, r)


def can_chat(db: Session, a: User, other_id: int) -> bool:
    other = db.get(User, other_id)
    if not other:
        return False
    if a.role.name == "athlete" and other.role.name == "trainer":
        return linked(db, a.id, other.id)
    if a.role.name == "trainer" and other.role.name == "athlete":
        return linked(db, other.id, a.id)
    return False


@app.get("/api/messages")
def list_messages(u: CurrentUser, db: DB, with_id: int = Query(..., alias="with")):
    if not can_chat(db, u, with_id):
        raise HTTPException(403, "Chat not available")
    rows = db.scalars(select(Message).where(or_(
        (Message.sender_id == u.id) & (Message.recipient_id == with_id),
        (Message.sender_id == with_id) & (Message.recipient_id == u.id),
    )).order_by(Message.id.desc()).limit(100)).all()
    return [{"id": m.id, "body": m.body, "mine": m.sender_id == u.id,
             "time": m.created_at.strftime("%H:%M"), "date": m.created_at.date().isoformat()}
            for m in reversed(rows)]


@app.post("/api/messages", status_code=201)
@limiter.limit("60/minute")
def send_message(request: Request, body: MessageIn, u: CurrentUser, db: DB):
    if not can_chat(db, u, body.to_id):
        raise HTTPException(403, "Chat not available")
    text = body.body.strip()
    if not text:
        raise HTTPException(400, "Empty message")
    m = Message(sender_id=u.id, recipient_id=body.to_id, body=text)
    db.add(m)
    db.commit()
    db.refresh(m)
    return {"id": m.id}


@app.post("/api/messages/read")
def mark_messages_read(body: ReadIn, u: CurrentUser, db: DB):
    db.execute(update(Message).where(Message.recipient_id == u.id, Message.sender_id == body.with_id,
                                     Message.is_read.is_(False)).values(is_read=True))
    db.commit()
    return {"ok": True}


@app.get("/api/messages/unread")
def unread_count(u: CurrentUser, db: DB):
    n = db.scalar(select(func.count(Message.id)).where(Message.recipient_id == u.id,
                                                       Message.is_read.is_(False)))
    return {"count": n or 0}


@app.get("/api/admin/overview")
def admin_overview(_: Admin, db: DB):
    by_role = {name: n for name, n in db.execute(
        select(Role.name, func.count(User.id)).join(User, User.role_id == Role.id).group_by(Role.name)).all()}
    recent = db.scalars(select(User).order_by(User.id.desc()).limit(6)).all()
    return {
        "users": sum(by_role.values()),
        "by_role": {r: by_role.get(r, 0) for r in ("athlete", "trainer", "admin")},
        "sessions": db.scalar(select(func.count(WorkoutSession.id))),
        "cv_sessions": db.scalar(select(func.count(WorkoutSession.id))
                                 .join(Exercise, Exercise.id == WorkoutSession.exercise_id)
                                 .where(Exercise.code.isnot(None))),
        "plans": db.scalar(select(func.count(WorkoutPlan.id))),
        "exercises": db.scalar(select(func.count(Exercise.id))),
        "recent": [{"id": u.id, "name": u.name, "email": u.email, "role": u.role.name,
                    "date": u.created_at.date().isoformat()} for u in recent],
    }


@app.get("/api/admin/users")
def admin_users(_: Admin, db: DB):
    return [{"id": x.id, "name": x.name, "email": x.email, "role": x.role.name}
            for x in db.scalars(select(User).order_by(User.id)).all()]


@app.post("/api/admin/users", status_code=201)
def admin_create_user(body: UserAdminIn, actor: Admin, db: DB):
    if not body.password:
        raise HTTPException(400, "Password required")
    email = norm(body.email)
    if db.scalar(select(User.id).where(User.email == email)):
        raise HTTPException(400, "Email already used")
    role = db.scalar(select(Role).where(Role.name == body.role))
    u = User(role_id=role.id, email=email, name=body.name.strip(), password_hash=hash_pw(body.password))
    db.add(u)
    db.flush()
    audit(db, actor, "user.create", f"{u.id} {email}")
    db.commit()
    return {"ok": True, "id": u.id}


@app.put("/api/admin/users/{uid}")
def admin_update_user(uid: int, body: UserAdminIn, actor: Admin, db: DB):
    x = db.get(User, uid)
    if not x:
        raise HTTPException(404, "User not found")
    email = norm(body.email)
    if db.scalar(select(User.id).where(User.email == email, User.id != uid)):
        raise HTTPException(400, "Email already used")
    if uid == actor.id and body.role != "admin":
        raise HTTPException(400, "Cannot demote yourself")
    if x.role.name == "admin" and body.role != "admin" and admins_count(db) <= 1:
        raise HTTPException(400, "At least one admin must remain")
    auth_changed = bool(body.password) or x.role.name != body.role
    x.name = body.name.strip()
    x.email = email
    x.role_id = db.scalar(select(Role.id).where(Role.name == body.role))
    if body.password:
        x.password_hash = hash_pw(body.password)
    if auth_changed:
        x.token_version += 1  # выкидываем активные сессии пользователя
    audit(db, actor, "user.update", str(uid))
    db.commit()
    return {"ok": True}


@app.delete("/api/admin/users/{uid}")
def admin_delete_user(uid: int, actor: Admin, db: DB):
    if uid == actor.id:
        raise HTTPException(400, "Cannot delete yourself")
    x = db.get(User, uid)
    if x and x.role.name == "admin" and admins_count(db) <= 1:
        raise HTTPException(400, "At least one admin must remain")
    if x:
        audit(db, actor, "user.delete", f"{uid} {x.email}")
        db.delete(x)
        db.commit()
    return {"ok": True}


def exercise_name(p: ExerciseIn) -> dict:
    return {"en": p.name_en.strip(), "ru": (p.name_ru or p.name_en).strip(),
            "kk": (p.name_kk or p.name_en).strip()}


def check_code(db: Session, code: str | None, exclude_id: int | None = None) -> None:
    if code is None:
        return
    stmt = select(Exercise.id).where(Exercise.code == code)
    if exclude_id is not None:
        stmt = stmt.where(Exercise.id != exclude_id)
    if db.scalar(stmt):
        raise HTTPException(400, "CV code already used by another exercise")


@app.post("/api/admin/exercises", status_code=201)
def admin_create_exercise(body: ExerciseIn, actor: Admin, db: DB):
    check_code(db, body.code)
    e = Exercise(name=exercise_name(body), category=body.category.strip(),
                 muscle_group=body.muscle_group.strip(), code=body.code)
    db.add(e)
    db.flush()
    audit(db, actor, "exercise.create", str(e.id))
    db.commit()
    return {"ok": True, "id": e.id}


@app.put("/api/admin/exercises/{eid}")
def admin_update_exercise(eid: int, body: ExerciseIn, actor: Admin, db: DB):
    e = db.get(Exercise, eid)
    if not e:
        raise HTTPException(404, "Exercise not found")
    check_code(db, body.code, exclude_id=eid)
    e.name = exercise_name(body)
    e.category = body.category.strip()
    e.muscle_group = body.muscle_group.strip()
    e.code = body.code
    audit(db, actor, "exercise.update", str(eid))
    db.commit()
    return {"ok": True}


@app.delete("/api/admin/exercises/{eid}")
def admin_delete_exercise(eid: int, actor: Admin, db: DB):
    e = db.get(Exercise, eid)
    if e:
        audit(db, actor, "exercise.delete", str(eid))
        db.delete(e)
        db.commit()
    return {"ok": True}


@app.post("/api/admin/notify", status_code=201)
def notify_users(body: NotifyIn, actor: Admin, db: DB):
    if body.user_id is not None:
        if not db.get(User, body.user_id):
            raise HTTPException(404, "User not found")
        targets = [body.user_id]
    else:
        targets = db.scalars(select(User.id)).all()
    db.add_all(Notification(user_id=uid, message=body.message.strip()) for uid in targets)
    audit(db, actor, "notify", f"{len(targets)} users")
    db.commit()
    return {"ok": True, "sent": len(targets)}


@app.get("/api/admin/audit")
def audit_log(_: Admin, db: DB):
    rows = db.scalars(select(AuditLog).order_by(AuditLog.id.desc()).limit(100)).all()
    names = {u.id: u.name for u in db.scalars(select(User).where(User.id.in_(
        list({r.actor_id for r in rows if r.actor_id})))).all()} if rows else {}
    return [{"id": r.id, "actor": names.get(r.actor_id, "—"), "action": r.action, "target": r.target,
             "date": r.created_at.strftime("%Y-%m-%d %H:%M")} for r in rows]
