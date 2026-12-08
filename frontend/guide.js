
export const MUSCLE_NAME = {
  chest:      { en: "Chest",      ru: "Грудь",        kk: "Кеуде" },
  shoulders:  { en: "Shoulders",  ru: "Плечи",        kk: "Иық" },
  triceps:    { en: "Triceps",    ru: "Трицепс",      kk: "Үш басты" },
  abs:        { en: "Abs",        ru: "Пресс",        kk: "Пресс" },
  lowerback:  { en: "Lower back", ru: "Поясница",     kk: "Бел" },
  glutes:     { en: "Glutes",     ru: "Ягодицы",      kk: "Бөкселер" },
  quads:      { en: "Quads",      ru: "Квадрицепс",   kk: "Төрт басты" },
  hamstrings: { en: "Hamstrings", ru: "Бицепс бедра", kk: "Артқы сан" },
  calves:     { en: "Calves",     ru: "Икры",         kk: "Балтыр" },
};

const GUIDE = {
  squat: {
    primary: ["quads", "glutes"],
    secondary: ["hamstrings", "abs", "calves"],
    en: {
      purpose: "Builds leg and glute strength and mobility. The base of almost every lower-body program.",
      steps: ["Stand with feet shoulder-width apart, toes slightly out.",
              "Brace your core and push hips back and down, as if sitting onto a chair.",
              "Go down until thighs are about parallel to the floor, or as deep as your mobility allows.",
              "Drive through the whole foot and stand up, squeezing glutes at the top."],
      mistakes: ["Knees collapsing inward", "Heels lifting off the floor", "Rounding the lower back"],
    },
    ru: {
      purpose: "Развивает силу и подвижность ног и ягодиц. Основа почти любой программы для нижней части тела.",
      steps: ["Встаньте, ступни на ширине плеч, носки слегка развёрнуты.",
              "Напрягите корпус и отведите таз назад и вниз, как будто садитесь на стул.",
              "Опуститесь, пока бедра почти не параллельны полу, или насколько позволяет подвижность.",
              "Оттолкнитесь всей стопой и встаньте, в верхней точке сожмите ягодицы."],
      mistakes: ["Колени уходят внутрь", "Пятки отрываются от пола", "Округление поясницы"],
    },
    kk: {
      purpose: "Аяқ пен бөкселер күшін және икемділігін дамытады. Төменгі дене бағдарламасының негізі.",
      steps: ["Аяқты иық ені бойынша қойыңыз, шұрықтар сәл сыртқа бұрылсын.",
              "Денені тік ұстап, жамбасты артқа және төмен жылжытыңыз, орындыққа отырғандай.",
              "Сан бұлшықеті еденге шамамен параллель болғанша төмендеңіз, немесе қолыңыздан келгенше.",
              "Бүкіл табаныңызбен итеріп тұрыңыз, жоғарыда бөкселерді қысыңыз."],
      mistakes: ["Тізе ішке қарай кетеді", "Өкше еденнен көтеріледі", "Бел дөңестенеді"],
    },
  },
  pushup: {
    primary: ["chest", "triceps"],
    secondary: ["shoulders", "abs"],
    en: {
      purpose: "Trains chest, triceps and shoulders. A classic upper-body exercise that needs no equipment.",
      steps: ["Hands slightly wider than shoulders, directly under them.",
              "Body is a straight line from head to heels, core tight.",
              "Lower until your chest nearly touches the floor, elbows about 45° from the body.",
              "Press the floor away and return to start without sagging the lower back."],
      mistakes: ["Hips sagging toward the floor", "Elbows flaring out to 90°", "Head dropping forward"],
    },
    ru: {
      purpose: "Развивает грудь, трицепс и плечи. Классика верхней части тела, не требует оборудования.",
      steps: ["Руки чуть шире плеч, прямо под плечами.",
              "Тело — прямая линия от головы до пяток, корпус напряжён.",
              "Опускайтесь, локти идут под углом около 45° к корпусу, пока грудь почти не коснётся пола.",
              "Выжмите пол и вернитесь в исходное положение, не прогибая поясницу."],
      mistakes: ["Таз провисает к полу", "Локти разведены в стороны под 90°", "Голова опущена вниз"],
    },
    kk: {
      purpose: "Кеуде, үш басты және иық бұлшықеттерін дамытады. Жабдықсыз жоғарғы дене жаттығуы.",
      steps: ["Қолдар иық ұзындығынан сәл кеңірек, иықтың астында.",
              "Дене басынан табанына дейін түзу сызық болсын, корпус тартылған.",
              "Шынтақтар денеге шамамен 45° бұрыш жасап, кеуде еденге жақындағанша төмендеңіз.",
              "Еденді итеріп, белді бүгіп алмай, бастапқы қалыпқа оралыңыз."],
      mistakes: ["Жамбас салбырайды", "Шынтақтар 90° жанға шығады", "Бас төмен түседі"],
    },
  },
  plank: {
    primary: ["abs"],
    secondary: ["glutes", "shoulders", "lowerback"],
    en: {
      purpose: "Trains the deep core and posture, and protects the lower back.",
      steps: ["Forearms on the floor, elbows under shoulders.",
              "Body in one straight line from head to heels.",
              "Squeeze glutes and draw the belly button toward the spine.",
              "Breathe steadily and hold the position."],
      mistakes: ["Hips sagging toward the floor", "Hips too high, like a pike", "Holding your breath"],
    },
    ru: {
      purpose: "Укрепляет глубокие мышцы кора и осанку, защищает поясницу.",
      steps: ["Предплечья на полу, локти под плечами.",
              "Тело — прямая линия от головы до пяток.",
              "Напрягите ягодицы и подтяните пупок к позвоночнику.",
              "Дышите ровно и удерживайте позицию."],
      mistakes: ["Таз провисает к полу", "Таз слишком высоко, как горка", "Задержка дыхания"],
    },
    kk: {
      purpose: "Терең кор бұлшықеттерін және қалыпты нығайтады, белді қорғайды.",
      steps: ["Білектер едеңде, шынтақтар иық астында.",
              "Дене басынан өкшесіне дейін түзу сызық болсын.",
              "Бөкселерді қысып, кіндікті омыртқаға тартыңыз.",
              "Тыныс алуды бірқалыпты ұстап, позицияны сақтаңыз."],
      mistakes: ["Жамбас едеңге қарай салбырайды", "Жамбас тым жоғары, үшкір қалып", "Тыныс ұстау"],
    },
  },
  lunge: {
    primary: ["quads", "glutes"],
    secondary: ["hamstrings", "calves", "abs"],
    en: {
      purpose: "Strength for each leg separately, balance and glutes.",
      steps: ["Stand tall, feet hip-width apart.",
              "Step forward with one leg, keeping your torso upright.",
              "Lower until both knees are about 90°; the back knee hovers above the floor.",
              "Push through the front heel and return to start. Alternate legs."],
      mistakes: ["Front knee far past the toes", "Leaning the torso forward", "Pushing off the back leg"],
    },
    ru: {
      purpose: "Сила каждой ноги по отдельности, баланс и ягодицы.",
      steps: ["Встаньте прямо, ступни на ширине таза.",
              "Сделайте шаг вперёд одной ногой, корпус прямо.",
              "Опуститесь, пока обе колени не согнутся примерно на 90°; задняя колено над полом.",
              "Оттолкнитесь передней пяткой и вернитесь. Меняйте ногу."],
      mistakes: ["Передняя колено далеко вперёд за носок", "Наклон корпуса вперёд", "Толчок задней ногой вместо передней"],
    },
    kk: {
      purpose: "Әр аяқтың күші, тепе-теңдік және бөкселер.",
      steps: ["Тік тұрыңыз, аяқтар жамбас ені бойынша.",
              "Бір аяқпен алға қадам жасаңыз, дене тік.",
              "Екі тізе шамамен 90° бүгілгенше төмендеңіз; артқы тізе еденнен сәл жоғары.",
              "Алдыңғы өкшеңізбен итеріп, бастапқы қалыпқа оралыңыз. Аяқ ауыстырыңыз."],
      mistakes: ["Алдыңғы тізе аяқ ұшынан асып кетеді", "Дене алға еңкейеді", "Артқы аяқпен итеру"],
    },
  },
};

export function getGuide(code, lang) {
  const g = GUIDE[code];
  if (!g) return null;
  const l = g[lang] ? lang : "en";
  return { ...g[l], primary: g.primary, secondary: g.secondary };
}
