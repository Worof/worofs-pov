import { describe, expect, it } from "vitest";
import { decide, everyStep, holds, lastDue, local, mapOf, moment, nextAt, openHours, problemsOf, rehearse, webAddress, type Step } from "@/domain/automation";
import { advance, runDue, type Change, type Run, type World } from "@/server/run-automations";

const steps: Step[] = [
  { id: "hi", type: "email", subject: "Hi {{name|friend}}", body: "About [this]({{post.link}})", lang: "en" },
  { id: "ear", type: "listen", event: "clicked", n: 2, unit: "days", yes: [{ id: "fan", type: "tag", tag: "Fan" }], no: [{ id: "nap", type: "wait", n: 1, unit: "days" }, { id: "again", type: "email", subject: "Again", body: "x" }] },
  { id: "tell", type: "notify", text: "{{email}} is through" },
];
const person = { id: "p", token: "t", email: "mona@example.com", name: "Mona", tags: [] as string[], page: "/pov/x", created_at: "2026-01-01T00:00:00Z", status: "active" };
const at = (s: string) => new Date(s);

describe("the calendar in Cairo", () => {
  it("knows summer time", () => {
    expect(moment(2026, 12, 24, 9, 0).toISOString()).toBe("2026-12-24T07:00:00.000Z");
    expect(moment(2026, 7, 1, 9, 0).toISOString()).toBe("2026-07-01T06:00:00.000Z");
    expect(local(at("2026-12-24T22:30:00Z"))).toMatchObject({ d: 25, h: 0, min: 30, day: 5 });
  });
  it("finds the next time and weekday, never now", () => {
    expect(nextAt(at("2026-12-24T07:00:00Z"), "09:00").toISOString()).toBe("2026-12-25T07:00:00.000Z");
    expect(local(nextAt(at("2026-12-24T07:00:00Z"), "10:30", "0"))).toMatchObject({ day: 0, h: 10, min: 30, d: 27 });
  });
  it("keeps emails inside the chosen hours and days", () => {
    const o = { from: "09:00", to: "21:00", off: ["5"] };
    const noon = moment(2026, 12, 24, 12, 0);
    expect(openHours(noon, o)).toEqual(noon);
    expect(openHours(moment(2026, 12, 24, 23, 0), o)).toEqual(moment(2026, 12, 26, 9, 0)); // Friday is off
    expect(openHours(moment(2026, 12, 23, 6, 0), o)).toEqual(moment(2026, 12, 23, 9, 0));
    expect(openHours(noon, {})).toEqual(noon);
    expect(openHours(noon, { from: "20:00", to: "02:00" })).toEqual(moment(2026, 12, 24, 20, 0));
    expect(openHours(moment(2026, 12, 25, 12, 0), { off: ["5"] })).toEqual(moment(2026, 12, 26, 0, 0));
  });
  it("knows when a clock trigger was last due", () => {
    const now = moment(2026, 12, 24, 12, 0), long = at("2020-01-01");
    expect(lastDue({ type: "repeat", every: "week", day: "1", time: "10:00" }, now, long)).toEqual(moment(2026, 12, 21, 10, 0));
    expect(lastDue({ type: "repeat", every: "month", date: 31, time: "10:00" }, now, long)).toEqual(moment(2026, 11, 30, 10, 0));
    expect(lastDue({ type: "date", at: "2026-12-24T11:00" }, now, long)).toEqual(moment(2026, 12, 24, 11, 0));
    expect(lastDue({ type: "date", at: "2026-12-24T13:00" }, now, long)).toBeNull();
    expect(lastDue({ type: "repeat", every: "day", time: "10:00" }, now, moment(2026, 12, 24, 11, 0))).toBeNull(); // turned on after it
  });
});

