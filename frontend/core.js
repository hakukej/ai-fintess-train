export const LANGS = ["en", "ru", "kk"];

export const T = {
  en: {
    insecureHint: "You opened the site over plain HTTP. The camera will not work. Open the HTTPS address instead (see README, “From a phone”).",
    endCoaching: "End coaching", cancelReq: "Cancel", confirmEnd: "End coaching with this person? Chat history stays, but you will need a new request to talk again.", coachingEnded: "Coaching ended", requestCancelled: "Request cancelled",
    log: "Log", action: "Action", target: "Target", curPw: "Current password", newPw: "New password", changePw: "Change password", pwChanged: "Password changed. Other sessions were signed out.",
    greetMorning: "Good morning", greetDay: "Good afternoon", greetEvening: "Good evening", streak: "day streak", thisWeek: "this week", tabHow: "How", tabMuscles: "Muscles", tabDemo: "Demo",
    login: "Log in", reg: "Register", out: "Log out", email: "Email", pw: "Password", name: "Name",
    role: "Role", goal: "Goal", weight: "Weight, kg", dash: "Home", analyze: "Train", coach: "Coach",
    search: "Search", profile: "Profile", admin: "Admin", notif: "Alerts", plans: "Plans", athletes: "Athletes",
    messages: "Messages", save: "Save", cancel: "Cancel", add: "Add", edit: "Edit", del: "Delete", send: "Send",
    msg: "Message", to: "Recipient", all: "Everyone", sent: "Sent", markRead: "Mark all read",
    nores: "Nothing found", title: "Title", sets: "Sets x reps", exercise: "Exercise", category: "Category",
    muscle: "Muscle group", create: "Create", searchPh: "Exercises, trainers, plans…", athlete: "Athlete",
    trainer: "Trainer", admin_: "Admin", users: "Users", exs: "Exercises", sendNotif: "Notifications",
    saved: "Session saved", bad: "Wrong email or password", demo: "Quick demo login", deny: "Access denied",
    welcome: "Welcome back", sess: "Sessions", avg: "Avg score", totalReps: "Total reps", score: "Form score",
    reps: "Reps", seconds: "Seconds", angle: "Angle", start: "Start", stop: "Stop & save",
    pressStart: "Press start when you are in position", ready: "Camera preview appears here",
    source: "Source", cam: "Camera", sim: "Simulation", modelLoading: "Loading pose model…",
    camFail: "Camera is unavailable. Check permissions and try again.",
    needHttps: "Camera needs HTTPS or localhost.",
    camNote: "Video stays on your device. Only reps, score and the main form error are saved.",
    byExercise: "By exercise", history: "History", date: "Date", noCv: "No exercises with camera analysis yet",
    invalid: "Invalid input", sessionEnded: "Session ended, please log in again",
    heroTitle: "Train smarter, with a camera as your coach", heroText: "Form feedback, rep counting and progress for every exercise.",
    p1: "Form check with pose estimation", p2: "Plans and chat with your trainer", p3: "Progress for each exercise",
    regNote: "New accounts are athlete accounts. Trainers are assigned by the admin.",
    pwKeep: "(leave blank to keep)", pwMin: "8+ characters, letters and digits", titleReq: "Enter a title",
    confirmDel: "Delete this item?", nameEn: "Name (EN)", nameRu: "Name (RU)", nameKk: "Name (KZ)",
    cvCode: "CV exercise", none: "— none —", editEx: "Edit exercise", addEx: "Add exercise",
    purpose: "Purpose", steps: "How to do it", mistakes: "Common mistakes", muscles: "Muscles worked",
    primary: "Main", secondary: "Secondary", demoLabel: "Reference form", demoPlay: "Play reference",
    demoPause: "Pause", todayPlan: "Today's plan", noPlan: "No plan yet. Your trainer will assign one.",
    deskSub: "Your clients, requests and plans", recentPlans: "Recent plans", openBoard: "Open plan board",
    cvSessions: "CV sessions", byRole: "Users by role", system: "System", recentUsers: "Recent users",
    pick: "Athlete", myCoach: "My coach", noCoach: "You have no coach yet. Send a request to a trainer below.",
    trainers: "Trainers", findCoach: "Find a coach", send_req: "Send request", requestAgain: "Request again",
    pending: "Pending", accepted: "Accepted", declined: "Declined", accept: "Accept", decline: "Decline",
    incoming: "Incoming requests", myAthletes: "My athletes", myRequests: "My requests", chat: "Chat",
    typeMsg: "Write a message…", noMsgs: "No messages yet. Say hi!", reqMsgPh: "Message for the trainer (optional)",
    joinReq: "Coach request", planReq: "Plan request", toPlan: "Create plan", askPlan: "Ask for a plan",
    noRequests: "No requests yet", noAthletes: "No clients yet", noChats: "Accept a request to start chatting",
    requestSent: "Request sent", respondOk: "Done", planSent: "Plan request sent", planCreated: "Plan created",
    pickAthleteFirst: "Pick an athlete", openEx: "Open", forExercise: "For exercise", trainerHint: "Trainer",
    unread: "unread", notLinked: "Send a coach request first", quickTrain: "Train now",
    quickCoach: "Coach & chat", quickSearch: "Find trainers", noAthletesPlan: "No clients yet — accept a request first",
    tips: { deeper: "Go deeper", good: "Great form!", lean: "Keep your back more upright",
            hips_low: "Lift your hips", hips_high: "Lower your hips", notVisible: "Body not visible" },
  },
  ru: {
    insecureHint: "Сайт открыт по HTTP, камера работать не будет. Откройте адрес с https (см. README, раздел «С телефона»).",
    endCoaching: "Завершить", cancelReq: "Отозвать", confirmEnd: "Завершить сотрудничество? История переписки сохранится, но писать снова можно будет только после новой заявки.", coachingEnded: "Сотрудничество завершено", requestCancelled: "Заявка отозвана",
    log: "Журнал", action: "Действие", target: "Объект", curPw: "Текущий пароль", newPw: "Новый пароль", changePw: "Смена пароля", pwChanged: "Пароль изменён. Остальные сессии завершены.",
    greetMorning: "Доброе утро", greetDay: "Добрый день", greetEvening: "Добрый вечер", streak: "дней подряд", thisWeek: "за неделю", tabHow: "Как делать", tabMuscles: "Мышцы", tabDemo: "Эталон",
    login: "Войти", reg: "Регистрация", out: "Выйти", email: "Эл. почта", pw: "Пароль", name: "Имя",
    role: "Роль", goal: "Цель", weight: "Вес, кг", dash: "Главная", analyze: "Тренировка", coach: "Тренер",
    search: "Поиск", profile: "Профиль", admin: "Админ", notif: "Уведомления", plans: "Планы",
    athletes: "Спортсмены", messages: "Сообщения", save: "Сохранить", cancel: "Отмена", add: "Добавить",
    edit: "Изменить", del: "Удалить", send: "Отправить", msg: "Сообщение", to: "Получатель", all: "Всем",
    sent: "Отправлено", markRead: "Прочитать всё", nores: "Ничего не найдено", title: "Название",
    sets: "Подходы", exercise: "Упражнение", category: "Категория", muscle: "Группа мышц", create: "Создать",
    searchPh: "Упражнения, тренеры, планы…", athlete: "Спортсмен", trainer: "Тренер", admin_: "Админ",
    users: "Пользователи", exs: "Упражнения", sendNotif: "Уведомления", saved: "Сессия сохранена",
    bad: "Неверная почта или пароль", demo: "Быстрый вход", deny: "Доступ запрещён",
    welcome: "С возвращением", sess: "Занятия", avg: "Средняя оценка", totalReps: "Всего повторов",
    score: "Оценка техники", reps: "Повторы", seconds: "Секунды", angle: "Угол", start: "Начать",
    stop: "Остановить и сохранить", pressStart: "Встаньте в позицию и нажмите «Начать»",
    ready: "Здесь появится превью камеры", source: "Источник", cam: "Камера", sim: "Симуляция",
    modelLoading: "Загружаю модель позы…", camFail: "Камера недоступна. Проверьте разрешения и попробуйте снова.",
    needHttps: "Для камеры нужен HTTPS или localhost.",
    camNote: "Видео остаётся на вашем устройстве. На сервер уходят только повторы, оценка и главная ошибка техники.",
    byExercise: "По упражнениям", history: "История", date: "Дата", noCv: "Пока нет упражнений с анализом камеры",
    invalid: "Неверные данные", sessionEnded: "Сессия завершена, войдите снова",
    heroTitle: "Тренируйтесь умнее: камера станет вашим тренером",
    heroText: "Оценка техники, подсчёт повторов и прогресс по каждому упражнению.",
    p1: "Проверка техники по позе", p2: "Планы и чат с вашим тренером", p3: "Прогресс по каждому упражнению",
    regNote: "Новые аккаунты — спортсмены. Тренеров назначает администратор.",
    pwKeep: "(оставьте пустым, чтобы не менять)", pwMin: "8+ символов, буквы и цифры", titleReq: "Введите название",
    confirmDel: "Удалить?", nameEn: "Название (EN)", nameRu: "Название (RU)", nameKk: "Название (KZ)",
    cvCode: "Упражнение для CV", none: "— нет —", editEx: "Изменить упражнение", addEx: "Добавить упражнение",
    purpose: "Суть", steps: "Как делать правильно", mistakes: "Частые ошибки", muscles: "Работающие мышцы",
    primary: "Основные", secondary: "Вспомогательные", demoLabel: "Эталонная техника", demoPlay: "Показать эталон",
    demoPause: "Пауза", todayPlan: "План на сегодня", noPlan: "Плана пока нет. Тренер назначит его.",
    deskSub: "Клиенты, заявки и планы", recentPlans: "Последние планы", openBoard: "Открыть доску планов",
    cvSessions: "Сессии с CV", byRole: "Пользователи по ролям", system: "Система", recentUsers: "Новые пользователи",
    pick: "Спортсмен", myCoach: "Мой тренер", noCoach: "Тренера пока нет. Отправьте тренеру заявку ниже.",
    trainers: "Тренеры", findCoach: "Найти тренера", send_req: "Отправить заявку", requestAgain: "Отправить снова",
    pending: "Ожидает", accepted: "Принята", declined: "Отклонена", accept: "Принять", decline: "Отклонить",
    incoming: "Входящие заявки", myAthletes: "Мои спортсмены", myRequests: "Мои заявки", chat: "Чат",
    typeMsg: "Напишите сообщение…", noMsgs: "Сообщений пока нет. Напишите первым!",
    reqMsgPh: "Сообщение тренеру (необязательно)", joinReq: "Заявка в клиенты", planReq: "Запрос плана",
    toPlan: "Создать план", askPlan: "Попросить план", noRequests: "Заявок пока нет", noAthletes: "Клиентов пока нет",
    noChats: "Примите заявку, чтобы начать переписку", requestSent: "Заявка отправлена", respondOk: "Готово",
    planSent: "Запрос плана отправлен", planCreated: "План создан", pickAthleteFirst: "Выберите спортсмена",
    openEx: "Открыть", forExercise: "Для упражнения", trainerHint: "Тренер", unread: "непрочитанных",
    notLinked: "Сначала отправьте заявку тренеру", quickTrain: "Тренироваться",
    quickCoach: "Тренер и чат", quickSearch: "Найти тренеров", noAthletesPlan: "Клиентов пока нет — примите заявку",
    tips: { deeper: "Присядьте глубже", good: "Отличная техника!", lean: "Держите спину ровнее",
            hips_low: "Поднимите таз", hips_high: "Опустите таз", notVisible: "Тело не видно" },
  },
  kk: {
    insecureHint: "Сайт HTTP арқылы ашылған, камера жұмыс істемейді. https мекенжайын ашыңыз (README, «Телефоннан» бөлімі).",
    endCoaching: "Аяқтау", cancelReq: "Кері қайтару", confirmEnd: "Бұл адаммен жаттықтыруды аяқтайсыз ба? Хат тарихы сақталады, бірақ қайта жазу үшін жаңа өтініш керек.", coachingEnded: "Жаттықтыру аяқталды", requestCancelled: "Өтініш кері қайтарылды",
    log: "Журнал", action: "Әрекет", target: "Объект", curPw: "Ағымдағы құпиясөз", newPw: "Жаңа құпиясөз", changePw: "Құпиясөзді өзгерту", pwChanged: "Құпиясөз өзгертілді. Басқа сессиялар аяқталды.",
    greetMorning: "Қайырлы таң", greetDay: "Қайырлы күн", greetEvening: "Қайырлы кеш", streak: "күн қатарынан", thisWeek: "аптада", tabHow: "Қалай", tabMuscles: "Бұлшықеттер", tabDemo: "Эталон",
    login: "Кіру", reg: "Тіркелу", out: "Шығу", email: "Эл. пошта", pw: "Құпиясөз", name: "Аты",
    role: "Рөл", goal: "Мақсат", weight: "Салмағы, кг", dash: "Басты бет", analyze: "Жаттығу", coach: "Жаттықтырушы",
    search: "Іздеу", profile: "Профиль", admin: "Әкімші", notif: "Хабарламалар", plans: "Жоспарлар",
    athletes: "Спортшылар", messages: "Хабарлар", save: "Сақтау", cancel: "Бас тарту", add: "Қосу",
    edit: "Өзгерту", del: "Жою", send: "Жіберу", msg: "Хабарлама", to: "Алушы", all: "Барлығына",
    sent: "Жіберілді", markRead: "Барлығын оқылды деу", nores: "Ештеңе табылмады", title: "Атауы", sets: "Жиын",
    exercise: "Жаттығу", category: "Санат", muscle: "Бұлшықет", create: "Құру",
    searchPh: "Жаттығу, жаттықтырушы, жоспар…", athlete: "Спортшы", trainer: "Жаттықтырушы", admin_: "Әкімші",
    users: "Пайдаланушылар", exs: "Жаттығулар", sendNotif: "Хабарламалар", saved: "Сессия сақталды",
    bad: "Пошта немесе құпиясөз қате", demo: "Жылдам кіру", deny: "Рұқсат жоқ",
    welcome: "Қош келдіңіз", sess: "Сессиялар", avg: "Орташа баға", totalReps: "Барлық қайталау",
    score: "Техника бағасы", reps: "Қайталау", seconds: "Секунд", angle: "Бұрыш", start: "Бастау",
    stop: "Тоқтату және сақтау", pressStart: "Позицияға тұрып, «Бастау» басыңыз",
    ready: "Камера көрінісі осында шығады", source: "Дереккөз", cam: "Камера", sim: "Симуляция",
    modelLoading: "Поза моделін жүктеу…", camFail: "Камера қолжетімсіз. Рұқсатты тексеріп, қайталаңыз.",
    needHttps: "Камера үшін HTTPS немесе localhost қажет.",
    camNote: "Бейне құрылғыңызда қалады. Серверге тек қайталау, баға және негізгі қате жіберіледі.",
    byExercise: "Жаттығулар бойынша", history: "Тарих", date: "Күні", noCv: "Камерамен талдауы бар жаттығулар әзірге жоқ",
    invalid: "Деректер қате", sessionEnded: "Сессия аяқталды, қайта кіріңіз",
    heroTitle: "Ақылдырақ жаттығыңыз: камера сіздің жаттықтырушыңыз болады",
    heroText: "Техника бағасы, қайталауды санау және әр жаттығу бойынша прогресс.",
    p1: "Поза бойынша техниканы тексеру", p2: "Жоспарлар және жаттықтырушымен чат", p3: "Әр жаттығу бойынша прогресс",
    regNote: "Жаңа аккаунттар — спортшылар. Жаттықтырушыны әкімші тағайындайды.",
    pwKeep: "(өзгертпеу үшін бос қалдырыңыз)", pwMin: "8+ таңба, әріптер мен сандар", titleReq: "Атауын енгізіңіз",
    confirmDel: "Жою керек пе?", nameEn: "Атауы (EN)", nameRu: "Атауы (RU)", nameKk: "Атауы (KZ)",
    cvCode: "CV жаттығуы", none: "— жоқ —", editEx: "Жаттығуды өзгерту", addEx: "Жаттығу қосу",
    purpose: "Мақсаты", steps: "Дұрыс орындау", mistakes: "Жиі кездесетін қателер", muscles: "Жұмыс істейтін бұлшықеттер",
    primary: "Негізгі", secondary: "Қосымша", demoLabel: "Эталондық техника", demoPlay: "Эталонды көрсету",
    demoPause: "Пауза", todayPlan: "Бүгінгі жоспар", noPlan: "Жоспар әзірге жоқ. Жаттықтырушы тағайындайды.",
    deskSub: "Клиенттер, өтініштер және жоспарлар", recentPlans: "Соңғы жоспарлар", openBoard: "Жоспарлар тақтасын ашу",
    cvSessions: "CV сессиялары", byRole: "Рөлдері бойынша", system: "Жүйе", recentUsers: "Жаңа пайдаланушылар",
    pick: "Спортшы", myCoach: "Менің жаттықтырушым", noCoach: "Жаттықтырушы әзірге жоқ. Төменнен өтініш жіберіңіз.",
    trainers: "Жаттықтырушылар", findCoach: "Жаттықтырушы табу", send_req: "Өтініш жіберу", requestAgain: "Қайта жіберу",
    pending: "Күтуде", accepted: "Қабылданды", declined: "Қабылданбады", accept: "Қабылдау", decline: "Бас тарту",
    incoming: "Кіріс өтініштер", myAthletes: "Менің спортшыларым", myRequests: "Менің өтініштерім", chat: "Чат",
    typeMsg: "Хабарлама жазыңыз…", noMsgs: "Хабарлама әзірге жоқ. Бірінші жазыңыз!",
    reqMsgPh: "Жаттықтырушыға хабарлама (міндетті емес)", joinReq: "Клиентке өтініш", planReq: "Жоспар сұрауы",
    toPlan: "Жоспар жасау", askPlan: "Жоспар сұрау", noRequests: "Өтініштер жоқ", noAthletes: "Клиенттер әзірге жоқ",
    noChats: "Чатты бастау үшін өтінішті қабылдаңыз", requestSent: "Өтініш жіберілді", respondOk: "Дайын",
    planSent: "Жоспар сұрауы жіберілді", planCreated: "Жоспар жасалды", pickAthleteFirst: "Спортшыны таңдаңыз",
    openEx: "Ашу", forExercise: "Жаттығу үшін", trainerHint: "Жаттықтырушы", unread: "оқылмаған",
    notLinked: "Алдымен жаттықтырушыға өтініш жіберіңіз", quickTrain: "Жаттығу",
    quickCoach: "Жаттықтырушы және чат", quickSearch: "Жаттықтырушы табу", noAthletesPlan: "Клиенттер жоқ — алдымен өтінішті қабылдаңыз",
    tips: { deeper: "Тереңірек отырыңыз", good: "Техника тамаша!", lean: "Арқаңызды тігірек ұстаңыз",
            hips_low: "Жамбасты көтеріңіз", hips_high: "Жамбасты төмендетіңіз", notVisible: "Дене көрінбейді" },
  },
};


