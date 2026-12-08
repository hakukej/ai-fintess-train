import { Tracker, FRAME_ASPECT } from "./pose/tracker.js";
import { drawFigure, referencePose } from "./pose/figure.js";
import { loadModel, openCamera, stopStream } from "./pose/camera.js";
import { getGuide, MUSCLE_NAME } from "./guide.js";

/* ================= i18n ================= */
const LANGS = ["en", "ru", "kk"];
const T = {
  en: {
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

const DEMO = [
  { role: "athlete", email: "athlete@demo.kz", pw: "athlete123" },
  { role: "trainer", email: "trainer@demo.kz", pw: "trainer123" },
  { role: "admin", email: "admin@demo.kz", pw: "admin123" },
];
const NAV = {
  athlete: ["dash", "analyze", "coach", "search", "notif"],
  trainer: ["dash", "athletes", "plans", "messages", "search", "notif"],
  admin: ["dash", "admin", "search", "profile", "notif"],
};
const ICON = { dash: "◔", analyze: "◎", coach: "✉", search: "⌕", notif: "◆" };
const JOINT = { squat: [24, 26, 28], lunge: [24, 26, 28], pushup: [12, 14, 16], plank: [12, 24, 28] };
const COUNTDOWN_MS = 3000;

/* ================= state & helpers ================= */
let L = localStorage.getItem("aft_lang") || "ru";
let THEME = localStorage.getItem("aft_theme") || (window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark");
const state = {
  user: null, view: "dash", adminTab: "users", editId: null, exEditId: null, searchQ: "",
  exercises: null, exId: null, demoRaf: 0, demoOn: false, demoCode: null,
  goal: null, chatWith: null, chatTimer: null, reqOpen: null, planFor: null,
};
let CV = null;
let landmarkerPromise = null;
let searchTimer = null;

const t = k => T[L][k] ?? T.en[k] ?? k;
const tipText = c => T[L].tips[c] ?? c ?? "—";
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const exName = n => (n && (n[L] || n.en)) || "—";
const initials = n => (n || "?").split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
const roleLabel = r => t(r === "admin" ? "admin_" : r);
const statusLabel = s => t(s || "pending");

function toast(msg, kind = "ok") {
  const el = document.createElement("div");
  el.className = `toast ${kind}`;
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.classList.add("out"), 2600);
  setTimeout(() => el.remove(), 3000);
}

async function api(path, { method = "GET", body } = {}) {
  const r = await fetch("/api" + path, {
    method, credentials: "same-origin",
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await r.json().catch(() => ({}));
  if (r.status === 401 && !path.startsWith("/auth/")) {
    state.user = null; render(); throw new Error(t("sessionEnded"));
  }
  if (!r.ok) throw new Error(Array.isArray(data.detail) ? t("invalid") : (data.detail || `HTTP ${r.status}`));
  return data;
}

/* ================= оболочки по ролям ================= */
function themeToggle() {
  const next = THEME === "dark" ? "light" : "dark";
  return `<button class="theme" data-act="theme" title="${next}" aria-label="${next}">${THEME === "dark" ? "☀" : "☾"}</button>`;
}

function langSwitch() {
  return `<div class="lang">${LANGS.map(l =>
    `<button class="${l === L ? "on" : ""}" data-act="lang" data-lang="${l}">${l.toUpperCase()}</button>`).join("")}</div>`;
}

function badge() { return `<span class="badge" data-badge="msg" hidden></span>`; }

function athleteShell() {
  return `<div class="a-app">
    <header class="a-top">
      <div class="a-brand">AI<span>Fit</span></div>
      <div class="a-right">${themeToggle()}${langSwitch()}
        <button class="a-avatar" data-act="go" data-view="profile" title="${esc(state.user.name)}">${esc(initials(state.user.name))}</button>
      </div>
    </header>
    <main id="v" class="a-main"></main>
    <nav class="a-tabs">${NAV.athlete.map(v =>
      `<button class="${state.view === v ? "on" : ""}" data-act="go" data-view="${v}">
        <i>${ICON[v]}</i><span>${t(v)}</span>${v === "coach" ? badge() : ""}</button>`).join("")}
    </nav></div>`;
}

function trainerShell() {
  return `<div class="t-app">
    <aside class="t-side">
      <div class="t-brand">AI Fitness<small>${t("trainer")} · desk</small></div>
      <nav class="t-nav">${NAV.trainer.map(v =>
        `<button class="${state.view === v ? "on" : ""}" data-act="go" data-view="${v}">${t(v)}${v === "messages" ? badge() : ""}</button>`).join("")}</nav>
      <div class="t-foot">
        <button class="t-me" data-act="go" data-view="profile">${esc(state.user.name)}</button>
        <div class="row">${langSwitch()}${themeToggle()}</div>
        <button class="btn ghost sm" data-act="logout">${t("out")}</button>
      </div>
    </aside>
    <main id="v" class="t-main"></main>
  </div>`;
}

function adminShell() {
  return `<div class="ad-app">
    <header class="ad-top">
      <div class="ad-brand">CONSOLE</div>
      <nav class="ad-nav">${NAV.admin.map(v =>
        `<button class="${state.view === v ? "on" : ""}" data-act="go" data-view="${v}">${t(v)}</button>`).join("")}</nav>
      <div class="ad-right">${themeToggle()}${langSwitch()}<span>${esc(state.user.name)}</span>
        <button class="btn ghost sm" data-act="logout">${t("out")}</button></div>
    </header>
    <main id="v" class="ad-main"></main>
  </div>`;
}

function guestShell() {
  return `<div class="guest">
    <section class="guest-hero">
      <div class="g-brand">AI Fit<span>ness</span> Trainer</div>
      <h1>${t("heroTitle")}</h1>
      <p class="muted">${t("heroText")}</p>
      <ul class="g-points"><li>${t("p1")}</li><li>${t("p2")}</li><li>${t("p3")}</li></ul>
      <div class="row">${langSwitch()}${themeToggle()}</div>
    </section>
    <section class="guest-form">
      <div class="card">
        <h2>${t("login")}</h2>
        <label>${t("email")}</label><input id="le" type="email" autocomplete="username">
        <label>${t("pw")}</label><input id="lp" type="password" autocomplete="current-password" data-enter="login">
        <p id="lerr" class="err"></p>
        <div class="row mt"><button class="btn" data-act="login">${t("login")}</button></div>
        <hr class="sep">
        <h3>${t("reg")}</h3>
        <label>${t("name")}</label><input id="ln" autocomplete="name">
        <p class="muted small">${t("regNote")}</p>
        <div class="row mt"><button class="btn ghost" data-act="register">${t("reg")}</button></div>
      </div>
      <div class="card"><h3>${t("demo")}</h3>
        ${DEMO.map(d => `<div class="kv"><span>${roleLabel(d.role)}</span>
          <button class="btn ghost sm" data-act="quick" data-email="${d.email}" data-pw="${d.pw}">${d.email}</button></div>`).join("")}
      </div>
    </section></div>`;
}

const SHELL = { athlete: athleteShell, trainer: trainerShell, admin: adminShell, guest: guestShell };

function applyTheme() { document.body.dataset.theme = THEME; }

function render() {
  stopDemo();
  stopChatPoll();
  const role = state.user?.role ?? "guest";
  document.body.dataset.role = role;
  applyTheme();
  $("app").innerHTML = SHELL[role]();
  if (role === "guest") return;
  const allowed = [...NAV[role], "profile"]; // профиль открывается из шапки/бокового меню
  const view = allowed.includes(state.view) ? VIEWS[state.view] : VIEWS.dash;
  view().catch(e => { if ($("v")) $("v").innerHTML = `<p class="err">${esc(e.message)}</p>`; });
  refreshBadge();
}

function refreshView() { (VIEWS[state.view] || VIEWS.dash)().catch(e => toast(e.message, "err")); }

function go(view) {
  if (CV) stopAnalysis(false);
  state.view = view;
  render();
}

let badgeAt = 0;
async function refreshBadge(force = false) {
  if (!force && Date.now() - badgeAt < 4000) return;
  badgeAt = Date.now();
  try {
    const { count } = await api("/messages/unread");
    document.querySelectorAll("[data-badge='msg']").forEach(b => {
      b.hidden = !count; b.textContent = count > 9 ? "9+" : String(count);
    });
  } catch { /* не критично */ }
}

function setLang(l) {
  L = l;
  localStorage.setItem("aft_lang", l);
  document.documentElement.lang = l;
  if (state.user) api("/profile", { method: "PATCH", body: { language: l } }).catch(() => {});
  render();
}

async function boot() {
  document.documentElement.lang = L;
  try {
    state.user = await api("/auth/me");
    if (state.user.language) { L = state.user.language; localStorage.setItem("aft_lang", L); }
  } catch { state.user = null; }
  render();
}

/* ================= auth ================= */
async function doLogin() {
  $("lerr").textContent = "";
  try {
    state.user = await api("/auth/login", { method: "POST",
      body: { email: $("le").value.trim(), password: $("lp").value } });
    if (state.user.language) { L = state.user.language; localStorage.setItem("aft_lang", L); }
    state.view = "dash";
    render();
  } catch (e) { $("lerr").textContent = e.message === "Too many attempts, try again later" ? e.message : t("bad"); }
}

async function doRegister() {
  $("lerr").textContent = "";
  try {
    state.user = await api("/auth/register", { method: "POST", body: {
      name: $("ln").value.trim(), email: $("le").value.trim(), password: $("lp").value } });
    state.view = "dash";
    render();
  } catch (e) { $("lerr").textContent = e.message; }
}

async function logout() {
  await api("/auth/logout", { method: "POST" }).catch(() => {});
  if (CV) stopAnalysis(false);
  state.user = null;
  render();
}

/* ================= дашборды ================= */
const isoLocal = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? t("greetMorning") : h < 18 ? t("greetDay") : t("greetEvening");
}

function streakInfo(sess) {
  const days = new Set(sess.map(x => x.date));
  const d = new Date();
  let streak = 0;
  if (!days.has(isoLocal(d))) d.setDate(d.getDate() - 1);
  while (days.has(isoLocal(d))) { streak++; d.setDate(d.getDate() - 1); }
  const weekAgo = Date.now() - 7 * 864e5;
  const week = sess.filter(x => new Date(x.date).getTime() >= weekAgo).length;
  return { streak, week };
}

function barsSvg(chart) {
  const bars = chart.map((x, i) => {
    const h = Math.max(4, x.score * 1.6), px = 16 + i * 40;
    return `<rect x="${px}" y="${180 - h}" width="28" height="${h}" rx="6" fill="url(#barg)"/>
            <text x="${px + 14}" y="${174 - h}" text-anchor="middle">${x.score}</text>`;
  }).join("");
  return `<svg viewBox="0 0 440 200" width="100%" role="img" aria-label="${esc(t("score"))}">
    <defs><linearGradient id="barg" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" style="stop-color:var(--accent2)"/><stop offset="1" style="stop-color:var(--accent)"/></linearGradient></defs>
    <line x1="8" y1="180" x2="432" y2="180" stroke="var(--line)"/>${bars}</svg>`;
}

async function dashView() {
  if (state.user.role === "admin") return adminDash();
  if (state.user.role === "trainer") return trainerDash();
  return athleteDash();
}

async function athleteDash() {
  const [st, sess, plans, coaches] = await Promise.all([api("/stats"), api("/sessions?limit=20"),
    api("/plans"), api("/coach")]);
  const chart = sess.slice(0, 12).reverse();
  const plan = plans[0];
  const nores = `<p class="muted">${t("nores")}</p>`;
  const coach = coaches[0];
  const { streak, week } = streakInfo(sess);
  $("v").innerHTML = `
    <section class="hero">
      <div><p class="kicker">${greeting()}</p><h1>${esc(state.user.name)}</h1>
        <p class="kicker">${t("sess")}: <b class="num">${st.sessions}</b> · ${t("totalReps")}: <b class="num">${st.total_reps}</b></p></div>
      <div class="ring" style="--p:${st.avg_score}"><div><b class="num">${st.avg_score}</b><span>${t("avg")}</span></div></div>
    </section>
    <div class="stat-strip">
      <div class="stat"><span class="fire">🔥</span><b class="num">${streak}</b><small>${t("streak")}</small></div>
      <div class="stat"><b class="num">${week}</b><small>${t("thisWeek")}</small></div>
      <div class="stat"><b class="num">${st.total_reps}</b><small>${t("totalReps")}</small></div>
    </div>
    <div class="quick">
      <button class="qcard" data-act="go" data-view="analyze"><b>${t("quickTrain")}</b><span>◎</span></button>
      <button class="qcard" data-act="go" data-view="coach"><b>${t("quickCoach")}</b><span>✉</span></button>
      <button class="qcard" data-act="go" data-view="search"><b>${t("quickSearch")}</b><span>⌕</span></button>
    </div>
    <section class="card">
      <h3>${t("todayPlan")}</h3>
      ${plan ? `<h2>${esc(plan.title)}</h2>
        ${plan.items.map(i => `<button class="row-item planrow" data-act="startPlan" data-id="${i.exercise_id}">
          <span>${esc(exName(i.exercise_name))}</span><span class="muted num">${esc(i.sets_reps)} ›</span></button>`).join("")}
        <div class="mt"><button class="btn" data-act="startPlan" data-id="${plan.items[0].exercise_id}">${t("start")}</button></div>`
        : `<p class="muted">${t("noPlan")}</p>`}
      ${coach ? `<div class="row-item mt"><span>${t("trainerHint")}: <b>${esc(coach.name)}</b></span>
        <button class="btn ghost sm" data-act="go" data-view="coach">${t("chat")}</button></div>` : ""}
    </section>
    <section class="card"><h3>${t("score")}</h3>${chart.length ? barsSvg(chart) : nores}</section>
    <section class="card"><h3>${t("byExercise")}</h3>
      ${st.by_exercise.map(x => `<div class="row-item"><span>${esc(exName(x.name))}</span>
        <span class="muted num">${x.sessions} · ${x.avg_score}</span></div>`).join("") || nores}</section>
    <section class="card"><h3>${t("history")}</h3>
      ${sess.map(s => `<div class="row-item"><div><b>${esc(exName(s.exercise))}</b>
        <div class="muted small">${s.date} · ${esc(tipText(s.feedback))}</div></div>
        <span class="num">${s.exercise_code === "plank" ? s.hold_s + " s" : s.reps} · ${s.score}</span></div>`).join("") || nores}</section>`;
}

async function trainerDash() {
  const [athletes, plans, reqs] = await Promise.all([api("/athletes"), api("/plans"), api("/requests")]);
  const pending = reqs.filter(r => r.status === "pending");
  const count = id => plans.filter(p => p.athlete_id === id).length;
  $("v").innerHTML = `
    <header class="t-head">
      <div><h1>${t("welcome")}, ${esc(state.user.name)}</h1><p class="muted">${t("deskSub")}</p></div>
      <div class="t-kpis">
        <div><b class="num">${athletes.length}</b><span>${t("athletes")}</span></div>
        <div><b class="num">${pending.length}</b><span>${t("incoming")}</span></div>
        <div><b class="num">${plans.length}</b><span>${t("plans")}</span></div>
      </div>
    </header>
    <div class="t-two">
      <section class="card"><h3>${t("myAthletes")}</h3>
        ${athletes.map(a => `<div class="row-item"><b>${esc(a.name)}</b><span class="tag num">${count(a.id)} ${t("plans").toLowerCase()}</span></div>`).join("") || `<p class="muted">${t("noAthletes")}</p>`}
      </section>
      <section class="card"><h3>${t("recentPlans")}</h3>
        ${plans.slice(0, 6).map(p => `<div class="row-item"><div><b>${esc(p.title)}</b>
          <div class="muted small">${p.items.map(i => esc(exName(i.exercise_name))).join(", ")}</div></div></div>`).join("") || `<p class="muted">${t("nores")}</p>`}
        <div class="mt"><button class="btn ghost" data-act="go" data-view="plans">${t("openBoard")}</button></div>
      </section>
    </div>`;
}

async function adminDash() {
  const [ov, health] = await Promise.all([api("/admin/overview"), api("/health").catch(() => ({ ok: false }))]);
  const max = Math.max(1, ...Object.values(ov.by_role));
  $("v").innerHTML = `
    <div class="kpis">
      <div class="kpi"><span>${t("users")}</span><b>${ov.users}</b></div>
      <div class="kpi"><span>${t("sess")}</span><b>${ov.sessions}</b></div>
      <div class="kpi"><span>${t("cvSessions")}</span><b>${ov.cv_sessions}</b></div>
      <div class="kpi"><span>${t("plans")}</span><b>${ov.plans}</b></div>
      <div class="kpi"><span>${t("exs")}</span><b>${ov.exercises}</b></div>
    </div>
    <div class="ad-two">
      <section class="panel"><h3>${t("byRole")}</h3>
        ${["athlete", "trainer", "admin"].map(r => `<div class="bar-row"><span>${roleLabel(r)}</span>
          <div class="bar"><i style="width:${(ov.by_role[r] || 0) / max * 100}%"></i></div>
          <b class="num">${ov.by_role[r] || 0}</b></div>`).join("")}
      </section>
      <section class="panel"><h3>${t("system")}</h3>
        <div class="row-item"><span>API</span><span class="${health.ok ? "ok" : "bad-txt"}">${health.ok ? "OK" : "DOWN"}</span></div>
        <div class="row-item"><span>PostgreSQL</span><span class="${health.ok ? "ok" : "bad-txt"}">${health.ok ? "OK" : "—"}</span></div>
      </section>
    </div>
    <section class="panel"><h3>${t("recentUsers")}</h3><div class="tw"><table>
      <tr><th>ID</th><th>${t("name")}</th><th>${t("email")}</th><th>${t("role")}</th><th>${t("date")}</th></tr>
      ${ov.recent.map(u => `<tr><td>${u.id}</td><td>${esc(u.name)}</td><td>${esc(u.email)}</td>
        <td>${roleLabel(u.role)}</td><td>${u.date}</td></tr>`).join("")}
    </table></div></section>`;
}

/* ================= тренировка (спортсмен) ================= */
const SIL = `<circle cx="60" cy="22" r="14" class="sil"/>
  <rect x="46" y="56" width="28" height="92" rx="12" class="sil"/>
  <rect x="14" y="58" width="14" height="112" rx="7" class="sil"/>
  <rect x="92" y="58" width="14" height="112" rx="7" class="sil"/>
  <rect x="40" y="140" width="18" height="112" rx="8" class="sil"/>
  <rect x="62" y="140" width="18" height="112" rx="8" class="sil"/>`;
const FRONT = [
  ["shoulders", `<ellipse cx="33" cy="62" rx="11" ry="9"/><ellipse cx="87" cy="62" rx="11" ry="9"/>`],
  ["chest", `<ellipse cx="60" cy="84" rx="23" ry="12"/>`],
  ["triceps", `<rect x="14" y="74" width="14" height="46" rx="6"/><rect x="92" y="74" width="14" height="46" rx="6"/>`],
  ["abs", `<rect x="50" y="100" width="20" height="36" rx="6"/>`],
  ["quads", `<rect x="42" y="142" width="16" height="52" rx="7"/><rect x="62" y="142" width="16" height="52" rx="7"/>`],
  ["calves", `<rect x="43" y="200" width="13" height="42" rx="6"/><rect x="64" y="200" width="13" height="42" rx="6"/>`],
];
const BACK = [
  ["shoulders", `<ellipse cx="33" cy="62" rx="11" ry="9"/><ellipse cx="87" cy="62" rx="11" ry="9"/>`],
  ["triceps", `<rect x="14" y="74" width="14" height="46" rx="6"/><rect x="92" y="74" width="14" height="46" rx="6"/>`],
  ["lowerback", `<rect x="52" y="110" width="16" height="24" rx="6"/>`],
  ["glutes", `<ellipse cx="60" cy="148" rx="22" ry="12"/>`],
  ["hamstrings", `<rect x="42" y="162" width="16" height="44" rx="7"/><rect x="62" y="162" width="16" height="44" rx="7"/>`],
  ["calves", `<rect x="43" y="200" width="13" height="42" rx="6"/><rect x="64" y="200" width="13" height="42" rx="6"/>`],
];

function bodySvg(view, prim, sec) {
  const cls = m => (prim.includes(m) ? "m p" : sec.includes(m) ? "m s" : "m");
  const regions = view === "front" ? FRONT : BACK;
  return `<svg class="figure" viewBox="0 0 120 260" role="img" aria-label="${view}">${SIL}
    ${regions.map(([m, shapes]) => `<g class="${cls(m)}" data-m="${m}">${shapes}</g>`).join("")}</svg>`;
}

async function analyzeView() {
  if (!state.exercises) state.exercises = (await api("/exercises")).filter(e => e.code);
  const exs = state.exercises;
  if (!exs.length) { $("v").innerHTML = `<p class="muted">${t("noCv")}</p>`; return; }
  if (!exs.find(e => e.id === state.exId)) state.exId = exs[0].id;
  const ex = exs.find(e => e.id === state.exId);
  const g = getGuide(ex.code, L);
  const lock = CV ? "disabled" : "";

  const [plans, coaches] = await Promise.all([api("/plans").catch(() => []), api("/coach").catch(() => [])]);
  const item = plans.flatMap(p => p.items).find(i => i.exercise_id === ex.id);
  if (item) {
    const [sets, reps] = item.sets_reps.split("x").map(Number);
    state.goal = { exId: ex.id, total: sets * reps, text: `${sets} × ${reps}${ex.code === "plank" ? " s" : ""}` };
  } else state.goal = null;

  $("v").innerHTML = `
    <div class="chips mt">${exs.map(e => `<button class="chip ${e.id === ex.id ? "on" : ""}" ${lock}
      data-act="pickEx" data-id="${e.id}">${esc(exName(e.name))}</button>`).join("")}</div>
    <section class="card guide mt">
      <div class="guide-title"><h2>${esc(exName(ex.name))}</h2>
        ${state.goal?.exId === ex.id ? `<span class="tag p">${t("goal")}: ${esc(state.goal.text)}</span>` : ""}</div>
      <p class="purpose">${esc(g.purpose)}</p>
      <div class="seg tabs-guide">
        <button class="on" data-act="guideTab" data-tab="how">${t("tabHow")}</button>
        <button data-act="guideTab" data-tab="muscles">${t("tabMuscles")}</button>
        <button data-act="guideTab" data-tab="demo">${t("tabDemo")}</button>
      </div>
      <div class="gpanel mt" data-panel="how">
        <ol class="steps">${g.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>
        <h3 class="mt">${t("mistakes")}</h3>
        <ul class="mistakes">${g.mistakes.map(m => `<li>${esc(m)}</li>`).join("")}</ul>
      </div>
      <div class="gpanel mt" data-panel="muscles" hidden>
        <div class="figs">${bodySvg("front", g.primary, g.secondary)}${bodySvg("back", g.primary, g.secondary)}</div>
        <div class="legend"><span class="lg p"></span>${t("primary")} <span class="lg s"></span>${t("secondary")}</div>
        <div class="muscle-tags">
          ${g.primary.map(m => `<span class="tag p">${esc(MUSCLE_NAME[m][L])}</span>`).join("")}
          ${g.secondary.map(m => `<span class="tag s">${esc(MUSCLE_NAME[m][L])}</span>`).join("")}
        </div>
      </div>
      <div class="gpanel demo-box mt" data-panel="demo" hidden id="demoWrap">
        <div class="demo-head"><h3>${t("demoLabel")}</h3>
          <button class="btn ghost sm" id="demoBtn" data-act="demoToggle">${state.demoOn ? t("demoPause") : t("demoPlay")}</button></div>
        <canvas id="demo" width="640" height="480"></canvas>
      </div>
      ${coaches.length ? `<div class="row mt"><button class="btn ghost sm" data-act="planReq" data-id="${ex.id}" data-coach="${coaches[0].id}">${t("askPlan")}</button></div>` : ""}
    </section>
    <section class="card mt session">
      <div class="stage" id="stage">
        <video id="vid" playsinline muted></video>
        <canvas id="cv" width="640" height="480"></canvas>
        <div class="placeholder" id="ph">${t("ready")}</div>
      </div>
      <div class="progress mt"><i id="progBar"></i></div>
      <p id="astatus" class="muted small mt">${t("camNote")}</p>
      <div class="metrics">
        <div><span>${t("angle")}</span><b id="mAngle">—</b></div>
        <div><span id="lblCount">${ex.code === "plank" ? t("seconds") : t("reps")}</span><b id="mCount">0</b></div>
        <div><span>${t("score")}</span><b id="mScore">—</b></div>
      </div>
      <div class="rep-chips" id="repChips"></div>
      <div class="fb" id="fb">${t("pressStart")}</div>
      <div class="row mt">
        <button class="btn" id="btnStart" data-act="startAnalysis">${t("start")}</button>
        <button class="btn ghost" id="btnStop" data-act="stopAnalysis" disabled>${t("stop")}</button>
      </div>
    </section>`;
  state.demoCode = ex.code;
  renderDemo();
}

function renderDemo() {
  stopDemo();
  const c = $("demo");
  if (!c || !state.demoCode) return;
  if (state.demoOn) startDemo(state.demoCode);
  else drawFigure(c, referencePose(state.demoCode, 1600), { tone: "good", joint: JOINT[state.demoCode] });
}

function startDemo(code) {
  stopDemo();
  const t0 = performance.now();
  const loop = ts => {
    const c = $("demo");
    if (!c || !state.demoOn) { state.demoRaf = 0; return; }
    drawFigure(c, referencePose(code, ts - t0), { tone: "good", joint: JOINT[code] });
    state.demoRaf = requestAnimationFrame(loop);
  };
  state.demoRaf = requestAnimationFrame(loop);
}

function stopDemo() {
  if (state.demoRaf) cancelAnimationFrame(state.demoRaf);
  state.demoRaf = 0;
}

const status = msg => { const el = $("astatus"); if (el) el.textContent = msg; };

function getLandmarker() {
  landmarkerPromise ??= loadModel().catch(e => { landmarkerPromise = null; throw e; });
  return landmarkerPromise;
}

function setButtons(running) {
  if ($("btnStart")) $("btnStart").disabled = running;
  if ($("btnStop")) $("btnStop").disabled = !running;
  if ($("btnStop")) $("btnStop").classList.toggle("ghost", !running);
}

async function startAnalysis() {
  if (CV) return;
  const ex = state.exercises?.find(e => e.id === state.exId);
  if (!ex) return;
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
    toast(t("needHttps"), "err");
    return;
  }
  state.demoOn = false;
  stopDemo();
  if ($("demoWrap")) $("demoWrap").style.display = "none";

  const s = {
    code: ex.code, exId: ex.id, tracker: new Tracker(ex.code), raf: 0, stream: null,
    landmarker: null, t0: 0, last: 0,
    goal: state.goal?.exId === ex.id ? state.goal.total : null,
  };
  CV = s;
  setButtons(true);
  if ($("ph")) $("ph").style.display = "none";
  if ($("lblCount")) $("lblCount").textContent = ex.code === "plank" ? t("seconds") : t("reps");

  try {
    status(t("modelLoading"));
    s.landmarker = await getLandmarker();
    if (CV !== s) return;
    s.stream = await openCamera($("vid"));
    if (CV !== s) { stopStream(s.stream); return; }
    $("vid").style.display = "block";
    status(t("camNote"));
  } catch {
    if (CV !== s) return;
    toast(t("camFail"), "err");
    stopAnalysis(false);
    return;
  }

  s.t0 = performance.now() + COUNTDOWN_MS;
  s.raf = requestAnimationFrame(frame);
}

function frame(ts) {
  const s = CV;
  if (!s) return;
  const vid = $("vid"), canvas = $("cv");
  if (!canvas) { stopAnalysis(false); return; }
  if (vid.videoWidth && canvas.width !== vid.videoWidth) {
    canvas.width = vid.videoWidth;
    canvas.height = vid.videoHeight;
    $("stage").style.aspectRatio = `${vid.videoWidth} / ${vid.videoHeight}`;
  }
  const aspect = vid.videoWidth ? vid.videoWidth / vid.videoHeight : FRAME_ASPECT;
  const lm = vid.readyState >= 2 ? s.landmarker.detectForVideo(vid, ts).landmarks?.[0] ?? null : null;
  const dt = s.last ? ts - s.last : 0;
  s.last = ts;

  const left = s.t0 - ts;
  if (left > 0) {
    drawFigure(canvas, lm, { aspect, mirror: true, joint: JOINT[s.code], big: String(Math.ceil(left / 1000)) });
    s.raf = requestAnimationFrame(frame);
    return;
  }

  const snap = lm ? s.tracker.update(lm, dt, aspect) : { ...s.tracker.snapshot(), tip: "notVisible" };
  const tone = !lm ? "neutral" : snap.tip === "good" ? "good" : "bad";
  drawFigure(canvas, lm, {
    aspect, mirror: true, tone, joint: JOINT[s.code],
    top: s.code === "plank" ? `${snap.seconds} s` : `${snap.reps}${s.goal ? " / " + s.goal : ""}`,
    bottom: tipText(snap.tip),
  });
  showMetrics(snap);
  s.raf = requestAnimationFrame(frame);
}

function showMetrics(snap) {
  if (!$("mAngle")) return;
  const plank = CV?.code === "plank";
  const cur = plank ? snap.seconds : snap.reps;
  $("mAngle").textContent = snap.angle ?? "—";
  $("mCount").textContent = cur;
  $("mScore").textContent = snap.score ?? "—";
  const fb = $("fb");
  fb.textContent = tipText(snap.tip);
  fb.className = "fb" + (snap.tip === "good" || snap.tip === undefined ? "" : " bad");
  if (CV?.goal) $("progBar").style.width = Math.min(100, cur / CV.goal * 100) + "%";
  if (CV && !plank) {
    $("repChips").innerHTML = CV.tracker.repScores.slice(-12).map(sc =>
      `<span class="rep-chip ${sc >= 85 ? "g" : sc >= 65 ? "y" : "r"}">${sc}</span>`).join("");
  }
}

async function stopAnalysis(commit) {
  const s = CV;
  if (!s) return;
  CV = null;
  cancelAnimationFrame(s.raf);
  stopStream(s.stream);
  if ($("vid")) $("vid").style.display = "none";
  setButtons(false);
  const sum = s.tracker.summary();
  const hasResult = sum.reps > 0 || sum.seconds > 0;
  if (!commit || !hasResult) return;
  try {
    await api("/sessions", { method: "POST", body: {
      exercise_id: s.exId, reps: sum.reps, score: Math.round(sum.score),
      feedback: sum.feedback, hold_s: sum.seconds } });
    toast(`${t("saved")}: ${s.code === "plank" ? sum.seconds + " s" : sum.reps + " " + t("reps").toLowerCase()}, ${t("score").toLowerCase()} ${Math.round(sum.score)}`);
  } catch (e) { toast(e.message, "err"); }
  go("dash");
}

/* ================= тренер и чат ================= */
function chatShell(partner) {
  return `<section class="chat">
    <div class="chat-head"><div class="avatar sm">${esc(initials(partner.name))}</div>
      <div><b>${esc(partner.name)}</b><div class="muted small">${t("chat")}</div></div></div>
    <div class="chat-list" id="chatList"><p class="muted">…</p></div>
    <div class="chat-input">
      <input id="chatIn" placeholder="${esc(t("typeMsg"))}" maxlength="1000" autocomplete="off" data-enter="sendMsg">
      <button class="btn" data-act="sendMsg">${t("send")}</button>
    </div></section>`;
}

async function loadChat(partnerId) {
  if (!$("chatList")) return;
  const list = await api(`/messages?with=${partnerId}`);
  const el = $("chatList");
  if (!el) return;
  const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
  el.innerHTML = list.length
    ? list.map(m => `<div class="bubble ${m.mine ? "me" : ""}"><p>${esc(m.body)}</p><span>${m.time}</span></div>`).join("")
    : `<p class="muted center">${t("noMsgs")}</p>`;
  if (atBottom || list.length <= 1) el.scrollTop = el.scrollHeight;
  if (list.some(m => !m.mine)) {
    api("/messages/read", { method: "POST", body: { with_id: partnerId } }).then(refreshBadge).catch(() => {});
  }
}

function startChatPoll() {
  stopChatPoll();
  state.chatTimer = setInterval(() => {
    if (document.hidden) return;
    if (state.chatWith && $("chatList")) loadChat(state.chatWith).catch(() => {});
  }, 5000);
}

function stopChatPoll() {
  if (state.chatTimer) clearInterval(state.chatTimer);
  state.chatTimer = null;
}

async function sendMsg() {
  const input = $("chatIn");
  const body = input?.value.trim();
  if (!body || !state.chatWith) return;
  input.value = "";
  try {
    await api("/messages", { method: "POST", body: { to_id: state.chatWith, body } });
    await loadChat(state.chatWith);
  } catch (e) { toast(e.message, "err"); input.value = body; }
}

function reqRow(r, who, actionable) {
  const what = r.kind === "join" ? t("joinReq") : `${t("planReq")} · ${esc(exName(r.exercise))}`;
  const name = who === "trainer" ? r.athlete.name : r.trainer.name;
  return `<div class="req">
    <div class="req-body"><b>${esc(name)}</b><span class="muted small"> · ${what} · ${r.date}</span>
      ${r.message ? `<p class="muted small">“${esc(r.message)}”</p>` : ""}</div>
    ${actionable
      ? `<div class="row"><button class="btn sm" data-act="respond" data-id="${r.id}" data-accept="1">${t("accept")}</button>
         <button class="btn ghost sm" data-act="respond" data-id="${r.id}" data-accept="0">${t("decline")}</button></div>`
      : `<span class="status ${r.status}">${statusLabel(r.status)}</span>`}
  </div>`;
}

async function coachView() {
  const [coaches, trainers, reqs] = await Promise.all([api("/coach"), api("/trainers"), api("/requests")]);
  if (!coaches.find(c => c.id === state.chatWith)) state.chatWith = coaches[0]?.id ?? null;
  const open = state.reqOpen;
  const trainerRows = trainers.map(tr => {
    const action = tr.status === "accepted" ? `<span class="status accepted">${t("accepted")}</span>`
      : tr.status === "pending" ? `<span class="status pending">${t("pending")}</span>`
      : `<button class="btn sm" data-act="openReq" data-id="${tr.id}">${tr.status === "declined" ? t("requestAgain") : t("send_req")}</button>`;
    const form = open === tr.id ? `<div class="req-form">
        <input id="reqMsg" maxlength="500" placeholder="${esc(t("reqMsgPh"))}">
        <div class="row"><button class="btn sm" data-act="sendReq" data-id="${tr.id}">${t("send")}</button>
        <button class="btn ghost sm" data-act="closeReq">${t("cancel")}</button></div></div>` : "";
    return `<div class="trainer-row"><div class="avatar">${esc(initials(tr.name))}</div>
      <div class="grow"><b>${esc(tr.name)}</b><div class="muted small">${t("trainer")}</div></div>${action}${form}</div>`;
  }).join("");

  const chatBlock = coaches.length
    ? `<div class="chips">${coaches.map(c => `<button class="chip ${c.id === state.chatWith ? "on" : ""}" data-act="chatWith" data-id="${c.id}">${esc(c.name)}</button>`).join("")}</div>
       ${chatShell(coaches.find(c => c.id === state.chatWith))}`
    : `<p class="muted">${t("noChats")}</p>`;

  $("v").innerHTML = `
    <h1>${t("myCoach")}</h1>
    <section class="card">${chatBlock}</section>
    <h2 class="mt">${t("trainers")}</h2>
    <section class="card">${trainerRows || `<p class="muted">${t("nores")}</p>`}</section>
    <h2 class="mt">${t("myRequests")}</h2>
    <section class="card">${reqs.map(r => reqRow(r, "athlete", false)).join("") || `<p class="muted">${t("noRequests")}</p>`}</section>`;

  if (state.chatWith) { loadChat(state.chatWith).catch(() => {}); startChatPoll(); }
}

async function athletesView() {
  const [reqs, athletes] = await Promise.all([api("/requests"), api("/athletes")]);
  const pending = reqs.filter(r => r.status === "pending");
  $("v").innerHTML = `
    <h1>${t("athletes")}</h1>
    <h2>${t("incoming")} <span class="count">${pending.length}</span></h2>
    <section class="card">${pending.map(r => reqRow(r, "trainer", true)).join("") || `<p class="muted">${t("noRequests")}</p>`}</section>
    <h2 class="mt">${t("myAthletes")}</h2>
    <section class="card">${athletes.map(a => `<div class="trainer-row">
      <div class="avatar">${esc(initials(a.name))}</div>
      <div class="grow"><b>${esc(a.name)}</b></div>
      <button class="btn ghost sm" data-act="chatWith" data-id="${a.id}">${t("chat")}</button>
      <button class="btn sm" data-act="planFor" data-id="${a.id}">${t("toPlan")}</button></div>`).join("") || `<p class="muted">${t("noAthletes")}</p>`}
    </section>`;
}

async function messagesView() {
  const athletes = await api("/athletes");
  if (!athletes.find(a => a.id === state.chatWith)) state.chatWith = athletes[0]?.id ?? null;
  const current = athletes.find(a => a.id === state.chatWith);
  $("v").innerHTML = `
    <h1>${t("messages")}</h1>
    <div class="msg-layout">
      <aside class="card contacts">${athletes.map(a => `<button class="contact ${a.id === state.chatWith ? "on" : ""}"
        data-act="chatWith" data-id="${a.id}"><span class="avatar sm">${esc(initials(a.name))}</span>${esc(a.name)}</button>`).join("")
        || `<p class="muted">${t("noAthletes")}</p>`}</aside>
      <div>${current ? chatShell(current) : `<p class="muted">${t("noChats")}</p>`}</div>
    </div>`;
  if (current) { loadChat(current.id).catch(() => {}); startChatPoll(); }
}

async function plansView() {
  const [plans, exs, athletes] = await Promise.all([api("/plans"), api("/exercises"), api("/athletes")]);
  const cols = athletes.map(a => {
    const mine = plans.filter(p => p.athlete_id === a.id);
    return `<div class="col">
      <header><b>${esc(a.name)}</b><span class="tag num">${mine.length}</span></header>
      ${mine.map(p => `<article class="pcard"><div><b>${esc(p.title)}</b>
        <div class="muted small">${p.items.map(i => esc(exName(i.exercise_name)) + " " + esc(i.sets_reps)).join(" · ")}</div></div>
        <button class="btn danger sm" data-act="delPlan" data-id="${p.id}">${t("del")}</button></article>`).join("")
        || `<p class="muted small">${t("nores")}</p>`}
    </div>`;
  }).join("");
  if (state.planFor && !athletes.find(a => a.id === state.planFor)) state.planFor = null;
  $("v").innerHTML = `<h1>${t("plans")}</h1>
    ${athletes.length ? `<section class="card"><div class="grid-form">
      <div><label>${t("title")}</label><input id="pt" maxlength="255"></div>
      <div><label>${t("pick")}</label><select id="pa">${athletes.map(a =>
        `<option value="${a.id}" ${a.id === state.planFor ? "selected" : ""}>${esc(a.name)}</option>`).join("")}</select></div>
      <div><label>${t("exercise")}</label><select id="pe">${exs.map(e =>
        `<option value="${e.id}">${esc(exName(e.name))}</option>`).join("")}</select></div>
      <div><label>${t("sets")}</label><input id="ps" value="3x12" maxlength="8"></div>
      <button class="btn" data-act="createPlan">${t("create")}</button>
    </div></section>` : `<p class="muted">${t("noAthletesPlan")}</p>`}
    <div class="board mt">${cols || `<p class="muted">${t("nores")}</p>`}</div>`;
}

/* ================= поиск ================= */
async function searchView() {
  $("v").innerHTML = `<h1>${t("search")}</h1>
    <section class="card"><input id="sq" placeholder="${esc(t("searchPh"))}" value="${esc(state.searchQ)}" autocomplete="off">
    <div id="sres" class="mt"></div></section>`;
  await runSearch();
}

async function runSearch() {
  const q = state.searchQ.trim();
  if (!q) { if ($("sres")) $("sres").innerHTML = ""; return; }
  const r = await api("/search?q=" + encodeURIComponent(q));
  const hl = s => {
    const str = esc(s), i = str.toLowerCase().indexOf(q.toLowerCase());
    return i < 0 ? str : str.slice(0, i) + "<mark>" + str.slice(i, i + q.length) + "</mark>" + str.slice(i + q.length);
  };
  const section = (title, rows) => rows.length
    ? `<section class="card"><h3>${title} · ${rows.length}</h3>${rows.join("")}</section>` : "";
  const trainerBtn = tr => tr.status === "accepted" ? `<span class="status accepted">${t("accepted")}</span>`
    : tr.status === "pending" ? `<span class="status pending">${t("pending")}</span>`
    : `<button class="btn sm" data-act="openReq" data-id="${tr.id}">${t("send_req")}</button>`;
  const html =
    section(t("exs"), r.exercises.map(e => `<div class="row-item"><span>${hl(exName(e.name))}
      <span class="tag">${esc(e.category)}</span></span>
      ${e.code ? `<button class="btn ghost sm" data-act="openEx" data-id="${e.id}">${t("openEx")}</button>` : ""}</div>`)) +
    section(t("trainers"), (r.trainers || []).map(tr => `<div class="row-item"><span>${hl(tr.name)}</span>${trainerBtn(tr)}</div>`)) +
    section(t("users"), r.users.map(u => `<div class="row-item"><span>${hl(u.name)}</span><span class="tag">${roleLabel(u.role)}</span></div>`)) +
    section(t("plans"), r.plans.map(p => `<div class="row-item"><span>${hl(p.title)}</span></div>`));
  if ($("sres")) $("sres").innerHTML = html || `<p class="muted">${t("nores")}</p>`;
}

/* ================= профиль и уведомления ================= */
async function profileView() {
  const u = state.user;
  $("v").innerHTML = `<h1>${t("profile")}</h1>
    <section class="card"><div class="grid-form two">
      <div><label>${t("name")}</label><input id="pn" value="${esc(u.name)}"></div>
      <div><label>${t("email")}</label><input value="${esc(u.email)}" disabled></div>
      <div><label>${t("goal")}</label><input id="pg" value="${esc(u.goal || "")}"></div>
      <div><label>${t("weight")}</label><input id="pw2" type="number" min="0" max="400" value="${u.weight || ""}"></div>
    </div>
    <div class="row mt"><button class="btn" data-act="saveProfile">${t("save")}</button>
      <button class="btn ghost" data-act="logout">${t("out")}</button></div></section>
    <section class="card mt"><h3>${t("changePw")}</h3>
      <div class="grid-form two">
        <div><label>${t("curPw")}</label><input id="cpw" type="password" autocomplete="current-password"></div>
        <div><label>${t("newPw")}</label><input id="npw" type="password" autocomplete="new-password" placeholder="${t("pwMin")}"></div>
      </div>
      <div class="row mt"><button class="btn" data-act="changePassword">${t("save")}</button></div>
    </section>`;
}

async function changePassword() {
  await api("/profile/password", { method: "POST", body: { current: $("cpw").value, new: $("npw").value } });
  toast(t("pwChanged"));
  $("cpw").value = "";
  $("npw").value = "";
}

async function saveProfile() {
  state.user = await api("/profile", { method: "PATCH", body: {
    name: $("pn").value.trim(), goal: $("pg").value.trim(), weight: parseInt($("pw2").value, 10) || 0 } });
  toast(t("saved"));
  render();
}

async function notifView() {
  const rows = await api("/notifications");
  const unread = rows.some(n => !n.is_read);
  $("v").innerHTML = `<h1>${t("notif")}</h1>
    <p><button class="btn ghost sm" data-act="readAll" ${unread ? "" : "disabled"}>${t("markRead")}</button></p>
    <section class="card">${rows.length
      ? rows.map(n => `<div class="msg ${n.is_read ? "" : "un"}">${esc(n.message)} <span class="muted small">${n.date}</span></div>`).join("")
      : `<p class="muted">${t("nores")}</p>`}</section>`;
}

/* ================= админка ================= */
async function adminView() {
  if (state.user.role !== "admin") { $("v").innerHTML = `<p class="err">${t("deny")}</p>`; return; }
  const tabs = [["users", "users"], ["exs", "exs"], ["send", "sendNotif"], ["log", "log"]].map(([k, label]) =>
    `<button class="${state.adminTab === k ? "on" : ""}" data-act="adminTab" data-tab="${k}">${t(label)}</button>`).join("");
  const body = state.adminTab === "exs" ? await adminExercises()
    : state.adminTab === "send" ? await adminSend()
    : state.adminTab === "log" ? await adminLog() : await adminUsers();
  $("v").innerHTML = `<div class="ad-tabs">${tabs}</div>${body}`;
}

async function adminUsers() {
  const users = await api("/admin/users");
  const e = state.editId ? users.find(x => x.id === state.editId) || {} : {};
  return `<section class="card tw"><table>
    <tr><th>ID</th><th>${t("name")}</th><th>${t("email")}</th><th>${t("role")}</th><th></th></tr>
    ${users.map(u => `<tr><td>${u.id}</td><td>${esc(u.name)}</td><td>${esc(u.email)}</td>
      <td>${roleLabel(u.role)}</td>
      <td class="nowrap"><button class="btn ghost sm" data-act="editUser" data-id="${u.id}">${t("edit")}</button>
        <button class="btn danger sm" data-act="delUser" data-id="${u.id}">${t("del")}</button></td></tr>`).join("")}
    </table></section>
    <section class="card"><h3>${state.editId ? t("edit") : t("add")}</h3>
      <div class="grid-form">
        <div><label>${t("name")}</label><input id="un" value="${esc(e.name || "")}"></div>
        <div><label>${t("email")}</label><input id="ue" type="email" value="${esc(e.email || "")}"></div>
        <div><label>${t("pw")}</label><input id="up" type="password" autocomplete="new-password"
          placeholder="${state.editId ? t("pwKeep") : t("pwMin")}"></div>
        <div><label>${t("role")}</label><select id="ur">${["athlete", "trainer", "admin"].map(r =>
          `<option value="${r}" ${e.role === r ? "selected" : ""}>${roleLabel(r)}</option>`).join("")}</select></div>
        <div class="row"><button class="btn" data-act="saveUser">${t("save")}</button>
          ${state.editId ? `<button class="btn ghost" data-act="cancelEdit">${t("cancel")}</button>` : ""}</div>
      </div></section>`;
}

async function saveUser() {
  const body = { name: $("un").value.trim(), email: $("ue").value.trim(),
    role: $("ur").value, password: $("up").value || null };
  if (state.editId) await api("/admin/users/" + state.editId, { method: "PUT", body });
  else await api("/admin/users", { method: "POST", body });
  state.editId = null;
  toast(t("saved"));
  adminView();
}

async function delUser(id) {
  if (!confirm(t("confirmDel"))) return;
  await api("/admin/users/" + id, { method: "DELETE" });
  adminView();
}

async function adminExercises() {
  const ex = await api("/exercises");
  const e = state.exEditId ? ex.find(x => x.id === state.exEditId) || {} : {};
  const n = e.name || {};
  return `<section class="card tw"><table>
    <tr><th>ID</th><th>EN</th><th>RU</th><th>KK</th><th>${t("category")}</th><th>${t("muscle")}</th><th>CV</th><th></th></tr>
    ${ex.map(x => `<tr><td>${x.id}</td><td>${esc(x.name.en)}</td><td>${esc(x.name.ru)}</td><td>${esc(x.name.kk)}</td>
      <td>${esc(x.category)}</td><td>${esc(x.muscle_group)}</td>
      <td>${x.code ? `<span class="tag p">${esc(x.code)}</span>` : "—"}</td>
      <td class="nowrap"><button class="btn ghost sm" data-act="editEx" data-id="${x.id}">${t("edit")}</button>
        <button class="btn danger sm" data-act="delEx" data-id="${x.id}">${t("del")}</button></td></tr>`).join("")}
    </table></section>
    <section class="card"><h3>${state.exEditId ? t("editEx") : t("addEx")}</h3>
      <div class="grid-form three">
        <div><label>${t("nameEn")}</label><input id="xen" value="${esc(n.en || "")}"></div>
        <div><label>${t("nameRu")}</label><input id="xru" value="${esc(n.ru || "")}"></div>
        <div><label>${t("nameKk")}</label><input id="xkk" value="${esc(n.kk || "")}"></div>
        <div><label>${t("category")}</label><input id="xcat" value="${esc(e.category || "")}"></div>
        <div><label>${t("muscle")}</label><input id="xmus" value="${esc(e.muscle_group || "")}"></div>
        <div><label>${t("cvCode")}</label><select id="xcode">
          <option value="">${t("none")}</option>
          ${["squat", "pushup", "plank", "lunge"].map(c => `<option value="${c}" ${e.code === c ? "selected" : ""}>${c}</option>`).join("")}
        </select></div>
      </div>
      <div class="row mt"><button class="btn" data-act="saveEx">${t("save")}</button>
        ${state.exEditId ? `<button class="btn ghost" data-act="cancelExEdit">${t("cancel")}</button>` : ""}</div></section>`;
}

async function saveEx() {
  const body = {
    name_en: $("xen").value.trim(), name_ru: $("xru").value.trim(), name_kk: $("xkk").value.trim(),
    category: $("xcat").value.trim(), muscle_group: $("xmus").value.trim(), code: $("xcode").value || null,
  };
  if (state.exEditId) await api("/admin/exercises/" + state.exEditId, { method: "PUT", body });
  else await api("/admin/exercises", { method: "POST", body });
  state.exEditId = null;
  state.exercises = null;
  toast(t("saved"));
  adminView();
}

async function delEx(id) {
  if (!confirm(t("confirmDel"))) return;
  await api("/admin/exercises/" + id, { method: "DELETE" });
  state.exercises = null;
  adminView();
}

async function adminLog() {
  const rows = await api("/admin/audit");
  return `<section class="card tw"><table>
    <tr><th>${t("date")}</th><th>${t("name")}</th><th>${t("action")}</th><th>${t("target")}</th></tr>
    ${rows.map(r => `<tr><td class="nowrap">${r.date}</td><td>${esc(r.actor)}</td>
      <td>${esc(r.action)}</td><td>${esc(r.target)}</td></tr>`).join("")}
    </table></section>`;
}

async function adminSend() {
  const users = await api("/admin/users");
  return `<section class="card"><div class="grid-form send">
    <div><label>${t("to")}</label><select id="nuid"><option value="">${t("all")}</option>${users.map(u =>
      `<option value="${u.id}">${esc(u.name)} (${roleLabel(u.role)})</option>`).join("")}</select></div>
    <div><label>${t("msg")}</label><input id="nmsg" maxlength="500"></div>
    <button class="btn" data-act="sendNotif">${t("send")}</button>
  </div></section>`;
}

async function sendNotif() {
  const message = $("nmsg").value.trim();
  if (!message) return;
  const uid = $("nuid").value;
  const r = await api("/admin/notify", { method: "POST", body: { user_id: uid ? +uid : null, message } });
  toast(`${t("sent")}: ${r.sent}`);
  $("nmsg").value = "";
}

/* ================= связка событий ================= */
const VIEWS = {
  dash: dashView, analyze: analyzeView, coach: coachView, search: searchView, profile: profileView,
  plans: plansView, athletes: athletesView, messages: messagesView, notif: notifView, admin: adminView,
};

const ACTIONS = {
  lang: d => setLang(d.lang),
  theme: () => { THEME = THEME === "dark" ? "light" : "dark"; localStorage.setItem("aft_theme", THEME); render(); },
  go: d => go(d.view),
  login: () => doLogin(),
  register: () => doRegister(),
  quick: d => { $("le").value = d.email; $("lp").value = d.pw; doLogin(); },
  logout: () => logout(),
  pickEx: d => { if (CV) return; state.exId = +d.id; render(); },
  guideTab: d => {
    document.querySelectorAll(".gpanel").forEach(p => { p.hidden = p.dataset.panel !== d.tab; });
    document.querySelectorAll(".tabs-guide button").forEach(b => b.classList.toggle("on", b.dataset.tab === d.tab));
    if (d.tab === "demo") renderDemo(); else stopDemo();
  },
  startAnalysis: () => startAnalysis(),
  stopAnalysis: () => stopAnalysis(true),
  demoToggle: () => {
    state.demoOn = !state.demoOn;
    if ($("demoBtn")) $("demoBtn").textContent = state.demoOn ? t("demoPause") : t("demoPlay");
    renderDemo();
  },
  openEx: d => { state.exId = +d.id; go("analyze"); },
  startPlan: d => { state.exId = +d.id; go("analyze"); },
  planReq: async d => {
    await api("/requests", { method: "POST", body: { trainer_id: +d.coach, kind: "plan", exercise_id: +d.id, message: "" } });
    toast(t("planSent"));
  },
  openReq: d => { state.reqOpen = +d.id; refreshView(); },
  closeReq: () => { state.reqOpen = null; refreshView(); },
  sendReq: async d => {
    await api("/requests", { method: "POST", body: { trainer_id: +d.id, kind: "join", message: $("reqMsg")?.value.trim() || "" } });
    state.reqOpen = null;
    toast(t("requestSent"));
    refreshView();
  },
  respond: async d => {
    await api(`/requests/${d.id}/respond`, { method: "POST", body: { accept: d.accept === "1" } });
    toast(t("respondOk"));
    refreshView();
  },
  chatWith: d => { state.chatWith = +d.id; if (state.view === "athletes") go("messages"); else refreshView(); },
  sendMsg: () => sendMsg(),
  planFor: d => { state.planFor = +d.id; go("plans"); },
  createPlan: async () => {
    const title = $("pt").value.trim();
    if (!title) return toast(t("titleReq"), "err");
    if (!$("pa").value) return toast(t("pickAthleteFirst"), "err");
    await api("/plans", { method: "POST", body: {
      athlete_id: +$("pa").value, title, exercise_id: +$("pe").value, sets_reps: $("ps").value.trim() } });
    toast(t("planCreated"));
    refreshView();
  },
  delPlan: async d => {
    if (!confirm(t("confirmDel"))) return;
    await api("/plans/" + d.id, { method: "DELETE" });
    refreshView();
  },
  saveProfile: () => saveProfile(),
  changePassword: () => changePassword(),
  readAll: async () => { await api("/notifications/read", { method: "POST" }); notifView(); },
  adminTab: d => { state.adminTab = d.tab; state.editId = null; state.exEditId = null; adminView(); },
  editUser: d => { state.editId = +d.id; adminView(); },
  cancelEdit: () => { state.editId = null; adminView(); },
  saveUser: () => saveUser(),
  delUser: d => delUser(d.id),
  editEx: d => { state.exEditId = +d.id; adminView(); },
  cancelExEdit: () => { state.exEditId = null; adminView(); },
  saveEx: () => saveEx(),
  delEx: d => delEx(d.id),
  sendNotif: () => sendNotif(),
};

document.addEventListener("click", async e => {
  const el = e.target.closest("[data-act]");
  if (!el || el.disabled || !ACTIONS[el.dataset.act]) return;
  try { await ACTIONS[el.dataset.act](el.dataset); }
  catch (err) { toast(err.message, "err"); }
});

document.addEventListener("keydown", e => {
  const name = e.target.dataset?.enter;
  if (e.key === "Enter" && name && ACTIONS[name]) ACTIONS[name]();
});

document.addEventListener("input", e => {
  if (e.target.id !== "sq") return;
  state.searchQ = e.target.value;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => runSearch().catch(() => {}), 200);
});

boot();
