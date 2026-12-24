import type { Profile } from "@/domain/profile";

export const profile: Profile = {
  name: "Worof Ahmed",
  email: "worofyousef@gmail.com",
  location: "Disuq, Kafr El-Sheikh, Egypt",
  links: {
    linkedin: "https://www.linkedin.com/in/worof-ahmed-%F0%9F%8D%89-a8301b215/",
    github: "https://github.com/Worof",
    instagram: "https://www.instagram.com/worof_eyes",
    blog: "https://sugarfreetalks.blogspot.com",
  },
  roles: [
    { title: "Computer and control systems engineering", place: "Kafr El-Sheikh University", when: "2019 to 2024", did: "Five years of systems, code and control theory. I finished with Very Good with Honours, and a graduation project you could wear: a body-support exoskeleton." },
    { title: "SEO content writer", place: "Solar Mentors", when: "March 2022 to November 2024", did: "While still studying, I turned solar energy research into articles people could follow, and ran the keyword research, on-page SEO and WordPress publishing behind them." },
    { title: "SEO content creator", place: "Alweb AI", when: "November 2024 to June 2025", did: "Wrote and published the blog, and improved the product’s UX copy." },
    { title: "SEO content creator", place: "ProPrint.Biz", when: "December 2024 to February 2025", did: "Technical articles for the printing industry, and product pages rewritten around search." },
    { title: "Content creator", place: "ArabyAds", when: "2025, and back since December 2026", did: "UGC concepts, social campaigns and long-form blogs for Gulf audiences, in Arabic and English." },
    { title: "Content team lead", place: "Kwefi", when: "October 2025 to April 2026", did: "Joined as a copywriter and was promoted to lead. I ran a team of three to five across 200+ e-commerce brands: research, brand voice, scripts, product pages and the AI tools behind them." },
    { title: "AI agent trainee", place: "Digital HUB (D-HUB), Cairo", when: "2026", did: "Applied work on designing and deploying AI agents." },
  ],
  education: [
    { title: "B.Sc. Computer and Control Systems Engineering", place: "Kafr El-Sheikh University, Very Good with Honours", when: "2024" },
    { title: "AI Programming with Python Nanodegree", place: "Udacity" },
    { title: "HCIA-AI", place: "Huawei ICT, National Telecommunication Institute" },
    { title: "Data Science for Marketing", place: "University of Colorado on Coursera, in progress" },
    { title: "Becoming a Machine Learning Engineer", place: "AWS with Manara" },
    { title: "Summer camp, digital marketing content strategy", place: "Sprints x Microsoft" },
  ],
  interests: [
    { id: "coffee", title: "Coffee", story: "It started as a landing page for a homemade coffee shop in 2022. Then it became a brand strategy called Ghumrah, then a whole barista named Hadota who speaks Egyptian Arabic. I may have a type.", link: { label: "Meet Hadota", href: "/work/hadota" } },
    { id: "photography", title: "Photography", story: "Fishermen in the fog, cats on breakwaters, the iron bridge at the end of the day. Nobody briefs these. I just like a frame worth keeping.", image: { src: "/photos/fisherman-in-the-mist.jpg", alt: "A fisherman standing in a small boat, almost lost in fog on the river", width: 200, height: 150 }, link: { label: "@worof_eyes on Instagram", href: "https://www.instagram.com/worof_eyes" } },
    { id: "river", title: "Living by the river", story: "I’m from Disuq, a town on the Rosetta branch of the Nile. The river keeps turning up in my photos, and it’s the reason this site opens where it does.", image: { src: "/photos/iron-bridge.jpg", alt: "An iron truss bridge over the Nile with a wooden boat in front", width: 150, height: 200 } },
    { id: "culture", title: "Egyptian brands and jewellery", story: "I write about what we wear and what it says about us for SugarFreeTalks. It’s volunteer work: stories from our region deserve more space than they get.", link: { label: "Read the essays", href: "https://sugarfreetalks.blogspot.com" } },
    { id: "learning", title: "Learning the next thing", story: "C, then Python, then neural networks, then marketing science, then agents. I rarely finish being a beginner before I start being one at something else.", link: { label: "See the trail on GitHub", href: "https://github.com/Worof" } },
  ],
  tools: [
    { id: "ai", title: "Teaching machines", paper: "grid", tools: ["LLMs", "RAG", "Multi-agent systems", "LangChain", "FAISS", "Hugging Face", "Ollama", "PyTorch", "TensorFlow", "Keras"] },
    { id: "data", title: "Asking data questions", paper: "lined", tools: ["Python", "Pandas", "NumPy", "scikit-learn", "Matplotlib", "Seaborn", "Clustering", "RFM", "Bayesian mix modelling"] },
    { id: "build", title: "Building the thing", paper: "kraft", tools: ["TypeScript", "JavaScript", "Next.js", "FastAPI", "Streamlit", "Gradio", "Supabase", "C", "Git", "AWS SageMaker"] },
    { id: "write", title: "Finding the words", paper: "news", tools: ["Arabic", "English", "Gulf dialects", "Copywriting", "Scripts", "UX writing", "Brand voice", "Storyboards"] },
    { id: "grow", title: "Getting it seen", paper: "sticky", tools: ["SEO", "Ahrefs", "SEMrush", "Surfer", "Google Analytics", "Google Ads", "WordPress"] },
    { id: "make", title: "Making it look right", paper: "sticky", tools: ["Canva", "Photography", "Creative direction", "AI image and video"] },
  ],
  photos: [
    { title: "Fisherman in the mist", src: "/photos/fisherman-in-the-mist.jpg", alt: "A fisherman standing in a small boat, almost lost in fog", width: 200, height: 150 },
    { title: "Iron bridge", src: "/photos/iron-bridge.jpg", alt: "An iron truss bridge over the Nile, a wooden boat moored in the reeds", width: 150, height: 200 },
    { title: "Red evening", src: "/photos/red-evening.jpg", alt: "A red sunset over the river under dark clouds and leaves", width: 150, height: 200 },
    { title: "River under the tree", src: "/photos/river-under-the-tree.jpg", alt: "Late sun on the river, framed by hanging leaves", width: 200, height: 150 },
    { title: "Cat on the breakwater", src: "/photos/cat-on-the-breakwater.jpg", alt: "An orange and white cat sitting on concrete breakwater blocks by the sea", width: 200, height: 150 },
    { title: "Palm and sun", src: "/photos/palm-and-sun.jpg", alt: "Palm fronds and trees against a bright cloudy sky", width: 150, height: 200 },
  ],
};
