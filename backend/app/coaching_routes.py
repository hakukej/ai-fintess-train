import json

from fastapi import APIRouter, HTTPException, Query, Request
from sqlalchemy import func, or_, select, update

from .deps import CurrentUser, DB
from .limits import limiter
from .models import CoachRequest, Exercise, Message, Notification, Role, User, WorkoutPlan
from .schemas import MessageIn, ReadIn, RequestIn, RespondIn
from .services import add_notice, can_chat, exercise_out, linked, my_clients, request_out, requests_out

router = APIRouter()


@router.get("/api/notifications")
def my_notifications(u: CurrentUser, db: DB):
    rows = db.scalars(select(Notification).where(Notification.user_id == u.id)
                      .order_by(Notification.id.desc()).limit(50)).all()
    return [{"id": n.id, "message": n.message, "is_read": n.is_read,
             "date": n.created_at.date().isoformat()} for n in rows]


@router.post("/api/notifications/read")
def mark_read(u: CurrentUser, db: DB):
    db.execute(update(Notification)
               .where(Notification.user_id == u.id, Notification.is_read.is_(False))
               .values(is_read=True))
    db.commit()
    return {"ok": True}


@router.get("/api/search")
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


@router.get("/api/trainers")
def list_trainers(u: CurrentUser, db: DB):
    if u.role.name != "athlete":
        raise HTTPException(403, "Access denied")
    trainers = db.scalars(select(User).join(User.role).where(Role.name == "trainer").order_by(User.name)).all()
    rel = {r.trainer_id: r.status for r in db.scalars(select(CoachRequest).where(
        CoachRequest.athlete_id == u.id, CoachRequest.kind == "join")).all()}
    return [{"id": t.id, "name": t.name, "status": rel.get(t.id)} for t in trainers]


@router.get("/api/coach")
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


@router.get("/api/requests")
def list_requests(u: CurrentUser, db: DB):
    if u.role.name == "athlete":
        stmt = select(CoachRequest).where(CoachRequest.athlete_id == u.id)
    elif u.role.name == "trainer":
        stmt = select(CoachRequest).where(CoachRequest.trainer_id == u.id)
    else:
        return []
    rows = db.scalars(stmt.order_by(CoachRequest.id.desc()).limit(100)).all()
    return requests_out(db, rows)


@router.post("/api/requests", status_code=201)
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


@router.post("/api/requests/{rid}/respond")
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


@router.get("/api/messages")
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


@router.post("/api/messages", status_code=201)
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


@router.post("/api/messages/read")
def mark_messages_read(body: ReadIn, u: CurrentUser, db: DB):
    db.execute(update(Message).where(Message.recipient_id == u.id, Message.sender_id == body.with_id,
                                     Message.is_read.is_(False)).values(is_read=True))
    db.commit()
    return {"ok": True}


@router.get("/api/messages/unread")
def unread_count(u: CurrentUser, db: DB):
    n = db.scalar(select(func.count(Message.id)).where(Message.recipient_id == u.id,
                                                       Message.is_read.is_(False)))
    return {"count": n or 0}


@router.post("/api/coaching/end")
def end_coaching(body: ReadIn, u: CurrentUser, db: DB):
    if u.role.name == "athlete":
        athlete_id, trainer_id, other_id = u.id, body.with_id, body.with_id
    elif u.role.name == "trainer":
        athlete_id, trainer_id, other_id = body.with_id, u.id, body.with_id
    else:
        raise HTTPException(403, "Access denied")
    row = db.scalar(select(CoachRequest).where(
        CoachRequest.athlete_id == athlete_id, CoachRequest.trainer_id == trainer_id,
        CoachRequest.kind == "join", CoachRequest.status == "accepted"))
    if not row:
        raise HTTPException(404, "No active coaching")
    row.status = "ended"
    add_notice(db, other_id, f"{u.name}: coaching ended")
    db.commit()
    return {"ok": True}


@router.delete("/api/requests/{rid}")
def cancel_request(rid: int, u: CurrentUser, db: DB):
    r = db.get(CoachRequest, rid)
    if not r or r.athlete_id != u.id or r.status != "pending":
        raise HTTPException(404, "Request not found")
    db.delete(r)
    db.commit()
    return {"ok": True}

