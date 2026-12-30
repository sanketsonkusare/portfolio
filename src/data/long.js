// The Long view.
export const about = [
  "I’m from Tumsar, a small town in Maharashtra. I started bodybuilding at a gym there, more than six years ago, and won a silver medal at university.",
  "I like to research two things: AI and muscle building. In AI, I’m most curious about agents, voice, and how the way you write a prompt changes the answer. When I want to understand something properly, I build a project with it.",
];

export const github = "sanketsonkusare";

export const jobs = [
  {
    object: "devrev",
    work: "devrev",
    company: "DevRev",
    role: "Forward Deployed Engineer",
    dates: "apr 26-present",
    points: [
      "One scheduled workflow replaced three connectors: BigQuery, Snowflake and PostgREST. It registered 167 datasets with no failures.",
      "A read-only BigQuery connector in TypeScript that never copies the data. An LLM classifies the tables, and access rights carry over.",
      "RS256 JWT signing and OAuth2, written by hand to run inside a restricted Python sandbox.",
      "Moved automations from personal logins to service-owned credentials, and worked on the Granola migration."
    ]
  },
  {
    object: "voice",
    work: "scrobits",
    company: "Scrobits Technologies",
    role: "AI Engineer",
    dates: "aug 25-mar 26",
    points: [
      "A voice assistant that gives a short answer, then opens the right page of the website at the right section.",
      "A support chatbot that any website can add with one line of code. It hands you to a person when it gets stuck.",
      "Enterprise RAG with FastAPI, LangGraph and Pinecone. It keeps the documents of each customer apart.",
      "A WhatsApp assistant built with LangChain and Gemini."
    ]
  },
  {
    object: "pose",
    work: "manastik",
    company: "Manastik",
    role: "Machine Learning Intern",
    dates: "nov 23-apr 24",
    points: [
      "A MediaPipe pose model running on TFLite. It got 93% right on 150 test images.",
      "A repetition counter trained on more than 10,000 images.",
      "Three posture scores based on yoga standards."
    ]
  },
  {
    object: "cells",
    company: "Rubixe",
    role: "Data Science Consultant",
    dates: "dec 22-may 23",
    points: [
      "Cleaned and checked more than 3GB of raw client data.",
      "Built and tuned more than 10 machine learning models."
    ]
  }
];

export const projects = [
  {
    name: "Aroven",
    text: ["Training, nutrition and check-ins for coaches and athletes. I’m building it with ", { text: "@aditipolkam", href: "https://aditipolkam.me/" }],
    links: [
      {
        label: "Website",
        href: "https://www.aroven.fit/"
      },
      {
        label: "Web app",
        href: "https://web.aroven.fit/"
      }
    ]
  },
  {
    name: "AutoVoyce",
    text: "Ask questions across YouTube videos, by voice or by typing",
    links: [
      {
        label: "Live",
        href: "https://autovoyce.sanketsonkusare.me/"
      },
      {
        label: "Code",
        href: "https://github.com/sanketsonkusare/AutoVoyce"
      }
    ]
  },
  {
    name: "Convo",
    text: "Real-time chat with a built-in AI assistant",
    links: [
      {
        label: "Live",
        href: "https://convo.sanketsonkusare.me/"
      },
      {
        label: "Code",
        href: "https://github.com/sanketsonkusare/Convo"
      }
    ]
  },
  {
    name: "Wordwave",
    text: "A blog platform with likes and comments",
    links: [
      {
        label: "Live",
        href: "https://wordwave.sanketsonkusare.me/"
      },
      {
        label: "Code",
        href: "https://github.com/sanketsonkusare/Wordwave"
      }
    ]
  },
  {
    name: "Wanderlust",
    text: "Travel listings with reviews and maps",
    links: [
      {
        label: "Live",
        href: "https://projects.sanketsonkusare.me/wanderlust"
      },
      {
        label: "Code",
        href: "https://github.com/sanketsonkusare/Wanderlust"
      }
    ]
  },
  {
    name: "GitHub API Wrapper",
    text: "A small npm package for the GitHub API",
    links: [
      {
        label: "npm",
        href: "https://www.npmjs.com/package/@sassysanket/github-wrapper"
      },
      {
        label: "Code",
        href: "https://github.com/sanketsonkusare/github-wrapper"
      }
    ]
  },
  {
    name: "Hand Cursor Control",
    text: "Move the mouse with your hand",
    links: [
      {
        label: "Code",
        href: "https://github.com/sanketsonkusare/Hand-cursor-control"
      }
    ]
  }
];

export const studies = [
  {
    name: "M.Tech, Data Science and Analytics",
    text: "MIT World Peace University",
    dates: "2023-2025"
  },
  {
    name: "B.Tech, Computer Engineering",
    text: "Savitribai Phule Pune University",
    dates: "2019-2023"
  }
];

export const tools = [
  {
    name: "Languages",
    text: "Python, TypeScript, JavaScript, C++, Java, R"
  },
  {
    name: "AI and ML",
    text: "LangChain, LangGraph, RAG, multi-agent systems, MediaPipe"
  },
  {
    name: "Data",
    text: "BigQuery, Snowflake, PostgREST, OAuth2, REST APIs"
  },
  {
    name: "Web and cloud",
    text: "React, Node.js, FastAPI, MongoDB, Redis, Docker, AWS"
  }
];
