# Диаграммы для презентации (слайды 6–7)

## Use-case диаграмма

Актёры: Спортсмен, Тренер, Администратор. Варианты использования отмечены как прецеденты.

```mermaid
flowchart LR
  athlete([Спортсмен])
  trainer([Тренер])
  admin([Администратор])

  subgraph System [AI Fitness Trainer]
    uc1((Регистрация и вход))
    uc2((Просмотр прогресса))
    uc3((Анализ техники по видео))
    uc4((Просмотр планов))
    uc5((Поиск))
    uc6((Создание плана))
    uc7((Удаление плана))
    uc8((Управление пользователями))
    uc9((Управление упражнениями))
    uc10((Рассылка уведомлений))
  end

  athlete --- uc1
  athlete --- uc2
  athlete --- uc3
  athlete --- uc4
  athlete --- uc5
  trainer --- uc1
  trainer --- uc4
  trainer --- uc5
  trainer --- uc6
  trainer --- uc7
  admin --- uc1
  admin --- uc5
  admin --- uc8
  admin --- uc9
  admin --- uc10
```

## ER-диаграмма

Восемь сущностей, у каждой первичный ключ (PK), связи через внешние ключи (FK).

```mermaid
erDiagram
  ROLES ||--o{ USERS : "role_id (FK)"
  USERS ||--o{ WORKOUT_PLANS : "athlete_id (FK)"
  USERS ||--o{ WORKOUT_PLANS : "trainer_id (FK)"
  USERS ||--o{ WORKOUT_SESSIONS : "user_id (FK)"
  USERS ||--o{ NOTIFICATIONS : "user_id (FK)"
  WORKOUT_PLANS ||--o{ PLAN_ITEMS : "plan_id (FK)"
  EXERCISES ||--o{ PLAN_ITEMS : "exercise_id (FK)"
  EXERCISES ||--o{ WORKOUT_SESSIONS : "exercise_id (FK)"
  WORKOUT_SESSIONS ||--|| POSE_ANALYSES : "session_id (FK)"

  ROLES {
    int id PK
    string name
  }
  USERS {
    int id PK
    int role_id FK
    string email
    string password_hash
    string name
    string language
    string goal
    int weight
  }
  EXERCISES {
    int id PK
    json name
    string category
    string muscle_group
    string code
  }
  WORKOUT_PLANS {
    int id PK
    int athlete_id FK
    int trainer_id FK
    string title
  }
  PLAN_ITEMS {
    int id PK
    int plan_id FK
    int exercise_id FK
    string sets_reps
  }
  WORKOUT_SESSIONS {
    int id PK
    int user_id FK
    int exercise_id FK
    datetime started_at
  }
  POSE_ANALYSES {
    int id PK
    int session_id FK
    int rep_count
    int form_score
    string feedback
    int hold_s
  }
  NOTIFICATIONS {
    int id PK
    int user_id FK
    text message
    bool is_read
  }
```
