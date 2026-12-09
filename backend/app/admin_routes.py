from fastapi import APIRouter, HTTPException
from sqlalchemy import func, select

from .deps import Admin, DB, norm
from .models import AuditLog, Exercise, Notification, Role, User, WorkoutPlan, WorkoutSession
from .schemas import ExerciseIn, NotifyIn, UserAdminIn
from .security import hash_pw
from .services import admins_count, audit, check_code, exercise_name

router = APIRouter()


@router.get("/api/admin/overview")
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


@router.get("/api/admin/users")
def admin_users(_: Admin, db: DB):
    return [{"id": x.id, "name": x.name, "email": x.email, "role": x.role.name}
            for x in db.scalars(select(User).order_by(User.id)).all()]


@router.post("/api/admin/users", status_code=201)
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


@router.put("/api/admin/users/{uid}")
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


@router.delete("/api/admin/users/{uid}")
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


@router.post("/api/admin/exercises", status_code=201)
def admin_create_exercise(body: ExerciseIn, actor: Admin, db: DB):
    check_code(db, body.code)
    e = Exercise(name=exercise_name(body), category=body.category.strip(),
                 muscle_group=body.muscle_group.strip(), code=body.code)
    db.add(e)
    db.flush()
    audit(db, actor, "exercise.create", str(e.id))
    db.commit()
    return {"ok": True, "id": e.id}


@router.put("/api/admin/exercises/{eid}")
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


@router.delete("/api/admin/exercises/{eid}")
def admin_delete_exercise(eid: int, actor: Admin, db: DB):
    e = db.get(Exercise, eid)
    if e:
        audit(db, actor, "exercise.delete", str(eid))
        db.delete(e)
        db.commit()
    return {"ok": True}


@router.post("/api/admin/notify", status_code=201)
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


@router.get("/api/admin/audit")
def audit_log(_: Admin, db: DB):
    rows = db.scalars(select(AuditLog).order_by(AuditLog.id.desc()).limit(100)).all()
    names = {u.id: u.name for u in db.scalars(select(User).where(User.id.in_(
        list({r.actor_id for r in rows if r.actor_id})))).all()} if rows else {}
    return [{"id": r.id, "actor": names.get(r.actor_id, "—"), "action": r.action, "target": r.target,
             "date": r.created_at.strftime("%Y-%m-%d %H:%M")} for r in rows]

