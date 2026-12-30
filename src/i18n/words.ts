import type { Lang } from "./lang";

/** "1 project", "3 projects"; in Arabic: مشروع، مشروعان، ٣ مشاريع، ١١ مشروعًا. */
const some = (n: number, one: string, two: string, few: string, many: string) => (n === 1 ? one : n === 2 ? two : n % 100 >= 3 && n % 100 <= 10 ? `${n} ${few}` : `${n} ${many}`);

const en = {
  // Around every page
  skip: "Skip to content", home: "Worof’s POV, home", sound: "Sound", soundOn: "Sound is on", soundOff: "Sound is off", menu: "Menu", close: "Close", main: "Main",
  toDay: "Switch to day", toNight: "Switch to night", otherLanguage: "عربي", otherLanguageHint: "Read the site in Arabic", newsletter: "Newsletter",
  lostTitle: "Out of frame", lostText: "There’s nothing at this address. The river is this way.", lostGo: "Back to the Nile",
  // Home
  scene: "Worof by the Nile, with her things around her",
  painting: "Worof in a sage hijab and black coat, sitting by the Nile with a coffee, her laptop, camera and sketchbook beside her",
  allFound: "All found!", pressStart: "Press start", pressStartHint: "Press start: turn the sound on and see the rest of the page", openPage: "Open this page",
  myStory: "Read my story", startWith: "Start with these",
  allCoding: (n: number) => (n === 1 ? "See the coding project" : `See all ${n} coding projects`), allCreative: (n: number) => (n === 1 ? "See the creative one" : `See all ${n} creative ones`),
  hireTitle: "What can we make together?", hireText: "A brand, a page, a film, an agent, or an hour of straight answers.", hireGo: "See how I can help",
  names: "Names I’ve worked with", photosAndScreens: "Photos and screens", newsletterNamed: "Worof’s POV, the newsletter", newsletterIn: "In Egyptian Arabic, with sources.", allIssues: "All issues", issue: (n: number) => `Issue ${n}`,
  // About
  portrait: "Illustration of Worof in a sage hijab and dark coat, holding a coffee", howIGotHere: "How I got here", stillLearning: "Still learning", writeToMe: "Write to me", seeWork: "See the work",
  // Certificates
  topics: { ai: "AI", data: "Data", marketing: "Marketing", creative: "Creative", engineering: "Engineering" },
  certifications: "Certifications",
  certificatesText: (levels: number, side: number) => `It has been a long way, and I am still trying. ${levels} ${levels === 1 ? "level" : "levels"} so far${side ? `, ${side} ${side === 1 ? "side quest" : "side quests"}` : ""}, and one boat that hasn’t sunk yet.`,
  lightUp: "Light up certifications in", all: "All", dropAnchor: "Drop anchor", sail: "Sail the whole way", certificateMap: "Certificates, from the first to the latest",
  level: (n: number) => `Level ${n}`, cleared: (n: number) => `Level ${n} cleared`, loading: (n: number) => `Level ${n}, loading`, stillLoading: (n: number) => `Level ${n}: still loading`,
  sideQuest: "Side quest", sideCleared: "Side quest cleared", sideText: "Side quests: I lost the date and kept the skill.",
  verify: "Verify it", verifyNamed: (t: string) => `Verify: ${t}`, fullSize: "See it full size", certificateNamed: (t: string) => `See the certificate: ${t}`,
  stillTrying: "Still trying", again: "Good. Same here.", unfinished: "This level isn’t finished yet. Neither am I. Continue?", yes: "Yes", no: "No (never worked)", back: "Back", next: "Next",
  // Work and Creative
  showIn: "Show projects in", everything: "Everything", shown: (n: number) => `${n} ${n === 1 ? "project" : "projects"} shown`, moreGroup: "More",
  fullStory: "The full story", seePieces: (n: number) => `See all ${n} pieces`, seeLive: "See it live", onThisPage: "On this page",
  photographs: "Photographs", lens: "Through my lens", lensText: "This isn’t client work. It’s an eye for a frame, a mood, a moment worth keeping. Pick a frame to focus.", moreInstagram: "More on Instagram",
  whatIDid: "What I did", whereItGot: "Where it got to", madeWith: "Made with", moreProjects: "More projects", previous: "Previous", following: "Next",
  wantOne: "Want something like this?", wantOneText: "Tell me what you’re working on. I’ll answer with questions first.", workWithMe: "Work with me",
  // Services
  services: "What I can make for you", advice: "When you need a second head", adviceText: "You keep the work in your hands. I bring the questions, the plan and an honest opinion.", youGet: "What you get", seeIt: "See it in", ask: "Ask about this", steps: "How it goes",
  contactTitle: "Not sure which one it is?", contactText: "Most people aren’t. Write what’s bothering you in two lines and I’ll tell you what I think it needs, even if it isn’t me.", copyEmail: "Copy my email", copied: "Copied!", onLinkedin: "Message me on LinkedIn", book: "Book a 30-minute call",
  subject: (t: string) => `About: ${t}`,
  // Blog
  blogSections: "Blog sections", emptyShelf: "Nothing on this shelf yet.", morePosts: "More posts", posts: "Posts", loose: "Loose pages", on: (host: string) => `On ${host}`,
};

