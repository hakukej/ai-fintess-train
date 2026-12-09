import time
from collections import defaultdict, deque

from fastapi import HTTPException
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from .models import AuditLog, CoachRequest, Exercise, Notification, Role, User, WorkoutPlan
from .schemas import ExerciseIn


_failed: dict[str, deque] = defaultdict(deque)


LOCK_WINDOW, LOCK_MAX = 900, 5


def login_locked(email: str) -> bool:
    q, now = _failed[email], time.monotonic()
    while q and now - q[0] > LOCK_WINDOW:
        q.popleft()
    if not q:
        _failed.pop(email, None)
        return False
    return len(q) >= LOCK_MAX


def admins_count(db: Session) -> int:
    return db.scalar(select(func.count(User.id)).join(User.role).where(Role.name == "admin"))


def exercise_out(e: Exercise) -> dict:
    return {"id": e.id, "name": e.name, "category": e.category,
            "muscle_group": e.muscle_group, "code": e.code}


def plan_out(p: WorkoutPlan) -> dict:
    return {"id": p.id, "title": p.title, "athlete_id": p.athlete_id, "trainer_id": p.trainer_id,
            "items": [{"exercise_id": i.exercise_id, "exercise_name": i.exercise.name,
                       "sets_reps": i.sets_reps} for i in p.items]}


def my_clients(db: Session, trainer: User) -> list[User]:
    return db.scalars(select(User).join(CoachRequest, CoachRequest.athlete_id == User.id)
                      .where(CoachRequest.trainer_id == trainer.id, CoachRequest.kind == "join",
                             CoachRequest.status == "accepted").order_by(User.name)).all()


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


def can_chat(db: Session, a: User, other_id: int) -> bool:
    other = db.get(User, other_id)
    if not other:
        return False
    if a.role.name == "athlete" and other.role.name == "trainer":
        return linked(db, a.id, other.id)
    if a.role.name == "trainer" and other.role.name == "athlete":
        return linked(db, other.id, a.id)
    return False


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

