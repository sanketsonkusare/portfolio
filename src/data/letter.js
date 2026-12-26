// The home page: one short letter. Strings are plain text; objects are pressable phrases.
// `lead` stays on the same line as the 3D object, `rest` can wrap to the next line.
export const letter = [
  [
    "Hi, I’m ",
    {
      id: "me",
      lead: "Sanket"
    },
    ". I build AI and data systems at ",
    {
      id: "devrev",
      lead: "DevRev"
    },
    "."
  ],
  [
    "Before that, I taught ",
    {
      id: "voice",
      lead: "a website",
      rest: " to listen"
    },
    " and ",
    {
      id: "pose",
      lead: "a camera",
      rest: " to score yoga"
    },
    "."
  ],
  [
    "On my own, I’m building ",
    {
      id: "aroven",
      lead: "Aroven"
    },
    " for coaches and athletes. I also made ",
    {
      id: "auto",
      lead: "AutoVoyce"
    },
    ", which answers questions about YouTube videos."
  ],
  [
    "Away from the screen, I ",
    {
      id: "lift",
      lead: "lift",
      rest: " weights"
    },
    " and play the ",
    {
      id: "flute",
      lead: "flute"
    },
    "."
  ],
  [
    {
      id: "mail",
      lead: "Write",
      rest: " to me"
    },
    ", or read my ",
    {
      id: "cv",
      lead: "résumé"
    },
    "."
  ]
];

// What opens under a paragraph when its phrase is pressed. `tint` is the highlight and the ground
// behind the object. An entry with `href` is a plain link and has no story.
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
        value: "April 2026 to now"
      }
    ],
    text: "Customers keep their data in BigQuery, Snowflake and Postgres. I build what brings it into DevRev. One of my workflows replaced three separate connectors. It has registered 167 datasets without a failure.",
    links: []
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
        value: "August 2025 to March 2026"
      }
    ],
    text: "You say what you want, and the page changes to match. I also built a support chatbot there. It sent 95% of questions to the right place and cut the response time by 40%.",
    links: []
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
        value: "November 2023 to April 2024"
      }
    ],
    text: "It finds your joints, recognises the pose and scores it while you hold it. It runs live inside a yoga app, with 93% accuracy.",
    links: []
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
    text: "Training, nutrition and daily check-ins in one place. Coaches also get a dashboard that shows which clients need attention.",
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
    text: "I have been bodybuilding for more than five years, and won a silver medal at university.",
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
  mail: {
    tint: "#f9ede8",
    darkTint: "#3e2e29",
    title: "Write to me",
    alt: "Envelope",
    facts: [],
    text: "",
    links: [
      {
        label: "LinkedIn",
        href: "https://www.linkedin.com/in/sanketsonkusare/"
      },
      {
        label: "GitHub",
        href: "https://github.com/sanketsonkusare"
      },
      {
        label: "X",
        href: "https://x.com/sassysanket"
      },
      {
        label: "Instagram",
        href: "https://www.instagram.com/sassysanket/"
      }
    ]
  },
  cv: {
    tint: "#ebf2ef",
    darkTint: "#28362f",
    href: "/resume.pdf"
  }
};
