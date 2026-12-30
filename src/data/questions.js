// What the page can be asked, see lib/eggs/ask.js. Open AutoVoyce and press its button.
//   ask     the question as the page suggests it and completes it
//   also    other ways to put it; `later` ones only make sense when the same thing was just spoken of
//   words   single words that give the question away
//   answer  a text, or a list of parts of which some are links
//   topic   the phrase of the letter it belongs to: its sentence lights up, and the answer's letters come from there
//   next    the question suggested after it
//   quiet   never suggested    does  what happens after the answer: "write" opens "Write to me"
export const questions = [
  { id: "from", topic: "me", ask: "Where are you from?", also: ["where did you grow up", "what is your hometown", "where were you born"], words: ["hometown", "native", "tumsar", "maharashtra"], answer: "Tumsar, a small town in Maharashtra.", next: "gym" },
  { id: "gym", topic: "lift", ask: "What did you do there?", also: ["how did you start lifting", "why did you start bodybuilding", "when did you start"], words: ["start", "begin", "began"], answer: "I started bodybuilding. That was more than six years ago.", next: "medal" },
  { id: "medal", topic: "lift", ask: "Did you win anything?", also: ["did you win a medal", "have you competed", "any competitions"], words: ["win", "won", "medal", "compete", "competition", "prize", "silver"], answer: "Silver, at a university competition.", next: "best" },
  { id: "best", topic: "lift", ask: "What is your best lift?", also: ["how much do you lift", "how much can you deadlift", "what do you lift", "what is your deadlift", "how strong are you", "what is your pr"], later: ["how much", "how heavy"], words: ["lift", "deadlift", "strong", "strength", "pr", "weight", "gym", "kg", "heaviest"], answer: "A deadlift. 140 kg, three times.", next: "squat" },
  { id: "squat", topic: "lift", ask: "How much do you squat?", also: ["what is your squat", "and your squat"], words: ["squat", "leg"], answer: "140 kg too. But only once.", next: "bench" },
  { id: "bench", topic: "lift", ask: "How much do you bench?", also: ["what is your bench press", "and your bench"], words: ["bench", "chest", "press"], answer: "95 kg, once.", next: "now" },
  { id: "since", topic: "lift", ask: "How long have you been lifting?", also: ["how many years have you trained", "how long have you been bodybuilding"], later: ["since when", "how long", "how many years"], words: ["bodybuilding", "training"], answer: "More than six years.", next: "best" },
  { id: "now", topic: "devrev", ask: "What do you do now?", also: ["what do you do", "where do you work", "what is your job", "what are you working on", "what are you doing"], words: ["job", "work", "company", "role", "living"], answer: "I build AI and data systems at DevRev.", next: "building" },
  { id: "devrev", topic: "devrev", ask: "What do you build at DevRev?", also: ["what do you do at devrev", "tell me about devrev"], later: ["like what", "such as", "what kind"], words: ["devrev", "connector", "data", "forward", "deployed"], answer: "Customers keep their data everywhere. I build what brings it into DevRev.", next: "voice" },
  { id: "voice", topic: "voice", ask: "How can a website listen?", also: ["what did you do at scrobits", "what is the website that listens"], words: ["listen", "voice", "scrobits", "speak"], answer: "You say what you want, and the page changes to match.", next: "pose" },
  { id: "pose", topic: "pose", ask: "How does a camera score yoga?", also: ["what did you do at manastik", "what is the yoga app", "what is the dementia app"], words: ["yoga", "camera", "pose", "manastik"], answer: "It finds your joints, and scores the pose while you hold it.", next: "good" },
  { id: "good", topic: "pose", ask: "Is it any good?", later: ["how good is it", "how accurate", "does it work"], words: ["accurate", "accuracy"], answer: "93% right in testing.", next: "building" },
  { id: "building", topic: "aroven", ask: "What are you building?", also: ["what is your startup", "what is aroven", "do you have side projects", "who is aditi", "who do you build it with"], later: ["with who", "with whom", "alone"], words: ["aroven", "startup", "product", "project", "aditi", "building", "side", "app"], answer: ["Aroven, with ", { text: "@aditipolkam", href: "https://aditipolkam.me/" }, "."], next: "purpose" },
  { id: "purpose", topic: "aroven", ask: "Who is Aroven for?", also: ["what does aroven do", "what is aroven for"], later: ["what is it for", "who is it for", "what does it do", "for who", "why"], words: ["coach", "athlete"], answer: "Coaches and athletes. Training, food and check-ins in one place.", next: "write" },
  { id: "auto", topic: "auto", ask: "What is AutoVoyce?", also: ["what is this", "how does this work", "is this autovoyce"], words: ["autovoyce", "youtube", "video"], answer: "It answers questions about YouTube videos. This small one only knows me.", next: "from" },
  { id: "play", topic: "flute", ask: "What do you play on the flute?", also: ["what music do you like", "what do you play"], words: ["flute", "music", "song", "classical", "bansuri", "instrument"], answer: "Classical music.", next: "why" },
  { id: "why", topic: "flute", ask: "Why the flute?", also: ["how do you relax", "what do you do after work", "what are your hobbies"], later: ["why", "why that"], words: ["relax", "hobby", "hobbies", "unwind"], answer: "It is how I switch off after a long day of building.", next: "coffee" },
  { id: "coffee", topic: null, ask: "Tea or coffee?", also: ["chai or coffee", "do you drink coffee"], words: ["tea", "coffee", "chai", "drink"], answer: "Coffee.", next: "now" },
  { id: "home", topic: "me", ask: "Where do you live?", also: ["which city are you in", "where are you now", "where are you based"], words: ["live", "city", "bengaluru", "bangalore", "based"], answer: "Bengaluru, India.", next: "from" },
  { id: "who", topic: "me", ask: "Who are you?", also: ["what is your name", "tell me about yourself", "introduce yourself"], words: ["name", "sanket", "yourself"], answer: "Sanket. An engineer who also designs.", next: "from" },
  { id: "studies", topic: "me", ask: "What did you study?", also: ["where did you go to university", "what is your degree", "did you go to college"], words: ["study", "studied", "degree", "college", "education", "master", "btech", "mtech"], answer: "Computer engineering. Then a master’s in data science and analytics.", next: "now" },
  { id: "curious", topic: null, ask: "What are you curious about?", also: ["what do you like to research", "what are you interested in", "what do you like"], words: ["curious", "research", "interest", "ai", "agent", "learn"], answer: "AI and muscle building. In AI: agents, voice, and how a prompt is written.", next: "building" },
  { id: "tools", topic: null, ask: "What do you code in?", also: ["which languages do you know", "what is your tech stack", "what tools do you use"], words: ["code", "language", "stack", "python", "typescript", "react", "tool", "program"], answer: "Python, TypeScript, JavaScript, C++, Java and R.", next: "devrev" },
  { id: "made", topic: "me", ask: "Who made this website?", also: ["who made this", "who built this site", "who designed this", "did you make this website", "did you build this yourself", "how was this website made", "how did you make this"], words: ["made", "designed", "designer", "site"], answer: "Sanket and Claude.", next: "tools" },
  { id: "write", topic: "mail", ask: "Can I write to you?", also: ["how do i contact you", "what is your email"], words: ["write", "contact", "email", "mail", "reach", "message", "linkedin"], answer: "Please do.", does: "write" },
  { id: "hire", topic: "mail", ask: "Can I hire you?", also: ["are you available", "are you looking for a job", "can we work together"], words: ["hire", "hiring", "available", "freelance"], answer: "Let’s talk.", does: "write", quiet: true },
  { id: "resume", topic: "cv", ask: "Can I see your résumé?", also: ["do you have a cv"], words: ["resume", "cv"], answer: "Yes. It is the last word of the letter.", next: "write", quiet: true },
  { id: "help", topic: null, ask: "What can I ask?", also: ["help", "what else"], words: ["help"], answer: "My work, the gym, the flute. Or press a word that is lit.", next: "from", quiet: true },
  { id: "real", topic: null, ask: "Are you an AI?", also: ["is this ai", "is this chat gpt", "are you real", "are you a bot"], words: ["bot", "chatgpt", "claude", "gpt", "robot"], answer: "No. Every answer here was written in advance.", next: "curious", quiet: true },
  { id: "hello", topic: null, ask: "Hello", also: ["hi", "hey", "how are you", "good morning", "namaste"], words: ["hello", "hi", "hey"], answer: "Hello. Go on, ask me something.", next: "from", quiet: true },
  { id: "thanks", topic: null, ask: "Thanks", also: ["thank you", "nice", "cool", "great"], words: ["thanks", "thank"], answer: "Any time.", next: "write", quiet: true },
  { id: "private", topic: null, ask: "Is that private?", also: ["how old are you", "are you single", "are you married", "do you have a girlfriend", "what is your salary", "how much do you earn"], words: ["age", "old", "single", "married", "girlfriend", "salary", "earn", "money", "phone"], answer: "That one I keep to myself.", next: "coffee", quiet: true },
];

/** The questions the empty line suggests at first, in turn. */
export const starters = ["from", "best", "building", "play", "coffee"];

export const opening = "Ask me something.";
export const unknown = "That’s not in the video.";
