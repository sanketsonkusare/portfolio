import photo from "../assets/portrait.webp";

export const profile = {
  name: "Sanket Sonkusare",
  title: "Forward Deployed Engineer at DevRev",
  company: "DevRev",
  location: "Bengaluru, India",
  email: "sanketsonkusare01@gmail.com",
  resumeUrl: "/resume.pdf",
  photo,
  bio: {
    before: "I build ",
    strong: "AI and data systems",
    after:
      ". At DevRev, I develop connectors and workflows that bring customer data from BigQuery and Snowflake into the platform. Previously, I built multi-agent RAG systems at Scrobits.",
  },
  // "Currently" line under the location in the hero.
  currently: { before: "Currently building ", link: { label: "Aroven", href: "https://www.aroven.fit/" } },
  beyondCode: {
    label: "Outside work",
    text: "Fitness is a big part of my life: I won a silver medal in university bodybuilding. I also play the flute, which is how I switch off after a long day of building.",
  },
};