describe("the map", () => {
  it("joins both branches to what comes after", () => {
    const map = mapOf(steps);
    expect(map.get("ear")).toMatchObject({ yes: "fan", no: "nap", next: "tell" });
    expect([map.get("fan")!.next, map.get("again")!.next, map.get("tell")!.next]).toEqual(["tell", "tell", null]);
    expect(everyStep(steps).map((s) => s.id)).toEqual(["hi", "ear", "fan", "nap", "again", "tell"]);
  });
  it("answers conditions", () => {
    const m = { person: { ...person, tags: ["vip"] }, facts: { opened: true, clicked: false, received: 4, read: 2 }, now: at("2026-02-01") };
    const is = (what: string, value = "", yes = "yes") => holds({ what, value, is: yes } as never, m);
    expect([is("tag", "VIP"), is("page", "/pov"), is("email", "@example"), is("named"), is("age", "30"), is("reads", "50"), is("received", "4"), is("opened")]).toEqual(Array(8).fill(true));
    expect([is("clicked"), is("age", "60"), is("reads", "51"), is("tag", "vip", "no"), is("page", "")]).toEqual(Array(5).fill(false));
  });
  it("splits by chance", () => {
    const place = mapOf([{ id: "s", type: "split", percent: 30, yes: [{ id: "a", type: "end" }], no: [] }]).get("s")!;
    const go = (chance: number) => decide(place, { person, facts: { opened: false, clicked: false, received: 0, read: 0 }, now: new Date(), options: {}, chance });
    expect([go(0.29), go(0.3)]).toMatchObject([{ outcome: "yes", to: "a" }, { outcome: "no", to: null }]);
  });
  it("says what is missing, and refuses private addresses", () => {
    const p = problemsOf({ trigger: { type: "tagged" }, steps: [{ id: "l", type: "listen" }, { id: "w", type: "webhook", url: "http://x.co" }] }, () => []);
    expect([...p.keys()].sort()).toEqual(["l", "trigger", "w"]);
    expect(problemsOf({ trigger: { type: "date", at: "2020-01-01T10:00" }, steps }, () => []).get("trigger")).toHaveLength(1);
    expect(problemsOf({ trigger: { type: "date", at: "2999-01-01T10:00" }, steps }, () => []).size).toBe(0);
    expect(["https://hooks.example.com/a", "https://localhost", "https://127.0.0.1/", "https://[::1]/", "https://db.internal", "https://a@b.com", "http://a.com"].map(webAddress)).toEqual([true, false, false, false, false, false, false]);
  });
});

describe("a rehearsal", () => {
  const start = moment(2026, 12, 24, 10, 0);
  it("shows both endings with their dates", () => {
    const walk = (clicks: boolean) => rehearse({ steps, options: {} }, person, { opens: clicks, clicks, chance: 0 }, start);
    expect(walk(true).map((s) => `${s.step.id}:${s.outcome}`)).toEqual(["hi:done", "ear:yes", "fan:done", "tell:done"]);
    const quiet = walk(false);
    expect(quiet.map((s) => s.step.id)).toEqual(["hi", "ear", "nap", "again", "tell"]);
    expect(quiet.at(-1)!.at).toEqual(moment(2026, 12, 27, 10, 0));
  });
});

