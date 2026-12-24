import type { Sprite } from "@/components/ui/sprites";
import type { Automation, Step } from "@/domain/automation";
import { copyStep } from "./tree";

type Draft = Pick<Automation, "name" | "trigger" | "steps" | "options">;
const day = { from: "09:00", to: "21:00", off: [] };
const mail = (subject: string, body: string, preheader = ""): Step => ({ id: "x", type: "email", lang: "ar", format: "text", subject, preheader, body });
const wait = (n: number, unit: Step["unit"] = "days"): Step => ({ id: "x", type: "wait", n, unit });
const listen = (event: "opened" | "clicked", n: number, yes: Step[], no: Step[]): Step => ({ id: "x", type: "listen", event, n, unit: "days", yes, no });
const tag = (t: string): Step => ({ id: "x", type: "tag", tag: t });

export interface Template extends Draft { about: string; icon: Sprite }
/** Places to start. The words are drafts to be rewritten. */
export const TEMPLATES: readonly Template[] = [
  { name: "Welcome", about: "Greets new subscribers, waits for them to open, and tries once more if they didn’t.", icon: "heart", trigger: { type: "subscribed" }, options: day, steps: [
    mail("أهلًا {{name|بيك}}، نورت", "مبسوطة إنك هنا.\n\nكل عدد من النشرة بياخد فكرة واحدة من بين التسويق والـ AI والهندسة، وبيسيبك بحاجة تجربها بنفسك.\n\nلو عايز تبدأ من حاجة، [ابدأ من هنا](/pov).", "فكرة واحدة في كل عدد"),
    listen("opened", 3, [tag("reader"), wait(2), mail("سؤال صغير ليك", "إيه أكتر حاجة عايز تفهمها دلوقتي: التسويق، الـ AI، ولا الهندسة؟\n\nرد على الإيميل ده وقولي. بقرا كل الردود.")], [mail("يمكن الإيميل الأول فاتك", "بعتلك ترحيب من كام يوم. لو لسه مهتم، [دي أحسن بداية](/pov).")]),
  ] },
  { name: "New post", about: "Emails everyone when you publish on the blog.", icon: "book", trigger: { type: "post" }, options: day, steps: [mail("جديد على المدونة: {{post.title}}", "{{post.excerpt}}\n\n[اقرا المقال]({{post.link}})")] },
  { name: "Second chance", about: "Sends a reminder to people who didn’t open an issue.", icon: "bell", trigger: { type: "unopened", days: 3, time: "10:00" }, options: { ...day, again: true }, steps: [mail("لو العدد الأخير فاتك", "عارفة إن الـ inbox زحمة. العدد الأخير لسه موجود [على الموقع](/newsletter)، وقرايته بتاخد خمس دقايق.")] },
  { name: "Win them back", about: "Asks quiet readers if they still want to hear from you, and lets go of those who don’t answer.", icon: "moon", trigger: { type: "quiet", days: 60, time: "10:00" }, options: day, steps: [
    mail("لسه عايز النشرة؟", "بقالك فترة مافتحتش الأعداد، وده عادي.\n\nلو لسه عايزها، [اضغط هنا](/newsletter) وهتفضل معانا. لو لأ، مش هبعتلك تاني."),
    listen("clicked", 10, [tag("back")], [{ id: "x", type: "unsubscribe" }]),
  ] },
  { name: "Curious about my work", about: "When someone clicks through to your projects, tags them and tells you.", icon: "pointer", trigger: { type: "clicked", url: "/work" }, options: day, steps: [tag("interested"), { id: "x", type: "notify", text: "{{name}} ({{email}}) clicked through to your projects." }] },
  { name: "A year together", about: "A thank-you on the day they joined.", icon: "star", trigger: { type: "anniversary", time: "11:00" }, options: day, steps: [mail("سنة مع بعض", "النهارده بقالك سنة معانا في النشرة. شكرًا إنك لسه بتقرا.")] },
  { name: "Two versions", about: "Tries two welcome subjects and tags each group, so you can compare.", icon: "dice", trigger: { type: "subscribed" }, options: day, steps: [{ id: "x", type: "split", percent: 50, yes: [tag("welcome a"), mail("أهلًا، نورت", "مبسوطة إنك هنا.")], no: [tag("welcome b"), mail("ابدأ من هنا", "مبسوطة إنك هنا.")] }] },
  { name: "Tell me who joined", about: "An email to you for each new subscriber.", icon: "me", trigger: { type: "subscribed" }, options: {}, steps: [{ id: "x", type: "notify", text: "New subscriber: {{email}}" }] },
  { name: "Say goodbye", about: "Tells you when someone leaves.", icon: "ghost", trigger: { type: "unsubscribed" }, options: {}, steps: [{ id: "x", type: "notify", text: "{{email}} unsubscribed." }] },
  { name: "", about: "Start with an empty page.", icon: "pencil", trigger: { type: "subscribed" }, options: day, steps: [] },
];
export const fromTemplate = ({ name, trigger, options, steps }: Template): Draft => ({ name: name || "My automation", trigger, options, steps: steps.map(copyStep) });
