// The home page: one short letter. Strings are plain text; objects are pressable phrases.
// The 3D object comes right after the phrase, then its punctuation (`end`).
export const letter = [
  ["Hi, I’m ", { id: "me", text: "Sanket", end: "." }, " I build AI and data systems at ", { id: "devrev", text: "DevRev", end: "." }],
  ["Before that, I taught ", { id: "voice", text: "a website to listen" }, " and ", { id: "pose", text: "a camera to score yoga", end: "." }],
  [
    "I’m building ",
    { id: "aroven", text: "Aroven" },
    " for coaches and athletes. I\u00a0also made ",
    { id: "auto", text: "AutoVoyce", end: "," },
    " which answers questions about YouTube videos.",
  ],
  ["Away from the screen, I ", { id: "lift", text: "lift weights" }, " and play the ", { id: "flute", text: "flute", end: "." }],
  [{ id: "mail", text: "Write to me", end: "," }, " or read my ", { id: "cv", text: "résumé", end: "." }],
];

// What opens under a paragraph when its phrase is pressed. `tint` is the highlight and the ground
// behind the object. An entry with `href` is a plain link and has no story.
// A `text` with a link in it is a list of its parts. `work` is the work page that tells more, see work.js.
export const stories = {
  me: {
    tint: "#f8f0df",
    darkTint: "#3a3222",
    title: "Sanket Sonkusare",
    alt: "Portrait of Sanket",
    facts: [
      {
        label: "Lives in",
        value: "Bengaluru, India"
      },
      {
        label: "Now",
        value: "Forward Deployed Engineer at DevRev"
      }
    ],
    text: "I’m an engineer who also designs. I studied computer engineering, then took a master’s in data science and analytics.",
    links: []
  },
  devrev: {
    tint: "#eaeffa",
    darkTint: "#252d42",
    title: "DevRev",
    alt: "Two linked chain links",
    facts: [
      {
        label: "Role",
        value: "Forward Deployed Engineer"
      },
      {
        label: "When",
        value: "apr 26-present"
      }
    ],
    text: "Customers keep their data in BigQuery, Snowflake and Postgres. I build what brings it into DevRev. One of my workflows replaced three separate connectors. It has registered 167 datasets without a failure.",
    links: [],
    work: "devrev"
  },
  voice: {
    tint: "#eef0f2",
    darkTint: "#2e3135",
    title: "The website that listens",
    alt: "Steel rods shaped like a sound wave",
    facts: [
      {
        label: "Role",
        value: "AI Engineer at Scrobits"
      },
      {
        label: "When",
        value: "aug 25-mar 26"
      }
    ],
    text: "You ask out loud. It gives a short answer, then opens the right page at the right section. I also built a support chatbot there. It hands you to a person when it gets stuck.",
    links: [],
    work: "scrobits"
  },
  pose: {
    tint: "#f5f1e8",
    darkTint: "#35322a",
    title: "The camera that scores yoga",
    alt: "Ceramic figure in a yoga pose",
    facts: [
      {
        label: "Role",
        value: "Machine Learning Intern at Manastik"
      },
      {
        label: "When",
        value: "nov 23-apr 24"
      }
    ],
    text: "It finds your joints, recognises the pose and scores it while you hold it. It is part of an app for people with dementia, and got 93% right in testing.",
    links: [],
    work: "manastik"
  },
  aroven: {
    tint: "#fbeae9",
    darkTint: "#402729",
    title: "Aroven",
    alt: "Red Aroven logo",
    facts: [
      {
        label: "What",
        value: "My first product"
      }
    ],
    text: [
      "Training, nutrition and daily check-ins in one place. Coaches also get a dashboard that shows which clients need attention. I’m building it with ",
      { text: "@aditipolkam", href: "https://aditipolkam.me/" },
      "."
    ],
    links: [
      {
        label: "Visit the website",
        href: "https://www.aroven.fit/"
      },
      {
        label: "Try the web app",
        href: "https://web.aroven.fit/"
      }
    ]
  },
  auto: {
    tint: "#efeff0",
    darkTint: "#3b3b3f",
    title: "AutoVoyce",
    alt: "Black play button",
    facts: [
      {
        label: "What",
        value: "A side project"
      }
    ],
    text: "Ask about a YouTube video by voice or by typing. It remembers the conversation and can answer from several videos at once.",
    links: [
      {
        label: "Try it",
        href: "https://autovoyce.sanketsonkusare.me/"
      },
      {
        label: "See the code",
        href: "https://github.com/sanketsonkusare/AutoVoyce"
      }
    ]
  },
  lift: {
    tint: "#eef2ea",
    darkTint: "#363c32",
    title: "Lifting",
    alt: "Dumbbell",
    facts: [],
    text: "I have been bodybuilding for more than six years, and won a silver medal at university.",
    links: []
  },
  flute: {
    tint: "#faf0e2",
    darkTint: "#3a3022",
    title: "The flute",
    alt: "Wooden flute",
    facts: [],
    text: "This is how I switch off after a long day of building.",
    links: []
  },
  // Not in the letter: it takes the place of `lift` after a full set, see lib/eggs/tricks.js.
  medal: {
    tint: "#e8ecf5",
    darkTint: "#2c3344",
    title: "Silver medal",
    alt: "Silver medal on a blue ribbon",
    facts: [],
    text: "Twelve reps, a full set. This medal is yours. I won mine at a university competition.",
    links: []
  },
  mail: {
    tint: "#f9ede8",
    darkTint: "#3e2e29",
    title: "Write to me",
    alt: "Envelope",
    facts: [],
    text: "",
    links: []
  },
  cv: {
    tint: "#ebf2ef",
    darkTint: "#28362f",
    href: "/resume.pdf"
  }
};
