import type { Lang } from "./lang";

/**
 * Every small text of the site, as plain sentences, so each one can be rewritten in the studio.
 * {n} is a number, {t} a title, {host} a website, and {levels} and {side} are the counts below them.
 * A key with .one and .many has a form for each number; Arabic also has .two and .few.
 */
const EN = {
  "Header and footer": {
    skip: "Skip to content", home: "Worof’s POV, home", sound: "Sound", soundOn: "Sound is on", soundOff: "Sound is off", playClip: "Play", pauseClip: "Pause", menu: "Menu", close: "Close", main: "Main",
    toDay: "Switch to day", toNight: "Switch to night", otherLanguage: "عربي", otherLanguageShort: "عربي", otherLanguageHint: "Read the site in Arabic",
  },
  "Page not found": { lostTitle: "Out of frame", lostText: "There’s nothing at this address. The river is this way.", lostGo: "Back to the Nile" },
  Home: {
    scene: "Worof by the Nile, with her things around her",
    painting: "Worof in a sage hijab and black coat, sitting by the Nile with a coffee, her laptop, camera and sketchbook beside her",
    allFound: "All found!", pressStartHint: "Press start: turn the sound on and see the rest of the page", openPage: "Open this page",
    workWithMe: "Work with me", myStory: "Read my story", startWith: "Start with these",
    "allCoding.one": "See the coding project", "allCoding.many": "See all {n} coding projects", "allCreative.one": "See the creative one", "allCreative.many": "See all {n} creative ones",
    hireTitle: "What can we make together?", hireText: "One person for the market, the system and the words.", hireGo: "See how I can help",
    names: "Names I’ve worked with", photosAndScreens: "Photos and screens", newsletterNamed: "Worof’s POV, the newsletter", newsletterIn: "In Egyptian Arabic, with sources.", allIssues: "All issues", issue: "Issue {n}",
  },
  About: { portrait: "Illustration of Worof in a sage hijab and dark coat, holding a coffee", howIGotHere: "How I got here", stillLearning: "Still learning", writeToMe: "Write to me", seeWork: "See the work" },
  Certificates: {
    certifications: "Certifications", certificatesText: "It has been a long way, and I am still trying. {levels} so far{side}, and one boat that hasn’t sunk yet.",
    "levels.one": "{n} level", "levels.many": "{n} levels", "sides.one": ", {n} side quest", "sides.many": ", {n} side quests",
    "topics.ai": "AI", "topics.data": "Data", "topics.marketing": "Marketing", "topics.creative": "Creative", "topics.engineering": "Engineering",
    lightUp: "Light up certifications in", all: "All", dropAnchor: "Drop anchor", sail: "Sail the whole way", certificateMap: "Certificates, from the first to the latest",
    level: "Level {n}", cleared: "Level {n} cleared", loading: "Level {n}, loading", stillLoading: "Level {n}: still loading",
    sideQuest: "Side quest", sideCleared: "Side quest cleared", sideText: "Side quests: I lost the date and kept the skill.",
    verify: "Verify it", verifyNamed: "Verify: {t}", fullSize: "See it full size", certificateNamed: "See the certificate: {t}",
    stillTrying: "Still trying", again: "Good. Same here.", unfinished: "This level isn’t finished yet. Neither am I. Continue?", yes: "Yes", no: "No (never worked)", back: "Back", next: "Next",
  },
  "Work, Creative and project pages": {
    showIn: "Show projects in", everything: "Everything", "shown.one": "{n} project shown", "shown.many": "{n} projects shown", moreGroup: "More",
    fullStory: "The full story", "seePieces.one": "See the piece", "seePieces.many": "See all {n} pieces", seeLive: "See it live", onThisPage: "On this page",
    photographs: "Photographs", lens: "Through my lens", lensText: "This isn’t client work. It’s an eye for a frame, a mood, a moment worth keeping. Pick a frame to focus.", moreInstagram: "More on Instagram",
    whatIDid: "What I did", whereItGot: "Where it got to", madeWith: "Made with", slides: "Swipe through it", moreProjects: "More projects", previous: "Previous", following: "Next",
    wantOne: "Want something like this?", wantOneText: "Tell me what you’re working on. I’ll answer with questions first.",
  },
  "Work with me": {
    services: "What I do, and how", how: "How I do it", youGet: "What you get", seeIt: "See it in", ask: "Ask about this", steps: "How it goes",
    contactTitle: "Not sure which one it is?", contactText: "Most people aren’t. Write what’s bothering you in two lines and I’ll tell you what I think it needs, even if it isn’t me.", copyEmail: "Copy my email", copied: "Copied!", onLinkedin: "Message me on LinkedIn", book: "Book a 45-minute call",
    subject: "About: {t}",
  },
  "Message pop-up": { writeText: "Two lines are enough. Tell me what you’re working on, or what’s bothering you.", yourName: "Your name", yourEmail: "Your email", yourMessage: "Your message", send: "Send", sending: "Sending…", writePromise: "I use your email only to answer you.", sentTitle: "It’s on its way", sentText: "Thank you. I read every message myself, and I’ll answer to the email you left.", sendFailed: "It didn’t send. Try again, or write to" },
  Gallery: {
    galleryHint: "Scroll or drag to walk. Click a picture to look closer, and try the cat, the lamps and the boats.", galleryGame: "Things to try", taskDone: "done", petCat: "Pet the cat", sendBoat: "Send off a felucca", turnLamp: "Switch a lamp", lookThree: "Look closer at three pictures", reachEnd: "Walk to the end", galleryWalk: "Walk", galleryList: "List", lookCloser: "Look closer", stepBack: "Step back", seeStory: "See the story",
    galleryPlace: "Your place on the walk", galleryNext: "Next picture", galleryBefore: "Previous picture", goGallery: "Take the walk",
  },
  Assistant: {
    askPlaceholder: "Ask, or tell it your idea", askSend: "Send", askThinking: "Looking through my work…", askNew: "Start again", askYou: "You",
    askSmall: "This is an assistant, not me. It can get things wrong, so check with me on anything important.", askGoogle: "Google’s Gemini writes the answers, so keep private details out.",
    askFailed: "That didn’t go through. Try once more, or write to me instead.", askTooMany: "That’s a lot of questions in one minute. Give it a moment, or write to me instead.",
    draftTitle: "Your email to me", draftText: "Change anything you like. It’s only sent when you press Send.", draftAbout: "Subject",
    plainNear: "This is the closest of her work:", plainTell: "Probably, and if she can’t she’ll say so. Tell me what it is in a line or two: who it’s for, and what’s in the way right now.", plainServices: "This is what she can do for you, in her own words:", plainHiring: "Start with these, then her experience:", plainMore: "See more", plainCall: "You can choose a time that suits you. The call is 45 minutes.",
    plainWrite: "Of course. Write it here and it goes straight to her inbox.", plainDraft: "I put it in an email to her. Check it, change what you like, then send it.",
    plainMoney: "I can’t quote a price for her. She agrees on the scope, the time and the price in writing before anything starts. Tell her what you need and she’ll answer.",
    plainUnknown: "I don’t know that one, and I’d rather not guess. You can ask her directly.", plainIdea: "Thank you for explaining it. The closest of her services is {t}.", plainIdeaOpen: "Thank you for explaining it. She reads every message herself and answers with questions first.",
  },
  Blog: { blogSections: "Blog sections", emptyShelf: "Nothing on this shelf yet.", morePosts: "More posts", posts: "Posts", loose: "Loose pages", on: "On {host}", subscribe: "Subscribe" },
  "Inside a post": { postAsk: "A question for you", postReply: "Continue on LinkedIn", postSources: "Sources and further reading", postPaper: "Open the paper", postPart: "That was one part of it. The rest is on {host}.", postFull: "Read the full blog", postAll: "All posts", postJoin: "Get the next issue", postJoinText: "One idea from between marketing, AI and engineering, and something to try with it." },
} as const;

