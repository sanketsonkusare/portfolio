// The three work pages, at /work/<id>. They are shown in this order, each with a link to the next.
// `parts` is how it fits together: groups of short lines, or a name with one line of `text`.
export const work = {
  devrev: {
    object: "devrev",
    company: "DevRev",
    role: "Forward Deployed Engineer",
    dates: "apr 26-present",
    site: { label: "devrev.ai", href: "https://devrev.ai/" },
    tools: "TypeScript, Python, BigQuery, Snowflake, PostgreSQL, OAuth2",
    intro:
      "DevRev makes Computer, an AI assistant that answers questions about a company’s own work. I build and fix the connectors that bring that work in: tickets, data warehouses and meetings.",
    short: [
      "Built one workflow that does the job of three connectors. It is live for a customer.",
      "Fixed a help desk connector so very large portals can finish their first sync, and changes to old tickets come through.",
      "Made ticket sync lighter: 38% fewer calls to the help desk, with the same data.",
      "Built a BigQuery connector that lets the assistant answer from a company’s data without copying a single row.",
      "Made meeting transcripts show who said what, and when.",
    ],
    why: [
      "An assistant is only as good as what it can see. Most of what a company knows sits in other tools: the help desk, the data warehouse, last Tuesday’s meeting.",
      "Each tool has its own API, its own limits and its own idea of who may see what. A connector has to handle all three. If it misses a ticket, the assistant gives a wrong answer and sounds sure about it.",
      "Copying everything is not the answer either. A warehouse can be huge, and the copy is old the moment it lands.",
    ],
    parts: [
      {
        name: "Sources",
        items: ["ServiceDesk Plus, for support tickets", "BigQuery, Snowflake and PostgreSQL, for company data", "Granola and Gemini, for meeting transcripts"],
      },
      {
        name: "Connectors",
        items: [
          "Ticket sync: copies tickets and their comments, then keeps them up to date",
          "Data catalogue: lists the useful tables and describes them, but leaves the rows where they are",
          "Meeting sync: turns a transcript into a meeting record",
        ],
      },
      {
        name: "Access",
        items: ["OAuth2 and signed tokens that expire", "For BigQuery, the access list of each dataset is copied over too"],
      },
      {
        name: "Assistant",
        items: ["Reads the catalogue, picks a table, runs a read-only query and answers in plain words"],
      },
    ],
    did: [
      {
        title: "Help desk tickets",
        text: [
          "The ServiceDesk Plus connector already existed. It missed some updates and struggled on big portals, and I took on fixing that.",
          "The first sync now brings this year’s tickets, newest first, so the useful ones arrive early. Full history is still there for teams that want it. If the help desk says “slow down”, the sync pauses and picks up where it stopped.",
          "I also removed calls that brought nothing back, and ran the ones that were left in parallel. On our test portal, 37 tickets went from 194 calls to 121, with the same data.",
        ],
      },
      {
        title: "BigQuery",
        text: [
          "This one I built from the start, using our Snowflake connector as a guide. It never copies the data. It walks through the project, looks at which tables people really use, and asks an LLM to sort them into useful, junk and duplicate.",
          "Only the useful ones go into the catalogue, each with a plain description. When someone asks a question, the assistant reads the live table with a read-only query.",
        ],
      },
      {
        title: "PostgreSQL",
        text: [
          "The same idea, through PostgREST. The connector reads the API’s own description of itself to learn what tables exist. I also wrote seven small skills that let an agent find the right table and answer a question, so the person asking never writes SQL.",
          "Our customers use the Snowflake connector today. BigQuery and PostgreSQL are built and ready for the ones who come next.",
        ],
      },
      {
        title: "One workflow for three warehouses",
        text: [
          "Each warehouse connector had its own refresh. I built one scheduled workflow that does all three: load the settings, refresh the catalogue, report back. It is live for a customer, and it registered 167 datasets without a failure.",
        ],
      },
      {
        title: "Meeting transcripts",
        text: [
          "Every speaker in our Granola transcripts was called “Unknown”, and the times looked like 498136:00:21. Now each line is matched to a real person and the clock starts at zero. In a real standup, 596 of 628 lines found their speaker. The other 32 had no name in the source.",
        ],
      },
    ],
    hard: [
      {
        title: "Old tickets that never changed",
        text: [
          "If someone edited an old ticket, the change never reached us, and nothing failed. The filter asked for tickets “updated or created” since the last sync. In this API, the “or” belongs to the condition before it, not the one after. So it was read as “updated and created”, and only new tickets matched. Moving the “or” was half the fix. The ticket list also leaves out the time of the last update, so the connector now reads that from the ticket itself.",
        ],
      },
      {
        title: "A first sync that could not finish",
        text: [
          "The connector started from the oldest ticket and went forward, with many calls for each one. On a portal with years of history it ran out of retries, then marked the job as done. Turning the order around, limiting the first run to this year and saving progress in small chunks fixed it. A timeout now costs one chunk, not the whole run.",
        ],
      },
      {
        title: "Signing in without a library",
        text: [
          "The shared workflow runs in a locked Python sandbox. No Google client, no Snowflake client, no JWT library. So I built the tokens by hand: write the claims, sign them with RS256, trade them for an access token, then call the REST API directly. Snowflake added a small trap. It wants one account name in the token and a different one in the URL.",
        ],
      },
      {
        title: "Deciding what not to include",
        text: [
          "A warehouse is full of old backups, test tables and three versions of the same thing. Show an assistant all of it and it will pick the wrong one. Names alone don’t help much, so I used the query history as well: a table that people query every day is probably the real one.",
        ],
      },
    ],
    results: [
      "One workflow in place of three, live for a customer, with 167 datasets registered and none failed.",
      "Edits to old tickets arrive, and a first sync on a large portal can stop and resume until it is done.",
      "38% fewer calls to the help desk on our test portal, with the same data.",
      "BigQuery and PostgreSQL connectors ready for new customers, with no copy of the data.",
      "95% of transcript lines matched to a speaker in a real meeting.",
    ],
  },

  scrobits: {
    object: "voice",
    company: "Scrobits",
    role: "AI Engineer",
    dates: "aug 25-mar 26",
    site: { label: "scrobits.com", href: "https://scrobits.com/" },
    tools: "Python, FastAPI, LangChain, LangGraph, Pinecone, Gemini, Next.js, React, WebSockets, Docker",
    intro:
      "Scrobits is a software company in Pune that builds custom products for its clients. I built its AI assistants from end to end: the backend that finds the answer, the chat people type into, and the panel the team uses to run it.",
    short: [
      "Built a voice assistant for a website. You ask out loud, it gives a short answer and takes you to the right section.",
      "Built an assistant that answers from a company’s own documents and web pages, on the web and on WhatsApp.",
      "Built a chat widget that any website can add with one line of code. It hands you to a real person when the AI is stuck.",
      "Built the admin panel behind it: documents, users, live chats and feedback.",
      "Cut the Docker image from 13 GB to 3 GB, so a deploy takes under 5 minutes instead of 25.",
    ],
    why: [
      "Companies write a lot down and then can’t find it. The answer is on page 40 of a PDF, so people ask a colleague, and the colleague gets the same question every week.",
      "A chatbot demo takes a weekend. One that real people can trust takes months. It has to find the right page, say so when it doesn’t know, and bring in a person when it’s stuck.",
    ],
    parts: [
      {
        name: "Where people ask",
        items: ["A voice assistant that moves you around the website", "A web app with accounts and saved chats", "A chat widget on a client’s website", "WhatsApp"],
      },
      {
        name: "Backend",
        items: ["FastAPI, which takes every question", "LangGraph, which runs two agents: one writes the answer, the other checks it", "Gemini, which does the writing"],
      },
      {
        name: "Knowledge",
        items: ["PDFs, documents and web pages, cut into pieces by meaning", "Pinecone, which finds the closest piece", "A separate space for each group of documents"],
      },
      {
        name: "People",
        items: ["A live chat with the team, over WebSockets", "An admin panel to add documents, read chats and see feedback"],
      },
    ],
    did: [
      {
        title: "The voice assistant",
        text: [
          "Normally you look through a website by hand: open the menu, pick a page, scroll. Here you just ask. The assistant gives you a short answer, then opens the right page and goes to the exact section with the details. It does this by controlling the page itself, so you see it happen on the site you’re already on.",
        ],
      },
      {
        title: "The answer engine",
        text: [
          "One agent searches the documents and writes an answer. A second one checks it before anyone sees it. If the answer isn’t fit to send, it goes back with a note on what to fix, and after a few tries the system stops. It replies in the language you asked in. If it can’t find the answer, it says so.",
        ],
      },
      {
        title: "The chat widget",
        text: [
          "A site owner adds one script tag and the chat appears in the corner. It runs in its own frame, so the site’s styles can’t break it, and it changes size for phones. The first place I set it up for was a tourism website.",
        ],
      },
      {
        title: "Handing over to a person",
        text: [
          "When the AI can’t help, the chat offers a person. Someone on the team accepts, and the two of them talk in the same window. You don’t start again, and you don’t leave the page.",
        ],
      },
      {
        title: "The web app and admin panel",
        text: [
          "People can keep several chats, and choose how they like their answers: short or detailed, beginner or expert. If an answer is wrong, they can write the right one. The team sees all of this in one place, along with the documents the assistant reads.",
        ],
      },
      {
        title: "WhatsApp",
        text: ["The same engine behind a phone number. It marks your message as read, shows that it’s typing, and then answers."],
      },
    ],
    hard: [
      {
        title: "The answer from a page that was gone",
        text: [
          "The support widget gave a clear, confident answer from a page we had deleted two weeks before. The page was gone, but its pieces were still in the search index. Adding new pieces never cleared out the old ones. Nothing crashed, so nothing warned us. Since then, I treat the index as something that has to follow every change, deletes included.",
        ],
      },
      {
        title: "A 13 GB Docker image",
        text: [
          "The app itself is small. But the library that turns text into vectors brings PyTorch with it, and PyTorch brings files for graphics cards we didn’t have. Every deploy moved all 13 GB, and so did every rollback. I went through what we installed and removed what we never used. It came down to 3 GB.",
        ],
      },
      {
        title: "Moving to a new vector database",
        text: [
          "We moved from AstraDB to Pinecone, and changed the embedding model at about the same time. Vectors from two models can’t be compared, but the search still returns results. They look fine and they’re wrong. The safe way is to embed everything again, run both side by side, compare, and only then switch.",
        ],
      },
      {
        title: "Conversations that stayed broken",
        text: [
          "We saved conversations so they would survive a restart. They did, and so did the broken ones. A person could come back the next day to an agent still confused from yesterday. We gave each session an expiry, a version and a reset.",
        ],
      },
    ],
    results: [
      "One answer engine, used in three places: the web app, the widget and WhatsApp.",
      "When the AI can’t help, a person takes over in the same chat.",
      "Deploys went from 25 minutes to under 5.",
    ],
  },

  manastik: {
    object: "pose",
    company: "Manastik",
    role: "Machine Learning Intern",
    dates: "nov 23-apr 24",
    site: { label: "manastik.com", href: "https://www.manastik.com/" },
    tools: "Python, MediaPipe, TensorFlow Lite",
    intro:
      "Manastik helps people with dementia, and the families who look after them. Yoga is one part of its mobile app. I built the piece that watches you do a pose through the phone’s camera and helps you get it right.",
    short: [
      "Built a pose model that runs live. It got 93% right in testing, on 150 yoga images.",
      "Built a repetition counter, trained on more than 10,000 images.",
      "Designed the scoring: three scores for each pose, based on yoga standards.",
    ],
    why: [
      "Gentle yoga can help people with dementia with balance, movement and stress. In the app, a doctor suggests the poses and the person does them at home. The doctor isn’t there to see a bent knee, and the family may not know what to look for.",
      "A video can show the pose, but it can’t see yours. A camera can. If it finds your joints, it can compare your pose with the right one and tell you what is off.",
    ],
    parts: [
      { name: "Camera", text: "Sends live video from the phone" },
      { name: "Pose model", text: "MediaPipe finds the joints in each frame, running on TensorFlow Lite" },
      { name: "Counter", text: "Follows the movement and counts each repetition" },
      { name: "Scores", text: "Compare the pose with the standard and give three numbers" },
      { name: "App", text: "Leads you through the pose and shows the scores" },
    ],
    did: [
      {
        title: "The pose model",
        text: ["It had to be quick enough to follow a moving person, so it runs on TensorFlow Lite. We tested it on 150 images of yoga poses, and it got 93% right."],
      },
      {
        title: "The repetition counter",
        text: ["Counting sounds easy until someone stops halfway. I trained the counter on more than 10,000 exercise images."],
      },
      {
        title: "The scores",
        text: ["“Good” and “bad” don’t help anyone improve. I designed three scores based on yoga standards, and the steps in the app that lead you through them."],
      },
    ],
  },
};
