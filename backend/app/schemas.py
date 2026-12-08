from typing import Literal

from pydantic import BaseModel, EmailStr, Field, field_validator

CV_CODES = Literal["squat", "pushup", "plank", "lunge"]


def _check_password(v: str) -> str:
    if len(v.encode("utf-8")) > 72:  # ограничение bcrypt
        raise ValueError("Password is too long (max 72 bytes)")
    if not (any(c.isalpha() for c in v) and any(c.isdigit() for c in v)):
        raise ValueError("Password must contain letters and digits")
    return v


class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)

    @field_validator("password")
    @classmethod
    def _pw(cls, v: str) -> str:
        return _check_password(v)


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(max_length=72)


class ProfileIn(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    goal: str | None = Field(default=None, max_length=255)
    weight: int | None = Field(default=None, ge=0, le=400)
    language: Literal["en", "ru", "kk"] | None = None


class PlanIn(BaseModel):
    athlete_id: int
    title: str = Field(min_length=2, max_length=255)
    exercise_id: int
    sets_reps: str = Field(default="3x12", pattern=r"^\d{1,2}x\d{1,3}$")


class SessionIn(BaseModel):
    exercise_id: int | None = None
    reps: int = Field(ge=0, le=1000)
    score: int = Field(ge=0, le=100)
    feedback: str = Field(default="", max_length=255)
    hold_s: int = Field(default=0, ge=0, le=7200)


class NotifyIn(BaseModel):
    user_id: int | None = None  # None = всем
    message: str = Field(min_length=1, max_length=500)


class UserAdminIn(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str | None = Field(default=None, min_length=8, max_length=72)
    role: Literal["athlete", "trainer", "admin"] = "athlete"

    @field_validator("password")
    @classmethod
    def _pw(cls, v: str | None) -> str | None:
        return _check_password(v) if v else v


class ExerciseIn(BaseModel):
    name_en: str = Field(min_length=2, max_length=100)
    name_ru: str = Field(default="", max_length=100)
    name_kk: str = Field(default="", max_length=100)
    category: str = Field(min_length=2, max_length=50)
    muscle_group: str = Field(min_length=2, max_length=50)
    code: CV_CODES | None = None


class RequestIn(BaseModel):
    trainer_id: int
    kind: Literal["join", "plan"] = "join"
    exercise_id: int | None = None
    message: str = Field(default="", max_length=500)


class RespondIn(BaseModel):
    accept: bool


class MessageIn(BaseModel):
    to_id: int
    body: str = Field(min_length=1, max_length=1000)


class ReadIn(BaseModel):
    with_id: int


class PasswordChangeIn(BaseModel):
    current: str = Field(max_length=72)
    new: str = Field(min_length=8, max_length=72)

    @field_validator("new")
    @classmethod
    def _pw(cls, v: str) -> str:
        return _check_password(v)