export type Words = typeof en;

const ar: Words = {
  skip: "انتقل إلى المحتوى", home: "Worof’s POV، الرئيسية", sound: "الصوت", soundOn: "الصوت يعمل", soundOff: "الصوت مغلق", menu: "القائمة", close: "إغلاق", main: "القائمة الرئيسية",
  toDay: "بدّل إلى النهار", toNight: "بدّل إلى الليل", otherLanguage: "English", otherLanguageHint: "اقرأ الموقع بالإنجليزية", newsletter: "النشرة",
  lostTitle: "خارج الكادر", lostText: "لا يوجد شيء في هذا العنوان. النهر من هنا.", lostGo: "عودة إلى النيل",
  scene: "وروف على النيل وحولها أشياؤها",
  painting: "وروف بحجاب أخضر هادئ ومعطف أسود، جالسة على النيل بفنجان قهوة، وبجانبها اللابتوب والكاميرا ودفتر الرسم",
  allFound: "وجدتها كلها!", pressStart: "ابدأ اللعب", pressStartHint: "ابدأ: شغّل الصوت وشاهد بقية الصفحة", openPage: "افتح الصفحة",
  myStory: "اقرأ حكايتي", startWith: "ابدأ من هنا",
  allCoding: (n) => `شاهد ${some(n, "المشروع البرمجي", "المشروعين البرمجيين", "مشاريع برمجية", "مشروعًا برمجيًا")}`, allCreative: (n) => `شاهد ${some(n, "العمل الإبداعي", "العملين الإبداعيين", "أعمال إبداعية", "عملًا إبداعيًا")}`,
  hireTitle: "ماذا نصنع معًا؟", hireText: "علامة تجارية، أو صفحة، أو فيلم، أو وكيل ذكي، أو ساعة من الإجابات الصريحة.", hireGo: "كيف أساعدك",
  names: "أسماء عملتُ معها", photosAndScreens: "صور وشاشات", newsletterNamed: "نشرة Worof’s POV", newsletterIn: "بالعامية المصرية، ومعها المصادر.", allIssues: "كل الأعداد", issue: (n) => `العدد ${n}`,
  portrait: "رسم لوروف بحجاب أخضر هادئ ومعطف داكن وفي يدها قهوة", howIGotHere: "كيف وصلتُ إلى هنا", stillLearning: "ما زلتُ أتعلم", writeToMe: "راسلني", seeWork: "شاهد الأعمال",
  topics: { ai: "الذكاء الاصطناعي", data: "البيانات", marketing: "التسويق", creative: "الإبداع", engineering: "الهندسة" },
  certifications: "الشهادات",
  certificatesText: (levels, side) => `كان الطريق طويلًا، وما زلتُ أحاول. ${some(levels, "مرحلة واحدة", "مرحلتان", "مراحل", "مرحلة")} حتى الآن${side ? `، و${some(side, "مهمة جانبية", "مهمتان جانبيتان", "مهام جانبية", "مهمة جانبية")}` : ""}، ومركب واحد لم يغرق بعد.`,
  lightUp: "أضئ شهادات", all: "الكل", dropAnchor: "أنزِل المرساة", sail: "أبحِر الطريق كله", certificateMap: "الشهادات من الأولى إلى الأحدث",
  level: (n) => `المرحلة ${n}`, cleared: (n) => `اجتزتُ المرحلة ${n}`, loading: (n) => `المرحلة ${n}، قيد التحميل`, stillLoading: (n) => `المرحلة ${n}: ما زالت تُحمَّل`,
  sideQuest: "مهمة جانبية", sideCleared: "اجتزتُ المهمة الجانبية", sideText: "مهام جانبية: ضاع التاريخ وبقيت المهارة.",
  verify: "تحقَّق منها", verifyNamed: (t) => `تحقَّق من: ${t}`, fullSize: "شاهدها بالحجم الكامل", certificateNamed: (t) => `شاهد شهادة: ${t}`,
  stillTrying: "ما زلتُ أحاول", again: "جميل. وأنا أيضًا.", unfinished: "هذه المرحلة لم تنتهِ بعد، ولا أنا. نُكمل؟", yes: "نعم", no: "لا (لم تنفع يومًا)", back: "السابق", next: "التالي",
  showIn: "اعرض مشاريع", everything: "الكل", shown: (n) => `المعروض: ${some(n, "مشروع واحد", "مشروعان", "مشاريع", "مشروعًا")}`, moreGroup: "المزيد",
  fullStory: "الحكاية كاملة", seePieces: (n) => `شاهد ${some(n, "العمل", "العملين", "أعمال", "عملًا")}`, seeLive: "شاهده", onThisPage: "في هذه الصفحة",
  photographs: "صور", lens: "من عدستي", lensText: "هذا ليس عملًا لعميل. إنها عين تبحث عن كادر، أو مزاج، أو لحظة تستحق أن تبقى. اختر صورة لتركّز عليها.", moreInstagram: "المزيد على إنستجرام",
  whatIDid: "ما قمتُ به", whereItGot: "إلى أين وصل", madeWith: "صُنع بـ", moreProjects: "مشاريع أخرى", previous: "السابق", following: "التالي",
  wantOne: "تريد شيئًا كهذا؟", wantOneText: "احكِ لي عمّا تعمل عليه، وسأردّ بالأسئلة أولًا.", workWithMe: "اعمل معي",
  services: "ما أصنعه لك", advice: "حين تحتاج إلى عقل ثانٍ", adviceText: "يبقى العمل بين يديك، وأحضر أنا الأسئلة والخطة والرأي الصريح.", youGet: "ما ستحصل عليه", seeIt: "شاهده في", ask: "اسأل عن هذه الخدمة", steps: "كيف نعمل",
  contactTitle: "لا تعرف أيّها يناسبك؟", contactText: "معظم الناس كذلك. اكتب ما يشغلك في سطرين، وسأخبرك بما أظن أنه يحتاج إليه، حتى لو لم أكن أنا.", copyEmail: "انسخ بريدي", copied: "نُسخ!", onLinkedin: "راسلني على لينكدإن", book: "احجز مكالمة 30 دقيقة",
  subject: (t) => `بخصوص: ${t}`,
  blogSections: "أقسام المدونة", emptyShelf: "هذا الرف فارغ حتى الآن.", morePosts: "مقالات أخرى", posts: "المقالات", loose: "أوراق متفرقة", on: (host) => `على ${host}`,
};

const WORDS: Record<Lang, Words> = { en, ar };
export const words = (lang: Lang): Words => WORDS[lang];