describe("running", () => {
  function world(answer: (to: string) => object = () => ({ ok: true })) {
    const moves: [string | null, Change][] = [], mails: { to: string; subject: string; html: string }[] = [], state = { now: moment(2026, 12, 24, 10, 0), delivery: "sending" };
    const w: World = {
      stage: { clocks: async () => [], fire: async () => 0, claim: async () => [], email: async () => ({ id: "d1", status: state.delivery }), emailed: async (_d, s) => { state.delivery = s; }, move: async (_r, from, c) => { moves.push([from, c]); return true; } },
      mail: { state: async () => ({ ready: true }), send: async (m) => { mails.push(m); return answer(m.to) as never; } },
      owner: { name: "W", email: "me@example.com" }, now: () => state.now, chance: () => 0, post: async () => "sent",
    };
    return { w, moves, mails, state };
  }
  const run = (over: Partial<Run> = {}): Run => ({ id: "r", automation: "a", name: "Welcome", step: "hi", context: { post: { title: "T", slug: "t" } }, steps, options: {}, person, facts: { opened: false, clicked: false, received: 0, read: 0 }, ...over });

  it("sends, then listens, and remembers since when", async () => {
    const { w, moves, mails } = world();
    await advance(run(), w);
    expect(mails.map((m) => m.subject)).toEqual(["Hi Mona"]);
    expect(moves[0]).toMatchObject(["hi", { step: "ear", outcome: "sent" }]);
    expect(moves[1]).toMatchObject(["ear", { due: moment(2026, 12, 26, 10, 0).toISOString(), context: { waiting: "ear", since: moment(2026, 12, 24, 10, 0).toISOString() } }]);
  });
  it("takes the click at once, tags, and tells the owner", async () => {
    const { w, moves, mails } = world();
    await advance(run({ step: "ear", context: { waiting: "ear", since: "2026-12-24T08:00:00Z" }, facts: { opened: true, clicked: true, received: 1, read: 1 } }), w);
    expect(moves.map(([from, c]) => [from, c.outcome, c.tag, c.end])).toEqual([["ear", "yes", undefined, undefined], ["fan", "done", "Fan", undefined], ["tell", "sent", undefined, true]]);
    expect(moves[0]![1].context).toEqual({});
    expect(mails).toMatchObject([{ to: "me@example.com", subject: "[Welcome] mona@example.com is through" }]);
  });
  it("goes on listening if it is woken by an opening, and gives up when time is over", async () => {
    const early = world();
    await advance(run({ step: "ear", context: { waiting: "ear", since: "2026-12-23T08:00:00Z" }, facts: { opened: true, clicked: false, received: 1, read: 1 } }), early.w);
    expect(early.moves).toMatchObject([["ear", { due: "2026-12-25T08:00:00.000Z" }]]);
    const late = world();
    await advance(run({ step: "ear", context: { waiting: "ear", since: "2026-12-22T08:00:00Z" } }), late.w);
    expect(late.moves[0]).toMatchObject(["ear", { outcome: "no", step: "nap" }]);
  });
  it("doesn't send an email twice after a crash", async () => {
    const { w, mails, state } = world();
    state.delivery = "sent";
    await advance(run({ step: "hi", steps: [steps[0]!] }), w);
    expect(mails).toHaveLength(0);
  });
  it("waits at a limit, stops at a dead address, and minds a deleted step", async () => {
    const limit = world(() => ({ ok: false, why: "limit", message: "Tomorrow" }));
    expect(await advance(run(), limit.w)).toBe("halt");
    expect(limit.moves).toMatchObject([["hi", { reason: "Tomorrow", due: moment(2026, 12, 24, 11, 0).toISOString() }]]);
    const dead = world(() => ({ ok: false, why: "address", message: "No" }));
    await advance(run(), dead.w);
    expect(dead.moves).toMatchObject([["hi", { end: true, as: "stopped" }]]);
    const gone = world();
    await advance(run({ step: "old" }), gone.w);
    expect(gone.moves).toMatchObject([["old", { end: true, reason: "Its step was removed" }]]);
  });
  it("fires a clock trigger once for each time it was due", async () => {
    const { w } = world(), fired: string[] = [];
    let last: string | null = null;
    w.stage.clocks = async () => [{ id: "c", trigger: { type: "repeat", every: "day", time: "09:00" }, turned_on_at: "2026-01-01", last_fired: last }];
    w.stage.fire = async (_a, m, today) => { fired.push(`${m} ${today}`); last = m; return 1; };
    await runDue(w); await runDue(w);
    expect(fired).toEqual(["2026-12-24T07:00:00.000Z 2026-12-24"]);
  });
});
