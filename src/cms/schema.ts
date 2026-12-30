import type { EntryType, Field } from "./fields";

const title: Field = { name: "title", label: "Title", kind: "text", required: true };
const links: Field = {
  name: "links", label: "Links", kind: "items", itemName: "link", help: "The first one becomes the main button.",
  fields: [{ name: "label", label: "Button text", kind: "text", required: true }, { name: "href", label: "Address", kind: "url", required: true }],
};
const button: readonly Field[] = [
  { name: "linkLabel", label: "Button text", kind: "text", help: "Leave empty for no button." },
  { name: "linkHref", label: "Button address", kind: "url" },
];

/** Everything the studio can edit. A new kind of content is a new entry here, not a new screen. */
export const TYPES: readonly EntryType[] = [
  {
    id: "project", name: "Projects", one: "project", about: "Code on the Work page, creative work on the Creative page, and one page for each.", addressed: "/work/", addTo: "start",
    fields: [
      title,
      { name: "kind", label: "What it is", kind: "text", required: true, help: "One line, shown under the title." },
      { name: "year", label: "Year", kind: "text" },
      { name: "disciplines", label: "Categories", kind: "refs", to: "category", help: "The first one decides where it stands. Code categories are on the Work page, creative ones on the Creative page." },
      { name: "featured", label: "Show on the home page", kind: "toggle" },
      { name: "shots", label: "Images", kind: "images", help: "The first one is the cover. Give a picture a name, a description or a link and it gets its own button." },
      { name: "videos", label: "Videos", kind: "videos", help: "MP4, up to 50 MB each." },
      { name: "brands", label: "Brands", kind: "refs", to: "brand", help: "Their logos appear on the project page." },
      { name: "summary", label: "Summary", kind: "long", required: true },
      { name: "question", label: "The question it started with", kind: "long" },
      { name: "did", label: "What I did", kind: "lines", help: "One point per line." },
      { name: "outcome", label: "Where it got to", kind: "long" },
      { name: "story", label: "The full story", kind: "items", itemName: "part", help: "Optional. Each part has its own title, such as The brief or How I wrote it.", fields: [title, { name: "text", label: "Text", kind: "markdown", required: true }] },
      { name: "stack", label: "Made with", kind: "lines", help: "One tool or skill per line." },
      links,
    ],
  },
  {
    id: "post", name: "Blog posts", one: "post", oneLanguage: true, about: "Everything on the Blog page: newsletter issues, articles and research, in Arabic or English.", addressed: "/pov/", addTo: "start",
    fields: [
      title,
      { name: "titleEn", label: "Title in English", kind: "text", help: "Shown under Arabic posts in the list." },
      { name: "lang", label: "Language", kind: "select", options: [{ value: "ar", label: "Arabic" }, { value: "en", label: "English" }] },
      { name: "shelf", label: "Blog section", kind: "ref", to: "shelf", help: "Where it stands on the Blog page. Add or rename sections under Blog sections." },
      { name: "number", label: "Issue number", kind: "number", help: "Only for newsletter issues." },
      { name: "topic", label: "Topic", kind: "text" },
      { name: "excerpt", label: "Short introduction", kind: "long", required: true },
      { name: "image", label: "Cover image", kind: "image" },
      { name: "body", label: "Text", kind: "markdown", required: true },
      { name: "file", label: "Paper or case study as a PDF", kind: "file", help: "Adds a button that opens it." },
      { name: "paperLink", label: "Or a link to it", kind: "url" },
      { name: "elsewhere", label: "Published on another site", kind: "url", help: "The card opens this address instead of a page here." },
      { name: "question", label: "Closing question", kind: "long" },
      { name: "sources", label: "Sources", kind: "items", itemName: "source", fields: [{ name: "title", label: "Title", kind: "text", required: true }, { name: "url", label: "Address", kind: "url", required: true }, { name: "note", label: "Note", kind: "text" }] },
    ],
  },
  {
    id: "shelf", name: "Blog sections", one: "blog section", about: "The parts of the Blog page, in this order. Unpublish a section to hide it. Deleting one keeps its posts.", addTo: "end",
    fields: [
      title,
      { name: "text", label: "What it’s about", kind: "long", help: "One or two lines under the title." },
      { name: "icon", label: "Icon", kind: "select", options: [["book", "Book"], ["letter", "Letter"], ["coffee", "Coffee"], ["heart", "Heart"], ["camera", "Camera"], ["bolt", "Lightning"], ["chip", "Chip"], ["laptop", "Laptop"], ["robots", "Robots"], ["brain", "Brain"], ["megaphone", "Megaphone"], ["target", "Target"], ["storyboard", "Storyboard"], ["search", "Magnifier"], ["graph", "Graph"], ["page", "Page"], ["star", "Star"], ["gem", "Gem"], ["boat", "Boat"], ["pencil", "Pencil"]].map(([value, label]) => ({ value: value!, label: label! })) },
      { name: "newsletter", label: "Collect the newsletter issues here", kind: "toggle", help: "Posts with an issue number." },
    ],
  },
  {
    id: "service", name: "Services", one: "service", about: "What people can hire you for, on the Work with me page.", addTo: "end",
    fields: [
      title,
      { name: "kind", label: "What it is", kind: "select", options: [{ value: "service", label: "Service: you do the work" }, { value: "advice", label: "Consultation: you help them do it" }] },
      { name: "icon", label: "Icon", kind: "select", options: [["target", "Target"], ["pencil", "Pencil"], ["tag", "Price tag"], ["search", "Magnifier"], ["clapper", "Clapperboard"], ["robots", "Robots"], ["laptop", "Laptop"], ["bars", "Chart"], ["megaphone", "Megaphone"], ["wand", "Wand"], ["eye", "Eye"], ["chat", "Conversation"], ["camera", "Camera"], ["palette", "Palette"], ["dallah", "Coffee pot"], ["star", "Star"]].map(([value, label]) => ({ value: value!, label: label! })) },
      { name: "text", label: "In one or two sentences", kind: "long", required: true },
      { name: "includes", label: "What they get", kind: "lines", help: "One point per line." },
      { name: "proof", label: "Projects that show it", kind: "refs", to: "project", help: "Shown as links. Drafts stay hidden." },
    ],
  },
  {
    id: "page", name: "Pages", one: "page", about: "Titles, introductions and the menu. New pages are built from sections.", addressed: "/",
    fields: [
      title,
      { name: "intro", label: "Introduction", kind: "markdown" },
      { name: "menuLabel", label: "Name in the menu", kind: "text" },
      { name: "inMenu", label: "Show in the menu", kind: "toggle" },
      { name: "description", label: "Description for search engines", kind: "long" },
    ],
  },
  {
    id: "section", name: "Sections", one: "section", about: "Blocks you can add to any page.",
    fields: [
      { name: "page", label: "Page", kind: "ref", to: "page", required: true },
      { name: "title", label: "Title", kind: "text" },
      { name: "layout", label: "Layout", kind: "select", options: [{ value: "text", label: "Text" }, { value: "image-left", label: "Image on the left" }, { value: "image-right", label: "Image on the right" }, { value: "gallery", label: "Gallery" }, { value: "quote", label: "Large quote" }] },
      { name: "body", label: "Text", kind: "markdown" },
      { name: "images", label: "Images", kind: "images" },
      ...button,
    ],
  },
  { id: "photo", name: "Photos", one: "photo", about: "Your contact sheet on the Creative page.", addTo: "start", fields: [title, { name: "image", label: "Photo", kind: "image", required: true }] },
  {
    id: "role", name: "Experience", one: "role", about: "The timeline on the About page.",
    fields: [title, { name: "place", label: "Where", kind: "text", required: true }, { name: "when", label: "When", kind: "text" }, { name: "brand", label: "Brand", kind: "ref", to: "brand", help: "Adds the logo." }, { name: "did", label: "What you did", kind: "long" }],
  },
  { id: "education", name: "Education", one: "course", about: "Degrees and courses in progress, on the About page.", addTo: "start", fields: [title, { name: "place", label: "Where", kind: "text" }, { name: "when", label: "When", kind: "text" }] },
  {
    id: "certificate", name: "Certifications", one: "certificate", about: "The levels on the About page’s river map. Add an image or a link so people can check them.", addTo: "start",
    fields: [
      title,
      { name: "issuer", label: "Issued by", kind: "text" },
      { name: "when", label: "Date", kind: "text", help: "Month and year, such as December 2026. It decides the place on the map. Without a year it becomes a side quest." },
      { name: "line", label: "One playful line", kind: "text", help: "What you would tell a friend about it." },
      { name: "topic", label: "Topic", kind: "select", options: [{ value: "ai", label: "AI" }, { value: "data", label: "Data" }, { value: "marketing", label: "Marketing" }, { value: "creative", label: "Creative" }, { value: "engineering", label: "Engineering" }] },
      { name: "brand", label: "Logo", kind: "ref", to: "brand", help: "Logos are added once, under Brands and logos." },
      { name: "image", label: "Picture of the certificate", kind: "image" },
      { name: "href", label: "Link to check it", kind: "url" },
    ],
  },
  { id: "brand", name: "Brands and logos", one: "brand", about: "The moving logo strip, the timeline and project pages.", fields: [{ ...title, label: "Name" }, { name: "logo", label: "Logo", kind: "image" }, { name: "href", label: "Website", kind: "url" }, { name: "offStrip", label: "Keep off the moving strip", kind: "toggle", help: "For schools and projects: the strip is for names you worked with." }] },
  { id: "interest", name: "Life and hobbies", one: "interest", about: "The Life page.", fields: [title, { name: "story", label: "Story", kind: "long", required: true }, { name: "image", label: "Image", kind: "image" }, ...button] },
  {
    id: "tool", name: "Tools and skills", one: "paper", about: "The papers on the Tools page.",
    fields: [title, { name: "paper", label: "Paper", kind: "select", options: [{ value: "lined", label: "Lined" }, { value: "kraft", label: "Kraft" }, { value: "grid", label: "Grid" }, { value: "sticky", label: "Sticky note" }, { value: "news", label: "Newsprint" }] }, { name: "tools", label: "Tools", kind: "lines", help: "One per line." }],
  },
  { id: "category", name: "Project categories", one: "category", about: "The parts of the Work and Creative pages, in this order.", addTo: "end", fields: [{ ...title, label: "Name" }, { name: "place", label: "Page", kind: "select", options: [{ value: "work", label: "Work (code and GitHub)" }, { value: "creative", label: "Creative" }] }, { name: "text", label: "What it’s about", kind: "long", help: "One or two lines under the title." }, { name: "image", label: "Picture for this part", kind: "image", help: "Shown on the Creative page." }] },
  {
    id: "hotspot", name: "Home scene", one: "object", about: "What each object by the Nile says and opens.", fixed: true,
    fields: [
      { name: "label", label: "Name under the viewfinder", kind: "text", required: true },
      { ...title, label: "Title of the note" },
      { name: "href", label: "Opens", kind: "url", required: true },
      { name: "peek", label: "Lines in the note", kind: "items", itemName: "line", fields: [{ name: "title", label: "Text", kind: "text", required: true }, { name: "note", label: "Small text", kind: "text" }, { name: "href", label: "Address", kind: "url", required: true }, { name: "image", label: "Image", kind: "image" }] },
    ],
  },
  {
    id: "settings", name: "Site details", one: "details", about: "Your name, links, and the words on the home page and footer.", single: true,
    fields: [
      { name: "name", label: "Name", kind: "text", required: true },
      { name: "jobTitle", label: "Job title", kind: "text", help: "Read by search engines." },
      { name: "email", label: "Email", kind: "text", required: true, asIs: true },
      { name: "booking", label: "Booking link", kind: "url", help: "Your Calendly page. Empty hides the Book a call buttons." },
      { name: "location", label: "Location", kind: "text" },
      { name: "now", label: "What you’re doing now", kind: "long" },
      { name: "languages", label: "Languages", kind: "long" },
      { name: "tagline", label: "Tagline", kind: "text" },
      { name: "homeIntro", label: "Home page introduction", kind: "long", help: "For screen readers and search engines." },
      { name: "storyTitle", label: "Home story title", kind: "text" },
      { name: "story", label: "Home story", kind: "markdown" },
      { name: "footerLine", label: "Footer headline", kind: "text" },
      { name: "steps", label: "How working with you goes", kind: "items", itemName: "step", help: "The numbered steps on the Work with me page.", fields: [title, { name: "text", label: "Text", kind: "long", required: true }] },
      { name: "newsletterTitle", label: "Newsletter sign-up title", kind: "text" },
      { name: "newsletterText", label: "Newsletter sign-up text", kind: "long" },
      { name: "newsletterLink", label: "Newsletter sign-up link", kind: "url", help: "Your Brevo form. Empty hides the newsletter box and the menu link." },
      { name: "linkedin", label: "LinkedIn", kind: "url" },
      { name: "github", label: "GitHub", kind: "url" },
      { name: "instagram", label: "Instagram", kind: "url" },
      { name: "blog", label: "Blog", kind: "url" },
    ],
  },
];

export function typeOf(id: string): EntryType {
  const type = TYPES.find((t) => t.id === id);
  if (!type) throw new Error(`Unknown entry type: ${id}`);
  return type;
}
