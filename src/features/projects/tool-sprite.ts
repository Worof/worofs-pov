import type { Sprite } from "@/components/ui/sprites";

/** The first match wins, so narrower names come before wider ones. A new tool is a new line. */
const MATCHES: readonly [RegExp, Sprite][] = [
  [/banana/i, "banana"], [/notebook ?lm/i, "notebook"], [/deep research/i, "telescope"], [/chat ?gpt/i, "chat"],
  [/claude code/i, "laptop"], [/claude design/i, "pens"], [/claude docs/i, "papers"], [/claude slides/i, "easel"], [/claude artifacts/i, "crate"], [/claude projects/i, "folder"], [/claude skills/i, "badge"], [/claude in chrome/i, "window"], [/claude/i, "sun"],
  [/multi.?agent|وكلاء/i, "robots"], [/\brag\b|retrieval/i, "book"], [/llm|language model|لغوي/i, "brain"], [/langgraph/i, "graph"], [/langchain/i, "chain"], [/crew/i, "crew"], [/autogen|chatbot/i, "bots"], [/faiss|vector/i, "finddots"], [/hugging/i, "hug"], [/llama/i, "llama"], [/pytorch|torch/i, "flame"], [/tensorflow/i, "cubes"], [/keras|neural/i, "layers"],
  [/python/i, "snake"], [/pandas/i, "panda"], [/numpy/i, "grid"], [/scikit|sklearn/i, "scatter"], [/matplotlib|plot/i, "linechart"], [/seaborn/i, "heatmap"], [/cluster|تجميع/i, "clusters"], [/\brfm|segment/i, "coins"], [/bayes|statist|mix model|بايز/i, "bell"],
  [/typescript/i, "keycap"], [/javascript|react|css|html/i, "braces"], [/next\.?js/i, "next"], [/fastapi|\bapi/i, "bolt"], [/streamlit/i, "wave"], [/gradio/i, "sliders"], [/supabase|sql|database|postgres/i, "database"], [/^c$|c\+\+|arduino|hardware/i, "chip"], [/git/i, "branch"], [/aws|cloud|sagemaker|azure/i, "cloud"],
  [/gulf|dialect|خليج/i, "dallah"], [/arabic|عرب/i, "ain"], [/english|french|german|إنجليزي/i, "latin"], [/storyboard|القصص المصورة/i, "storyboard"], [/copywrit|كتاب/i, "pencil"], [/script|سكريبت/i, "clapper"], [/ux|ui\b|figma/i, "pointer"], [/voice|brand|العلامة/i, "megaphone"],
  [/google ads|\bads\b/i, "tag"], [/analytics/i, "bars"], [/ahrefs|backlink|link/i, "link"], [/semrush/i, "target"], [/frog/i, "frog"], [/surfer/i, "surf"], [/\bseo\b|search|سيو/i, "search"], [/meta|business|linkedin/i, "briefcase"], [/wordpress|blog|website|ووردبريس/i, "page"], [/mail|newsletter/i, "letter"],
  [/ai (image|video)|generat|midjourney|صور وفيديو/i, "wand"], [/canva|design|photoshop|illustrator/i, "palette"], [/photo|lightroom|التصوير/i, "camera"], [/capcut|edit|premiere/i, "scissors"], [/direction|visual|الفنية/i, "eye"], [/video|film/i, "clapper"],
];

/** The picture for a tool. One the list doesn't know gets a collectible instead of a blank. */
export function toolSprite(tool: string): Sprite {
  const known = MATCHES.find(([re]) => re.test(tool))?.[1];
  return known ?? (["gem", "star"] as const)[[...tool].reduce((n, c) => n + c.charCodeAt(0), 0) % 2]!;
}