let L = localStorage.getItem("aft_lang") || "ru";

export const state = {
  user: null, view: "dash", adminTab: "users", editId: null, exEditId: null, searchQ: "",
  exercises: null, exId: null, demoRaf: 0, demoOn: false, demoCode: null,
  goal: null, chatWith: null, chatTimer: null, reqOpen: null, planFor: null,
};

export const t = k => T[L][k] ?? T.en[k] ?? k;

export const tipText = c => T[L].tips[c] ?? c ?? "—";

export const $ = id => document.getElementById(id);

export const esc = s => String(s ?? "").replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const exName = n => (n && (n[L] || n.en)) || "—";

export const initials = n => (n || "?").split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();

export const roleLabel = r => t(r === "admin" ? "admin_" : r);

export const statusLabel = s => t(s || "pending");


export function toast(msg, kind = "ok") {
  const el = document.createElement("div");
  el.className = `toast ${kind}`;
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.classList.add("out"), 2600);
  setTimeout(() => el.remove(), 3000);
}


export async function api(path, { method = "GET", body } = {}) {
  const r = await fetch("/api" + path, {
    method, credentials: "same-origin",
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await r.json().catch(() => ({}));
  if (r.status === 401 && !path.startsWith("/auth/")) {
    state.user = null; nav.render(); throw new Error(t("sessionEnded"));
  }
  if (!r.ok) throw new Error(Array.isArray(data.detail) ? t("invalid") : (data.detail || `HTTP ${r.status}`));
  return data;
}



export function setLanguage(next) {
  L = next;
  localStorage.setItem("aft_lang", next);
  document.documentElement.lang = next;
}

export const lang = () => L;

export const nav = { go: null, render: null, refreshView: null, refreshBadge: null };

