import os

from sqlalchemy import select, func
from sqlalchemy.orm import Session

from .models import Role, User, Exercise, WorkoutSession, PoseAnalysis, Notification
from .security import hash_pw

# (name, category, muscle_group, cv_code)
EXERCISES = [
    ({"en": "Squat", "ru": "Приседания", "kk": "Отырып-тұру"}, "Legs", "Quadriceps", "squat"),
    ({"en": "Push-up", "ru": "Отжимания", "kk": "Жерден итерілу"}, "Chest", "Pectorals", "pushup"),
    ({"en": "Plank", "ru": "Планка", "kk": "Планка"}, "Core", "Abs", "plank"),
    ({"en": "Lunge", "ru": "Выпады", "kk": "Түсу"}, "Legs", "Glutes", "lunge"),
    ({"en": "Deadlift", "ru": "Становая тяга", "kk": "Тарту"}, "Back", "Back", None),
]

CODE_BY_EN = {name["en"]: code for name, _, _, code in EXERCISES if code}

DEMO = [
    ("admin", "admin@demo.kz", "admin123", "Admin", ""),
    ("trainer", "trainer@demo.kz", "trainer123", "Aigerim Trainer", ""),
    ("athlete", "athlete@demo.kz", "athlete123", "Daniyar Athlete", "Lose 5 kg"),
]


def backfill_codes(db: Session) -> None:
    """Для баз, созданных до появления CV: проставить код упражнениям без него."""
    for ex in db.scalars(select(Exercise).where(Exercise.code.is_(None))).all():
        ex.code = CODE_BY_EN.get(ex.name.get("en"))
    db.commit()


def run_seed(db: Session) -> None:
    """Идемпотентно: роли и упражнения создаются один раз."""
    if db.scalar(select(func.count(Role.id))):
        backfill_codes(db)
        return

    roles = {name: Role(name=name) for name in ("athlete", "trainer", "admin")}
    db.add_all(roles.values())
    for name, cat, muscle, code in EXERCISES:
        db.add(Exercise(name=name, category=cat, muscle_group=muscle, code=code))
    db.flush()

    if os.getenv("SEED_DEMO", "true").lower() == "true":
        users = {}
        for role, email, pw, name, goal in DEMO:
            u = User(role_id=roles[role].id, email=email, password_hash=hash_pw(pw),
                     name=name, goal=goal, weight=78 if role == "athlete" else 0)
            db.add(u)
            users[role] = u
        db.flush()

        squat = db.scalar(select(Exercise).where(Exercise.code == "squat"))
        for score in (62, 68, 71, 75, 80):
            s = WorkoutSession(user_id=users["athlete"].id, exercise_id=squat.id)
            db.add(s)
            db.flush()
            db.add(PoseAnalysis(session_id=s.id, rep_count=5, form_score=score, feedback="lean"))
        db.add(Notification(user_id=users["athlete"].id, message="Welcome to AI Fitness Trainer!"))

    db.commit()