type Texts = typeof EN;
type EnglishKey = { [G in keyof Texts]: keyof Texts[G] }[keyof Texts];
type Base = EnglishKey extends infer K ? (K extends `${infer B}.many` ? B : never) : never;
type ArabicKey = EnglishKey | `${Base}.two` | `${Base}.few`;

const AR: Record<ArabicKey, string> = {
  skip: "انتقل إلى المحتوى", home: "Worof’s POV، الرئيسية", sound: "الصوت", soundOn: "الصوت يعمل", soundOff: "الصوت مغلق", playClip: "تشغيل", pauseClip: "إيقاف", menu: "القائمة", close: "إغلاق", main: "القائمة الرئيسية",
  toDay: "بدّل إلى النهار", toNight: "بدّل إلى الليل", otherLanguage: "English", otherLanguageShort: "EN", otherLanguageHint: "اقرأ الموقع بالإنجليزية",
  lostTitle: "خارج الكادر", lostText: "لا يوجد شيء في هذا العنوان. النهر من هنا.", lostGo: "عودة إلى النيل",
  scene: "وروف على النيل وحولها أشياؤها",
  painting: "وروف بحجاب أخضر هادئ ومعطف أسود، جالسة على النيل بفنجان قهوة، وبجانبها اللابتوب والكاميرا ودفتر الرسم",
  allFound: "وجدتها كلها!", pressStartHint: "ابدأ: شغّل الصوت وشاهد بقية الصفحة", openPage: "افتح الصفحة",
  workWithMe: "اعمل معي", myStory: "اقرأ حكايتي", startWith: "ابدأ من هنا",
  "allCoding.one": "شاهد المشروع البرمجي", "allCoding.two": "شاهد المشروعين البرمجيين", "allCoding.few": "شاهد {n} مشاريع برمجية", "allCoding.many": "شاهد {n} مشروعًا برمجيًا",
  "allCreative.one": "شاهد العمل الإبداعي", "allCreative.two": "شاهد العملين الإبداعيين", "allCreative.few": "شاهد {n} أعمال إبداعية", "allCreative.many": "شاهد {n} عملًا إبداعيًا",
  hireTitle: "ماذا نصنع معًا؟", hireText: "شخص واحد للسوق والنظام والكلمات.", hireGo: "كيف أساعدك",
  names: "أسماء عملتُ معها", photosAndScreens: "صور وشاشات", newsletterNamed: "نشرة Worof’s POV", newsletterIn: "بالعامية المصرية، ومعها المصادر.", allIssues: "كل الأعداد", issue: "العدد {n}",
  portrait: "رسم لوروف بحجاب أخضر هادئ ومعطف داكن وفي يدها قهوة", howIGotHere: "كيف وصلتُ إلى هنا", stillLearning: "ما زلتُ أتعلم", writeToMe: "راسلني", seeWork: "شاهد الأعمال",
  certifications: "الشهادات", certificatesText: "كان الطريق طويلًا، وما زلتُ أحاول. {levels} حتى الآن{side}، ومركب واحد لم يغرق بعد.",
  "levels.one": "مرحلة واحدة", "levels.two": "مرحلتان", "levels.few": "{n} مراحل", "levels.many": "{n} مرحلة",
  "sides.one": "، ومهمة جانبية", "sides.two": "، ومهمتان جانبيتان", "sides.few": "، و{n} مهام جانبية", "sides.many": "، و{n} مهمة جانبية",
  "topics.ai": "الذكاء الاصطناعي", "topics.data": "البيانات", "topics.marketing": "التسويق", "topics.creative": "الإبداع", "topics.engineering": "الهندسة",
  lightUp: "أضئ شهادات", all: "الكل", dropAnchor: "أنزِل المرساة", sail: "أبحِر الطريق كله", certificateMap: "الشهادات من الأولى إلى الأحدث",
  level: "المرحلة {n}", cleared: "اجتزتُ المرحلة {n}", loading: "المرحلة {n}، قيد التحميل", stillLoading: "المرحلة {n}: ما زالت تُحمَّل",
  sideQuest: "مهمة جانبية", sideCleared: "اجتزتُ المهمة الجانبية", sideText: "مهام جانبية: ضاع التاريخ وبقيت المهارة.",
  verify: "تحقَّق منها", verifyNamed: "تحقَّق من: {t}", fullSize: "شاهدها بالحجم الكامل", certificateNamed: "شاهد شهادة: {t}",
  stillTrying: "ما زلتُ أحاول", again: "جميل. وأنا أيضًا.", unfinished: "هذه المرحلة لم تنتهِ بعد، ولا أنا. نُكمل؟", yes: "نعم", no: "لا (لم تنفع يومًا)", back: "السابق", next: "التالي",
  showIn: "اعرض مشاريع", everything: "الكل", "shown.one": "المعروض: مشروع واحد", "shown.two": "المعروض: مشروعان", "shown.few": "المعروض: {n} مشاريع", "shown.many": "المعروض: {n} مشروعًا", moreGroup: "المزيد",
  fullStory: "الحكاية كاملة", "seePieces.one": "شاهد العمل", "seePieces.two": "شاهد العملين", "seePieces.few": "شاهد {n} أعمال", "seePieces.many": "شاهد {n} عملًا", seeLive: "شاهده", onThisPage: "في هذه الصفحة",
  photographs: "صور", lens: "من عدستي", lensText: "هذا ليس عملًا لعميل. إنها عين تبحث عن كادر، أو مزاج، أو لحظة تستحق أن تبقى. اختر صورة لتركّز عليها.", moreInstagram: "المزيد على إنستجرام",
  whatIDid: "ما قمتُ به", whereItGot: "إلى أين وصل", madeWith: "صُنع بـ", slides: "قلّب الصفحات", moreProjects: "مشاريع أخرى", previous: "السابق", following: "التالي",
  wantOne: "تريد شيئًا كهذا؟", wantOneText: "احكِ لي عمّا تعمل عليه، وسأردّ بالأسئلة أولًا.",
  services: "ماذا أفعل، وكيف", how: "كيف أفعل ذلك", youGet: "ما ستحصل عليه", seeIt: "شاهده في", ask: "اسأل عن هذه الخدمة", steps: "كيف نعمل",
  contactTitle: "لا تعرف أيّها يناسبك؟", contactText: "معظم الناس كذلك. اكتب ما يشغلك في سطرين، وسأخبرك بما أظن أنه يحتاج إليه، حتى لو لم أكن أنا.", copyEmail: "انسخ بريدي", copied: "نُسخ!", onLinkedin: "راسلني على لينكدإن", book: "احجز مكالمة 45 دقيقة",
  subject: "بخصوص: {t}",
  writeText: "سطران يكفيان. احكِ لي عمّا تعمل عليه، أو عمّا يشغلك.", yourName: "اسمك", yourEmail: "بريدك الإلكتروني", yourMessage: "رسالتك", send: "أرسل", sending: "جارٍ الإرسال…", writePromise: "أستخدم بريدك للرد عليك فقط.", sentTitle: "رسالتك في الطريق", sentText: "شكرًا لك. أقرأ كل رسالة بنفسي، وسأردّ على البريد الذي تركته.", sendFailed: "لم تُرسَل. حاول مرة أخرى، أو اكتب إلى",
  galleryHint: "مرّر أو اسحب لتمشي. اضغط على أي صورة لتقترب، وجرّب القطة والمصابيح والمراكب.", galleryGame: "أشياء تجرّبها", taskDone: "تم", petCat: "ربّت على القطة", sendBoat: "أطلق فلوكة", turnLamp: "شغّل مصباحًا أو أطفئه", lookThree: "اقترب من ثلاث صور", reachEnd: "امشِ حتى النهاية", galleryWalk: "تمشية", galleryList: "قائمة", lookCloser: "اقترب", stepBack: "ارجع خطوة", seeStory: "شاهد الحكاية",
  galleryPlace: "مكانك على الكورنيش", galleryNext: "الصورة التالية", galleryBefore: "الصورة السابقة", goGallery: "ابدأ التمشية",
  askPlaceholder: "اسأل، أو احكِ له فكرتك", askSend: "أرسل", askThinking: "يبحث في أعمالي…", askNew: "ابدأ من جديد", askYou: "أنت",
  askSmall: "هذا مساعد، ولستُ أنا. قد يخطئ، فاسألني عن أي أمر مهم.", askGoogle: "الإجابات يكتبها Gemini من جوجل، فلا تكتب تفاصيل خاصة.",
  askFailed: "لم تصل رسالتك. حاول مرة أخرى، أو راسلني.", askTooMany: "أسئلة كثيرة في دقيقة واحدة. انتظر قليلًا، أو راسلني.",
  draftTitle: "رسالتك إليّ", draftText: "غيّر ما تشاء. لن تُرسَل إلا عندما تضغط على أرسل.", draftAbout: "الموضوع",
  plainNear: "هذا أقرب ما في أعمالها:", plainTell: "غالبًا نعم، وإن لم تستطع فستقول لك. احكِ لي عنها في سطر أو سطرين: لمن هي، وما الذي يعطّلها الآن؟", plainServices: "هذا ما يمكنها أن تقدمه لك، بكلماتها:", plainHiring: "ابدأ بهذه المشاريع، ثم خبرتها:", plainMore: "شاهد المزيد", plainCall: "يمكنك اختيار الموعد الذي يناسبك. مدة المكالمة 45 دقيقة.",
  plainWrite: "بالتأكيد. اكتب رسالتك هنا وستصل إلى بريدها مباشرة.", plainDraft: "وضعتُ كلامك في رسالة إليها. راجعها، وغيّر ما تشاء، ثم أرسلها.",
  plainMoney: "لا أستطيع أن أحدد سعرًا نيابة عنها. هي تتفق على المطلوب والوقت والسعر كتابةً قبل أن يبدأ أي شيء. أخبرها بما تحتاج إليه وستردّ عليك.",
  plainUnknown: "لا أعرف إجابة هذا السؤال، ولا أحب أن أخمّن. يمكنك أن تسألها مباشرة.", plainIdea: "شكرًا على الشرح. أقرب خدماتها إلى ما تصفه: {t}.", plainIdeaOpen: "شكرًا على الشرح. هي تقرأ كل رسالة بنفسها، وتردّ بالأسئلة أولًا.",
  blogSections: "أقسام المدونة", emptyShelf: "هذا الرف فارغ حتى الآن.", morePosts: "مقالات أخرى", posts: "المقالات", loose: "أوراق متفرقة", on: "على {host}", subscribe: "اشترك",
  postAsk: "سؤال ليك", postReply: "نكمّل على LinkedIn", postSources: "مصادر وقراءة أكتر", postPaper: "اقرأ الورقة", postPart: "ده كان جزء منها. الباقي على {host}.", postFull: "اقرأ المدونة كاملة", postAll: "كل المدونة", postJoin: "العدد الجاي يوصلك", postJoinText: "فكرة واحدة من بين التسويق والـ AI والهندسة، وحاجة تجربها بنفسك.",
};

export type TextKey = ArabicKey;
/** What Worof rewrote, by key. Anything missing keeps the text above. */
export type Rewrites = Readonly<Partial<Record<string, string>>>;
export const TEXT: Record<Lang, Readonly<Record<string, string>>> = { en: Object.assign({}, ...Object.values(EN)), ar: AR };

const base = (key: string) => key.replace(/\.(one|two|few|many)$/, "");
const FORMS = ["one", "two", "few", "many"];
/** The same texts as rows for the studio: each with its English and Arabic boxes. */
export const TEXT_GROUPS = Object.entries(EN).map(([name, texts]) => ({
  name,
  rows: [...new Set(Object.keys(texts).map(base))].map((id) => {
    const keys = (lang: Lang) => (`${id}.many` in TEXT[lang] ? FORMS.map((f) => `${id}.${f}`).filter((k) => k in TEXT[lang]) : [id]);
    return { id, en: keys("en"), ar: keys("ar") };
  }),
}));
export const FORM_NAMES: Record<string, string> = { one: "for 1", two: "for 2", few: "for 3 to 10", many: "for more" };

export type PluralBase = Base;
export type PlainKey = EnglishKey;
