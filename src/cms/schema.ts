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

const choices = (all: readonly (readonly [string, string])[]) => all.map(([value, label]) => ({ value, label }));
const menuLinks: readonly Field[] = [
  { name: "label", label: "Words", kind: "text", required: true },
  { name: "href", label: "Address", kind: "url", required: true, help: "A page here, such as /about, or a full address. /newsletter opens your sign-up form." },
];
const colors = (when: string, suffix: string): readonly Field[] => [
  { name: `page${suffix}`, label: `${when}: background`, kind: "color" },
  { name: `text${suffix}`, label: `${when}: text and lines`, kind: "color" },
  { name: `soft${suffix}`, label: `${when}: small text`, kind: "color" },
  { name: `coral${suffix}`, label: `${when}: buttons and highlights`, kind: "color" },
  { name: `accent${suffix}`, label: `${when}: coloured words`, kind: "color" },
  { name: `raise${suffix}`, label: `${when}: cards and white buttons`, kind: "color" },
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
      { name: "slides", label: "Carousel", kind: "images", asIs: true, help: "Slides to swipe through, such as a LinkedIn carousel. Upload its PDF and every page becomes a slide, or upload the images." },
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
      { name: "slides", label: "Carousel", kind: "images", asIs: true, help: "Slides to swipe through, such as a LinkedIn carousel. Upload its PDF and every page becomes a slide, or upload the images." },
      { name: "file", label: "Paper or case study as a PDF", kind: "file", help: "Adds a button that opens it." },
      { name: "paperLink", label: "Or a link to it", kind: "url" },
      { name: "elsewhere", label: "Published on another site", kind: "url", help: "Put a part of it in Text. The page ends with a button that opens the full piece at this address." },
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
      { name: "kind", label: "What it is", kind: "select", options: [{ value: "service", label: "Service: you do the work" }, { value: "advice", label: "Consultation: the button books a call" }] },
      { name: "icon", label: "Icon", kind: "select", options: [["target", "Target"], ["pencil", "Pencil"], ["tag", "Price tag"], ["search", "Magnifier"], ["clapper", "Clapperboard"], ["robots", "Robots"], ["laptop", "Laptop"], ["bars", "Chart"], ["megaphone", "Megaphone"], ["wand", "Wand"], ["eye", "Eye"], ["brain", "Brain"], ["chat", "Conversation"], ["camera", "Camera"], ["palette", "Palette"], ["dallah", "Coffee pot"], ["star", "Star"]].map(([value, label]) => ({ value: value!, label: label! })) },
      { name: "text", label: "In one or two sentences", kind: "long", required: true },
      { name: "how", label: "How you do it", kind: "items", itemName: "step", help: "Drag a step to move it. Three or four are enough.", fields: [{ name: "title", label: "Step", kind: "text", required: true }, { name: "text", label: "In your words", kind: "long" }] },
      { name: "includes", label: "What they get", kind: "lines", help: "Optional. One point per line." },
      { name: "proof", label: "Projects that show it", kind: "refs", to: "project", help: "Shown as links. Drafts stay hidden." },
    ],
  },
  {
    id: "page", name: "Pages", one: "page", about: "Every page: its words, and the order of its parts. New pages are built from sections.", design: true, addressed: "/",
    fields: [
      title,
      { name: "intro", label: "Introduction", kind: "markdown" },
      { name: "parts", label: "Parts of the page", kind: "parts" },
      { name: "icon", label: "Picture beside the title", kind: "select", options: choices([["", "The page’s own"], ["none", "None"], ["flag", "Flag"], ["laptop", "Laptop"], ["camera", "Camera"], ["coffee", "Coffee"], ["pencil", "Pencil"], ["briefcase", "Briefcase"], ["book", "Book"], ["letter", "Letter"], ["heart", "Heart"], ["star", "Star"], ["gem", "Gem"], ["boat", "Boat"], ["megaphone", "Megaphone"], ["robots", "Robots"], ["brain", "Brain"], ["wand", "Wand"]]) },
      { name: "image", label: "Another picture instead of your drawing", kind: "image", help: "About page only." },
      { name: "menuLabel", label: "Short name", kind: "text", help: "For the browser tab. To put a page in the menu, add it under Header." },
      { name: "description", label: "Description for search engines", kind: "long" },
    ],
  },
  {
    id: "section", name: "Sections", one: "section", about: "Blocks you can add to any page.", design: true,
    fields: [
      { name: "page", label: "Page", kind: "ref", to: "page", required: true },
      { name: "title", label: "Title", kind: "text" },
      { name: "layout", label: "Layout", kind: "select", options: [{ value: "text", label: "Text" }, { value: "image-left", label: "Image on the left" }, { value: "image-right", label: "Image on the right" }, { value: "gallery", label: "Gallery" }, { value: "quote", label: "Large quote" }] },
      { name: "body", label: "Text", kind: "markdown" },
      { name: "images", label: "Images", kind: "images" },
      { name: "videos", label: "Moving picture", kind: "videos", help: "A short clip that plays by itself, without sound, in place of the picture. Keep it under 3 MB." },
      ...button,
    ],
  },
  { id: "photo", name: "Photos", one: "photo", about: "Your contact sheet on the Creative page.", addTo: "start", fields: [title, { name: "image", label: "Photo", kind: "image", required: true }] },
  {
    id: "exhibit", name: "Gallery pictures", one: "picture", about: "The pictures on the wall of the Gallery page. People walk past them in this order.",
    fields: [
      title,
      { name: "image", label: "Picture", kind: "image", required: true },
      { name: "note", label: "One line about it", kind: "long", help: "Keep it short. It is read while walking." },
      { name: "href", label: "Where its story is", kind: "url", help: "A page here, such as /work/hadota, or a full address." },
      { name: "stop", label: "Stop it hangs at", kind: "ref", to: "stop", help: "Empty: the stop of its project’s category." },
    ],
  },
  {
    id: "stop", name: "Gallery stops", one: "stop", about: "The stops of the walk, in order. Each has a sign, something to touch, and pictures. A stop with a category hangs that category’s projects by itself.", addTo: "end",
    fields: [
      title,
      { name: "text", label: "A line or two about it", kind: "long", help: "Empty: the category’s own words." },
      { name: "thing", label: "What stands there", kind: "select", options: choices([["boat", "The boat, for the ride"], ["easel", "Easel that plays a clip"], ["arcade", "Arcade machine"], ["robots", "Three robots"], ["guesser", "Guessing machine"], ["chart", "Chart on a board"], ["computer", "Old computer"], ["headset", "VR headset"], ["megaphone", "Megaphone"], ["telescope", "Telescope"], ["flip", "Billboard that flips"], ["coffee", "Coffee cart"], ["typewriter", "Typewriter"], ["camera", "Camera that makes postcards"], ["news", "Newspaper stand, with your last posts"], ["toolbox", "Toolbox"], ["phone", "Phone, to reach you"]]) },
      { name: "category", label: "Category", kind: "ref", to: "category", help: "Its projects hang here, up to four." },
      { name: "says", label: "What it answers", kind: "lines", help: "One line each time someone touches it." },
      { name: "clip", label: "Clip for the easel", kind: "url", help: "A short silent video, such as /video/painting-clip.mp4." },
      { name: "href", label: "Link", kind: "url" },
      { name: "linkLabel", label: "Words on the link", kind: "text" },
    ],
  },
  {
    id: "chapter", name: "Boat ride", one: "part of the story", about: "Your story, told on the boat. Each part has its own small island.", addTo: "end",
    fields: [
      title,
      { name: "when", label: "When", kind: "text" },
      { name: "text", label: "What happened", kind: "long", required: true, help: "Two or three short sentences." },
      { name: "drawing", label: "What stands on the island", kind: "select", options: choices([["home", "House and pigeon tower"], ["campus", "University"], ["solar", "Solar panels"], ["letters", "Board with letters"], ["megaphone", "Megaphone"], ["shop", "Shop"], ["robots", "Robots"], ["jewel", "Jewellery"], ["coffee", "Coffee cart"], ["light", "Lighthouse"]]) },
      { name: "href", label: "Link", kind: "url" },
      { name: "linkLabel", label: "Words on the link", kind: "text" },
    ],
  },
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
    id: "hotspot", name: "Hero objects", one: "object", about: "What each object by the Nile says and opens. Their places are under Hero.", addTo: "end", design: true,
    fields: [
      { name: "label", label: "Name under the viewfinder", kind: "text", required: true },
      { ...title, label: "Title of the note" },
      { name: "href", label: "Opens", kind: "url", required: true },
      { name: "icon", label: "Small icon", kind: "select", options: choices([["", "Its own"], ["papers", "Papers"], ["laptop", "Laptop"], ["me", "You"], ["camera", "Camera"], ["coffee", "Coffee"], ["pens", "Pens"], ["boat", "Boat"], ["heart", "Heart"], ["star", "Star"], ["book", "Book"], ["letter", "Letter"], ["briefcase", "Briefcase"], ["gem", "Gem"]]) },
      { name: "peek", label: "Lines in the note", kind: "items", itemName: "line", fields: [{ name: "title", label: "Text", kind: "text", required: true }, { name: "note", label: "Small text", kind: "text" }, { name: "href", label: "Address", kind: "url", required: true }, { name: "image", label: "Image", kind: "image" }] },
    ],
  },
  {
    id: "header", name: "Header", one: "header", about: "The bar at the top of every page.", single: true, design: true,
    fields: [
      { name: "first", label: "First part of the logo", kind: "text", asIs: true },
      { name: "second", label: "Second part, in the coloured box", kind: "text", asIs: true },
      { name: "logo", label: "Or a logo image", kind: "image", help: "Takes the place of the words." },
      { name: "menu", label: "Menu", kind: "items", itemName: "menu link", help: "Drag a link to move it. The address is a page here, such as /about, or a full address; /newsletter opens your sign-up form. A page you unpublish leaves the menu by itself.", fields: menuLinks },
      { name: "github", label: "GitHub button", kind: "url", help: "Leave it empty to hide the button." },
      { name: "noLight", label: "Hide the day and night button", kind: "toggle" },
      { name: "noSound", label: "Hide the sound button", kind: "toggle" },
      { name: "noLanguage", label: "Hide the language button", kind: "toggle" },
    ],
  },
  {
    id: "hero", name: "Hero", one: "hero", about: "The first screen of the home page.", single: true, design: true,
    fields: [
      { name: "scene", label: "Places on the painting", kind: "scene" },
      { name: "title", label: "Large title", kind: "text", required: true, asIs: true },
      { name: "tagline", label: "Line under it", kind: "text" },
      { name: "start", label: "Button", kind: "text", help: "Leave it empty for no button." },
      { name: "startHref", label: "The button opens", kind: "url", help: "Empty: the rest of the page, with sound on." },
      { name: "play", label: "Play button", kind: "text", help: "It takes people on the walk past your pictures. Leave it empty for no button." },
      { name: "image", label: "Another picture instead of the painting", kind: "image", help: "Best at 2500 × 1400 or larger. The painting’s own movement (river, scarf, steam) belongs to the painting, so a new picture stands still. Remove it to get the painting back." },
      { name: "noBag", label: "Hide the row of small icons", kind: "toggle" },
      { name: "noBirds", label: "Hide the birds", kind: "toggle" },
      { name: "intro", label: "Introduction for screen readers and search engines", kind: "long" },
    ],
  },
  {
    id: "footer", name: "Footer", one: "footer", about: "The dark part at the end of every page.", single: true, design: true,
    fields: [
      { name: "title", label: "Headline", kind: "text" },
      { name: "email", label: "Email", kind: "text", asIs: true, help: "Leave it empty to hide it." },
      {
        name: "columns", label: "Columns of links", kind: "items", itemName: "column", help: "Drag a column, or a link inside it.",
        fields: [
          { name: "title", label: "Title", kind: "text", help: "Optional." },
          { name: "menu", label: "Show the same links as the menu", kind: "toggle" },
          { name: "links", label: "Links", kind: "items", itemName: "link", fields: menuLinks },
        ],
      },
      { name: "line", label: "Small text beside the logo", kind: "text" },
      { name: "note", label: "Last line", kind: "text", help: "For a copyright line, for example." },
      { name: "logo", label: "Logo image", kind: "image", help: "Takes the place of the Worof’s POV logo." },
      { name: "noLogo", label: "Hide the logo", kind: "toggle" },
      { name: "noBoat", label: "Hide the boat and the fish", kind: "toggle" },
    ],
  },
  {
    id: "assistant", name: "Assistant", one: "assistant", about: "The chat in the corner of every page. It already knows everything you publish here, so it only needs a name and a few words.", single: true, design: true,
    fields: [
      { name: "name", label: "Its name", kind: "text", required: true },
      { name: "button", label: "Words on the button", kind: "text", required: true },
      { name: "greeting", label: "What it says first", kind: "long", required: true },
      { name: "questions", label: "Ready-made questions", kind: "lines", help: "One per line. Three or four are enough." },
      { name: "notes", label: "Extra facts it may tell people", kind: "lines", asIs: true, help: "One per line, for what the site doesn’t say: whether you’re open to a full-time job, remote work or relocating. Without a fact, it says it doesn’t know. Visitors can read these, so keep private things out." },
      { name: "hidden", label: "Hide the assistant", kind: "toggle" },
    ],
  },
  { id: "words", name: "Words", one: "words", about: "Every button, label and small title on the site, in both languages.", single: true, design: true, oneLanguage: true, fields: [{ name: "texts", label: "Texts", kind: "words" }] },
  {
    id: "look", name: "Colours and letters", one: "look", about: "An empty colour keeps the original.", single: true, design: true, oneLanguage: true,
    fields: [
      { name: "headings", label: "Titles, menus and buttons", kind: "select", options: [{ value: "pixel", label: "Pixel letters" }, { value: "plain", label: "Plain letters" }] },
      ...colors("Day", ""), ...colors("Night", "Night"),
    ],
  },
  {
    id: "settings", name: "Site details", one: "details", about: "Your name, contact details, and the words on the home page.", single: true,
    fields: [
      { name: "name", label: "Name", kind: "text", required: true },
      { name: "siteName", label: "Name of the site", kind: "text", asIs: true, help: "Shown in browser tabs and shared links." },
      { name: "jobTitle", label: "Job title", kind: "text", help: "Read by search engines." },
      { name: "email", label: "Email", kind: "text", required: true, asIs: true },
      { name: "booking", label: "Booking link", kind: "url", help: "Your Calendly page. Empty hides the Book a call buttons." },
      { name: "location", label: "Location", kind: "text" },
      { name: "now", label: "What you’re doing now", kind: "long" },
      { name: "languages", label: "Languages", kind: "long" },
      { name: "tagline", label: "Tagline", kind: "text" },
      { name: "storyTitle", label: "Home story title", kind: "text" },
      { name: "story", label: "Home story", kind: "markdown" },
      { name: "steps", label: "How working with you goes", kind: "items", itemName: "step", help: "The numbered steps on the Work with me page.", fields: [title, { name: "text", label: "Text", kind: "long", required: true }] },
      { name: "newsletterTitle", label: "Newsletter sign-up title", kind: "text" },
      { name: "newsletterText", label: "Newsletter sign-up text", kind: "long" },
      { name: "newsletterLink", label: "Newsletter sign-up link", kind: "url", help: "Your Brevo form. Empty hides the newsletter box and every /newsletter link." },
      { name: "linkedin", label: "LinkedIn", kind: "url" },
      { name: "github", label: "GitHub", kind: "url" },
      { name: "instagram", label: "Instagram", kind: "url" },
      { name: "blog", label: "Blog", kind: "url" },
    ],
  },
];

/** The design screens follow a page from top to bottom. */
const DESIGN = ["header", "hero", "hotspot", "page", "section", "footer", "assistant", "words", "look"];
export const DESIGN_TYPES = DESIGN.map((id) => TYPES.find((t) => t.id === id)!);

export function typeOf(id: string): EntryType {
  const type = TYPES.find((t) => t.id === id);
  if (!type) throw new Error(`Unknown entry type: ${id}`);
  return type;
}
