from fastapi import APIRouter, HTTPException, Query, Request, Response
from sqlalchemy import func, select

from .deps import CurrentUser, DB, Staff, user_out
from .limits import limiter
from .models import Exercise, Notification, PlanItem, PoseAnalysis, Role, User, WorkoutPlan, WorkoutSession
from .schemas import PasswordChangeIn, PlanIn, ProfileIn, SessionIn
from .security import create_token, hash_pw, set_auth_cookie, verify_pw
from .services import audit, exercise_out, linked, my_clients, plan_out

router = APIRouter()


@router.post("/api/profile/password")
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


@router.patch("/api/profile")
def update_profile(body: ProfileIn, u: CurrentUser, db: DB):
    for k, v in body.model_dump(exclude_none=True).items():
        setattr(u, k, v)
    db.commit()
    return user_out(u)


@router.get("/api/exercises")
def list_exercises(_: CurrentUser, db: DB):
    return [exercise_out(e) for e in db.scalars(select(Exercise).order_by(Exercise.id)).all()]


@router.get("/api/stats")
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


@router.get("/api/sessions")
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


@router.post("/api/sessions", status_code=201)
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


@router.get("/api/plans")
def list_plans(u: CurrentUser, db: DB):
    stmt = select(WorkoutPlan).order_by(WorkoutPlan.id.desc())
    if u.role.name == "trainer":
        stmt = stmt.where(WorkoutPlan.trainer_id == u.id)
    elif u.role.name == "athlete":
        stmt = stmt.where(WorkoutPlan.athlete_id == u.id)
    return [plan_out(p) for p in db.scalars(stmt).all()]


@router.post("/api/plans", status_code=201)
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


@router.delete("/api/plans/{pid}")
def delete_plan(pid: int, u: Staff, db: DB):
    p = db.get(WorkoutPlan, pid)
    if not p:
        raise HTTPException(404, "Plan not found")
    if u.role.name == "trainer" and p.trainer_id != u.id:
        raise HTTPException(403, "Access denied")
    db.delete(p)
    db.commit()
    return {"ok": True}


@router.get("/api/athletes")
def list_athletes(u: Staff, db: DB):
    if u.role.name == "admin":
        rows = db.scalars(select(User).join(User.role).where(Role.name == "athlete").order_by(User.name)).all()
    else:
        rows = my_clients(db, u)
    return [{"id": a.id, "name": a.name} for a in rows]

