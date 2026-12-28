// The Long tab.
export const about = [
  "I’m from Tumsar, a small town in Maharashtra. I started bodybuilding at a gym there, more than five years ago, and won a silver medal at university.",
  "I also coach friends for free, and I like to design what I build. After a long day, I switch off with the flute.",
];

export const github = "sanketsonkusare";

export const jobs = [
  {
    object: "devrev",
    company: "DevRev",
    role: "Forward Deployed Engineer",
    dates: "April 2026 to now",
    points: [
      "One scheduled workflow replaced three connectors: BigQuery, Snowflake and PostgREST. It registered 167 datasets with no failures.",
      "A read-only BigQuery connector in TypeScript that never copies the data. An LLM classifies the tables, and access rights carry over.",
      "RS256 JWT signing and OAuth2, written by hand to run inside a restricted Python sandbox.",
      "Moved automations from personal logins to service-owned credentials, and worked on the Granola migration."
    ]
  },
  {
    object: "voice",
    company: "Scrobits Technologies",
    role: "AI Engineer",
    dates: "August 2025 to March 2026",
    points: [
      "A voice assistant that changes the website from spoken requests, in production.",
      "A support chatbot made of several agents, with 95% routing accuracy and 40% lower latency.",
      "Enterprise RAG with FastAPI, LangGraph and Pinecone. It serves many customers and hands over to a person when needed.",
      "A WhatsApp assistant built with LangChain and Gemini."
    ]
  },
  {
    object: "pose",
    company: "Manastik",
    role: "Machine Learning Intern",
    dates: "November 2023 to April 2024",
    points: [
      "A MediaPipe pose model running on TFLite, with 93% accuracy.",
      "A repetition counter trained on more than 10,000 images.",
      "Three posture scores based on yoga standards."
    ]
  },
  {
    object: "cells",
    company: "Rubixe",
    role: "Data Science Consultant",
    dates: "December 2022 to May 2023",
    points: [
      "Cleaned and checked more than 3GB of raw client data.",
      "Built and tuned more than 10 machine learning models."
    ]
  }
];

export const projects = [
  {
    name: "Aroven",
    text: "Training, nutrition and check-ins for coaches and athletes",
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
    name: "MTech, Data Science and Analytics",
    text: "MIT World Peace University, 2023 to 2025"
  },
  {
    name: "BE, Computer Engineering",
    text: "Savitribai Phule Pune University, 2019 to 2023"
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
