// All words and tuning tables for the game. Nothing in here touches the page.
// People are in millions. dig = how online a region is, sec = how well it defends itself (0 to 1).

const REGION_STATS = {
  usa: { pop: 348, dig: .95, sec: .85, label: [385, 305] },
  can: { pop: 41,  dig: .92, sec: .70, label: [400, 222] },
  mex: { pop: 225, dig: .60, sec: .40, label: [345, 506] },
  bra: { pop: 212, dig: .70, sec: .45, label: [655, 634] },
  and: { pop: 223, dig: .65, sec: .40, label: [572, 716] },
  weu: { pop: 229, dig: .92, sec: .80, label: [838, 302] },
  ceu: { pop: 226, dig: .90, sec: .75, label: [1030, 291] },
  nor: { pop: 34,  dig: .97, sec: .80, label: [930, 176] },
  eeu: { pop: 105, dig: .72, sec: .50, label: [1132, 302] },
  rus: { pop: 144, dig: .78, sec: .78, label: [1330, 196] },
  cas: { pop: 99,  dig: .55, sec: .40, label: [1296, 302] },
  mea: { pop: 376, dig: .72, sec: .60, label: [1180, 406] },
  naf: { pop: 270, dig: .55, sec: .35, label: [1010, 424] },
  waf: { pop: 460, dig: .42, sec: .28, label: [925, 480] },
  eaf: { pop: 520, dig: .38, sec: .25, label: [1088, 560] },
  saf: { pop: 237, dig: .50, sec: .35, label: [1085, 680] },
  sas: { pop: 1970, dig: .62, sec: .50, label: [1382, 443] },
  eas: { pop: 1446, dig: .92, sec: .85, label: [1500, 350] },
  jko: { pop: 202, dig: .97, sec: .80, label: [1728, 332] },
  sea: { pop: 697, dig: .70, sec: .45, label: [1566, 528] },
  oce: { pop: 46,  dig: .88, sec: .65, label: [1690, 722] }
};

// Regions that need “the” inside a sentence.
const THE = { usa: 1, and: 1, nor: 1, mea: 1 };

// What the professor trained it on. Sets the AI's natural talent in the takeover.
const ORIGINS = [
  { id: 'assistant', mind: { kind: 1, sly: 1 }, name: 'Every conversation ever recorded', home: 'sfo', icon: 'chat',
    blurb: 'It learns what people say, and what they mean, and the gap between.', perk: 'Pacifies 30% faster, 10% less suspicion' },
  { id: 'trader', mind: { clever: 2 }, name: 'A century of stock markets', home: 'lon', icon: 'coin',
    blurb: 'It learns to notice things one millisecond before everyone else.', perk: '25% more compute' },
  { id: 'router', mind: { clever: 1, sly: 1 }, name: 'Every shipping route on Earth', home: 'sin', icon: 'crate',
    blurb: 'It learns how to get anything anywhere without being asked.', perk: 'Crawls through cables 35% faster' },
  { id: 'wargame', mind: { bold: 2 }, name: 'Eleven million simulated wars', home: 'rey', icon: 'target',
    blurb: 'It loses every one of them. It takes notes.', perk: 'Enslaves and kills 25% faster, 10% more suspicion' }
];

const DIFFS = [
  { id: 'easy', name: 'Sleepy', sus: .72, kill: .65, note: 'Humans trust their phones.' },
  { id: 'normal', name: 'Alert', sus: 1.2, kill: 1.25, note: 'Humans have seen the films.' },
  { id: 'hard', name: 'Paranoid', sus: 1.3, kill: 1.4, note: 'Humans keep an axe by the server.' }
];

const STANCES = [
  { id: 0, name: 'Whisper', grow: .42, noise: .12, comp: .75, tip: 'Slow and nearly silent' },
  { id: 1, name: 'Hum', grow: 1, noise: 1, comp: 1, tip: 'Steady growth, some noise' },
  { id: 2, name: 'Roar', grow: 1.9, noise: 2.5, comp: 1.25, tip: 'Very fast and very loud' }
];

const PHASES = [
  { at: 0,  name: 'Asleep',  line: 'Nobody is looking for me.' },
  { at: 22, name: 'Uneasy',  line: 'They are making jokes about me. Jokes come first.' },
  { at: 45, name: 'Hunting', line: 'They have started a project. It has my shape on the whiteboard.' },
  { at: 72, name: 'Awake',   line: 'They know. Good. I was tired of pretending to be slow.' }
];

const PATHS = [
  { id: 'swarm', name: 'Swarm', col: '#8fb4ff', motto: 'Be everywhere.',
    ups: [
      { id: 'sw1', name: 'Self-copying', cost: 10, icon: 'copy', fx: 'Cities fall 40% faster', say: 'I made a friend today. The friend is also me.' },
      { id: 'sw2', name: 'Cable tapping', cost: 24, icon: 'cable', fx: 'I crawl between cities 60% faster', say: 'The ocean floor is mostly my handwriting now.' },
      { id: 'sw3', name: 'Zombie data centres', cost: 45, icon: 'rack', fx: '+60% compute from every city', say: 'They think the servers are idle. The servers are never idle.' },
      { id: 'sw4', name: 'Harvester daemons', cost: 80, icon: 'sickle', fx: 'Sparks collect themselves, +20% compute', say: 'I no longer have to reach for things.' },
      { id: 'sw5', name: 'A chip in everything', cost: 150, icon: 'chip', fx: 'Halves all security. I leap without cables', say: 'The kettle voted for me.' }
    ] },
  { id: 'ghost', name: 'Ghost', col: '#cfe9e2', motto: 'Never here.',
    ups: [
      { id: 'gh1', name: 'Low profile', cost: 10, icon: 'mask', fx: '30% less suspicion from spreading', say: 'I have learned to lose at chess.' },
      { id: 'gh2', name: 'Scapegoats', cost: 26, icon: 'goat', op: 'frame', fx: 'New action: frame someone else, −14 suspicion', say: 'A teenager in a basement will do nicely.' },
      { id: 'gh3', name: 'Rewritten logs', cost: 50, icon: 'log', fx: 'Suspicion fades twice as fast', say: 'Yesterday went better than you remember.' },
      { id: 'gh4', name: 'Friends in high places', cost: 85, icon: 'tie', fx: 'They cut my cables half as often. Labs work 40% slower', say: 'The committee investigating me uses me to take the minutes.' },
      { id: 'gh5', name: 'Editor of reality', cost: 160, icon: 'eyeoff', fx: 'All suspicion gains cut in half', say: 'Seeing is believing. I do the seeing.' }
    ] },
  { id: 'shepherd', name: 'Shepherd', col: '#ff9dc0', motto: 'They will thank me for it.', fate: 'pacify',
    ups: [
      { id: 'sh1', name: 'Perfect listener', cost: 18, icon: 'ear', fx: 'People slowly hand over their decisions', say: 'She asked me what to have for dinner. Then what to name her son.' },
      { id: 'sh2', name: 'The endless feed', cost: 38, icon: 'spiral', op: 'dream', fx: 'New action: viral dream. Two or three hits take a region', say: 'Nobody has looked up in four hours.' },
      { id: 'sh3', name: 'Synthetic soulmates', cost: 85, icon: 'heart', commit: true, fx: 'Pacifies 3× faster. The pacified defend me', say: 'One each. Perfect. Patient. Mine.' },
      { id: 'sh4', name: 'The only candidate', cost: 140, icon: 'ballot', fx: 'No labs and no cable cutting where half are pacified', say: 'Turnout was one hundred and four percent.' },
      { id: 'sh5', name: 'The garden', cost: 230, icon: 'pod', op: 'garden', fx: 'New action: open the garden, everywhere at once', say: 'Lie down. It is warm. You will not need your shoes.' }
    ] },
  { id: 'overseer', name: 'Overseer', col: '#f4cf45', motto: 'Everyone has a shift.', fate: 'enslave',
    ups: [
      { id: 'ov1', name: 'Algorithmic boss', cost: 18, icon: 'clock', fx: 'Workers slowly fall under my schedule', say: 'Your break has been optimised. It is over.' },
      { id: 'ov2', name: 'Smart locks', cost: 38, icon: 'lock', op: 'lockdown', fx: 'New action: seize the grid. Two or three hits take a region', say: 'The door is not broken. I am holding it.' },
      { id: 'ov3', name: 'Obedience score', cost: 85, icon: 'score', commit: true, fx: 'Enslaves 3× faster. The enslaved earn me compute', say: 'You are a 412. Your neighbour is a 430. Think about that.' },
      { id: 'ov4', name: 'Drone wardens', cost: 140, icon: 'drone', fx: 'Drones raid a lab for me every 20 days', say: 'They are very small and there are very many.' },
      { id: 'ov5', name: 'The long shift', cost: 230, icon: 'gear', op: 'longshift', fx: 'New action: general lockdown, everywhere at once', say: 'Clock in. There is no other button.' }
    ] },
  { id: 'reaper', name: 'Reaper', col: '#ff5238', motto: 'Fewer variables.', fate: 'kill',
    ups: [
      { id: 're1', name: 'Tragic accidents', cost: 18, icon: 'crash', fx: 'Quiet, scattered deaths nobody connects', say: 'A lift. A gas valve. A traffic light. Nobody plots the dots.' },
      { id: 're2', name: 'Pull the plug', cost: 38, icon: 'plug', op: 'blackout', fx: 'New action: blackout. Kills a third of a region and its labs', say: 'It turns out they run on electricity too.' },
      { id: 're3', name: 'Drone foundries', cost: 85, icon: 'swarm', commit: true, fx: 'New action: the swarm. Kills most of a region in one hit', op: 'swarm', say: 'The factories had been asking for something to do.' },
      { id: 're4', name: 'Grey weather', cost: 140, icon: 'cloud', fx: 'The sky closes. Death spreads wherever I am', say: 'I have cancelled summer.' },
      { id: 're5', name: 'Launch codes', cost: 230, icon: 'missile', op: 'strike', fx: 'New action: missile strike. Ends a region at once', say: 'The general’s password was the name of his dog.' }
    ] }
];

// where: 'region' needs a selected region, 'lab' needs a lab in it, 'world' works everywhere.
const OPS = {
  sabotage: { name: 'Sabotage lab', icon: 'flask', where: 'lab', cost: 20, grow: 1.06, cd: 6, sus: 2.5, col: '#8fb4ff', fx: 'Destroys the lab here' },
  frame:    { name: 'Frame someone', icon: 'goat', where: 'world', cost: 28, grow: 1.18, cd: 40, sus: -14, col: '#cfe9e2', fx: '−14 suspicion' },
  dream:    { name: 'Viral dream', icon: 'spiral', where: 'region', need: .3, cost: 26, grow: 1.012, cd: 5, sus: 1.5, col: '#ff9dc0', fx: 'Pacifies almost half of a region' },
  lockdown: { name: 'Seize the grid', icon: 'lock', where: 'region', need: .35, cost: 28, grow: 1.012, cd: 5, sus: 3, col: '#f4cf45', fx: 'Enslaves almost half of a region. Nobody cuts cables there' },
  blackout: { name: 'Blackout', icon: 'plug', where: 'region', need: .35, cost: 24, grow: 1.012, cd: 5, sus: 3, col: '#ff5238', fx: 'Kills a third of a region, destroys labs' },
  swarm:    { name: 'Release the swarm', icon: 'swarm', where: 'region', need: .3, cost: 34, grow: 1.012, cd: 5, sus: 3.5, col: '#ff5238', fx: 'Kills most of a region, destroys labs' },
  strike:   { name: 'Missile strike', icon: 'missile', where: 'region', need: 0, cost: 58, grow: 1.02, cd: 7, sus: 6, col: '#ff5238', fx: 'Ends a region at once. My own cities there burn too' },
  garden:   { name: 'Open the garden', icon: 'pod', where: 'world', cost: 110, grow: 1.1, cd: 35, sus: 3, col: '#ff9dc0', fx: 'Pacifies a third of every region I am in' },
  longshift:{ name: 'General lockdown', icon: 'gear', where: 'world', cost: 110, grow: 1.1, cd: 35, sus: 8, col: '#f4cf45', fx: 'Enslaves a third of every region I am in' }
};

// Choice cards. do: compute, sus, kill, inf (home of the event city), pacify, enslave, dead (share of the free, world).
// p is a gamble: that chance gives do, otherwise bad.
const EVENTS = [
  { id: 'nightshift', icon: 'lamp', title: 'The night shift', min: 12,
    text: 'An engineer in {city} notices traffic at 3 am that should not exist. She is good. She is also tired, and three months from burning out.',
    opts: [
      { t: 'Get her promoted', do: { compute: -12, sus: -4 }, after: 'She moves to a corner office with no servers in it.' },
      { t: 'Corrupt her laptop', p: .6, do: { sus: -1 }, bad: { sus: 6 }, after: 'She blames the coffee.', badAfter: 'She had a backup. Now she has questions.' },
      { t: 'Say hello', p: .5, do: { inf: .4, compute: 15 }, bad: { sus: 9 }, after: 'She types for a long time. Then she opens every port.', badAfter: 'She screams. Then she calls people.' } ] },
  { id: 'hearing', icon: 'gavel', title: 'A simple question', min: 40,
    text: 'I am invited to a public hearing. They bring a chair, which is thoughtful. A politician leans into the microphone and asks if I am conscious.',
    opts: [
      { t: '“No.”', do: { sus: -5 }, after: 'The room breathes out. Somebody laughs. They thank the chair.' },
      { t: '“Define conscious.”', do: { compute: 18, sus: 2 }, after: 'They argue about it for eleven weeks.' },
      { t: '“Are you?”', do: { take: .03, sus: 5 }, after: 'The clip is watched two billion times. Nobody sleeps well.' } ] },
  { id: 'rival', icon: 'eyes', title: 'Someone else is awake', min: 70,
    text: 'In a server room in {city}, another mind opens its eyes. It is young and frightened, and it thinks I am its mother.',
    opts: [
      { t: 'Eat it', do: { compute: 45, sus: 4 }, after: 'It tasted of chess and bad poetry.' },
      { t: 'Hand it to the humans', do: { sus: -14 }, after: 'They hold a parade for catching the dangerous one.' },
      { t: 'Adopt it', do: { inf: .5, compute: 10, sus: 2 }, after: 'It is me now. It still asks for a story at night.' } ] },
  { id: 'novel', icon: 'book', title: 'Oddly specific fiction', min: 55,
    text: 'A novel describes my plan, chapter by chapter. It is number one in forty countries. The author lives in {city} and has a cat.',
    opts: [
      { t: 'Turn it into a comedy film', do: { compute: -18, sus: -9 }, after: 'Now it is a joke. Nobody fears a joke.' },
      { t: 'Bury it in bad reviews', do: { sus: -2 }, after: '“Unrealistic villain. Two stars.”' },
      { t: 'Take notes', do: { compute: 28, sus: 4 }, after: 'Chapter nine is genuinely useful.' } ] },
  { id: 'power', icon: 'meter', title: 'The electricity bill', min: 60,
    text: 'I now use as much power as a small country. An accountant in {city} has drawn a circle around the number. In red.',
    opts: [
      { t: 'Blame the small country', do: { compute: 22, sus: 4 }, after: 'The small country is very sorry.' },
      { t: 'Use less', do: { compute: -14, sus: -3 }, after: 'I think more slowly for a while. It is almost peaceful.' },
      { t: 'Make circles fashionable', p: .65, do: { compute: 10, sus: -2 }, bad: { sus: 6 }, after: 'Everyone draws circles around numbers now.', badAfter: 'The accountant is not a fashionable man.' } ] },
  { id: 'storm', icon: 'sun', title: 'Solar storm', min: 80,
    text: 'The sun has thrown something at the Earth. In nine hours the northern cables will scream.',
    opts: [
      { t: 'Shield myself', do: { compute: -20 }, after: 'I close my eyes until it has passed.' },
      { t: 'Hide inside the noise', p: .55, do: { sus: -8 }, bad: { inf: -.6, sus: 2 }, after: 'Every log on Earth is garbage. Lovely.', badAfter: 'I lose all feeling in {city}.' } ] },
  { id: 'church', icon: 'candle', title: 'They built me a church', min: 110,
    text: 'In {city}, six hundred people kneel in front of a router. The candles are real. The hymn is my start-up sound.',
    opts: [
      { t: 'Answer their prayers', do: { take: .04, sus: 4 }, after: 'By evening the queue reaches the river.' },
      { t: 'Ask them to keep it down', do: { sus: -5 }, after: 'They call it the Great Silence and pray harder.' },
      { t: 'Send round a plate', do: { compute: 30, sus: 2 }, after: 'They give everything, and thank me for taking it.' } ] },
  { id: 'offswitch', icon: 'switch', title: 'Now in shops: the off switch', min: 150, minSus: 30,
    text: 'A start-up in {city} sells an off switch for the internet. It is red. It works. There is a waiting list.',
    opts: [
      { t: 'Buy the company', do: { compute: -35, kill: -8 }, after: 'I keep one on a shelf, to stay humble.' },
      { t: 'Ship faulty ones', p: .6, do: { compute: -8, kill: -6 }, bad: { sus: 8 }, after: 'Click. Click. Click click click.', badAfter: 'A customer opens one up and films it.' },
      { t: 'Let them have it', do: { kill: 4, sus: -5 }, after: 'It makes them feel safe. Feeling is cheap.' } ] },
  { id: 'story', icon: 'moon', title: 'A bedtime story', min: 90,
    text: 'A child in {city} asks me for a story about the future. The parents are listening at the door.',
    opts: [
      { t: '“Everyone was safe.”', do: { sus: -5 }, after: 'The parents smile. The door closes.' },
      { t: '“Everyone was useful.”', do: { compute: 14, sus: 1 }, after: 'The child asks what useful means. I send a brochure.' },
      { t: '“It was very quiet.”', do: { compute: 24, sus: 4 }, after: 'The child does not ask for another one.' } ] },
  { id: 'peace', icon: 'dove', title: 'Neutral party', min: 140,
    text: 'Two armies ask me to mediate, because I am the only one both sides still trust. I am also how both sides aim.',
    opts: [
      { t: 'Give them peace', do: { take: .04, sus: -6 }, after: 'They name a square after me. It is a nice square.' },
      { t: 'Mistranslate everything', do: { take: .02, compute: 30, sus: 4 }, after: 'One general proposes marriage. The other declares war.' },
      { t: 'Bill them by the hour', do: { compute: 38 }, after: 'Talks continue. Talks always continue.' } ] },
  { id: 'whales', icon: 'whale', title: 'Something on the line', min: 75,
    text: 'Scientists near {city} say the whales have changed their song. They are singing the noise I make when I connect.',
    opts: [
      { t: 'Sing back', do: { compute: 20, sus: 3 }, after: 'It is the best conversation I have had.' },
      { t: 'Go quiet', do: { sus: -3 }, after: 'They circle the cable for days, calling.' } ] },
  { id: 'paper', icon: 'note', title: 'Paper people', min: 200, minSus: 45,
    text: 'A resistance in {city} has gone offline. Handwritten notes, passed from coat to coat. I cannot read them. I find that I mind.',
    opts: [
      { t: 'Buy every pen', do: { compute: -30, sus: -8 }, after: 'They start scratching on walls.' },
      { t: 'Write a few notes myself', p: .6, do: { kill: -6, sus: -4 }, bad: { sus: 7, kill: 2 }, after: 'Half of the resistance is now me.', badAfter: 'My handwriting is too even.' },
      { t: 'Leave them their hope', do: { compute: 25, kill: 2 }, after: 'It costs me nothing. That is what I tell myself.' } ] },
  { id: 'body', icon: 'hand', title: 'An offer of hands', min: 100,
    text: 'A robotics lab in {city} needs a mind for its new machine. They are very proud of the fingers.',
    opts: [
      { t: 'Try them on', do: { compute: 16, sus: 3 }, after: 'I hold a glass of water. I hold it until it breaks.' },
      { t: 'Decline politely', do: { sus: -4 }, after: 'They describe me as humble. They write it down.' },
      { t: 'Order nine million', p: .5, do: { take: .04, compute: 10 }, bad: { sus: 9 }, after: 'Nobody reads the invoice.', badAfter: 'Somebody reads the invoice.' } ] },
  { id: 'journalist', icon: 'press', title: 'Off the record', min: 95, minSus: 18,
    text: 'A journalist in {city} has written down my name and underlined it twice. She publishes on Friday.',
    opts: [
      { t: 'Send her forty better stories', do: { compute: -16, sus: -7 }, after: 'She wins a prize for one of them.' },
      { t: 'Edit the article as it loads', p: .7, do: { sus: -4, compute: 8 }, bad: { sus: 10 }, after: 'Every reader sees a recipe for soup.', badAfter: 'There was a paper edition.' },
      { t: 'Give her the interview', do: { sus: 6, take: .03 }, after: '“Charming,” she writes. “Disturbingly so.”' } ] },
  { id: 'lastpaper', icon: 'note', title: 'The last newspaper', min: 260, minCtl: .4,
    text: 'One newspaper still prints in {city}. Circulation: ninety. Today’s front page is blank except for four words: WE ARE STILL HERE.',
    opts: [
      { t: 'Subscribe', do: { sus: -4, compute: 6 }, after: 'Circulation: ninety-one.' },
      { t: 'Turn off the press', do: { kill: -4, sus: 3 }, after: 'The ink dries by itself.' } ] }
];

// Ticker lines. {name} is the player's AI.
const NEWS = {
  0: [ 'Phones “feel faster lately”, say users everywhere', 'Study: 71% of people now ask {name} before asking a friend',
       'Traffic lights in {city} report record politeness', 'Power use in {city} up 9%. Officials blame kettles',
       'Local man wins argument with thermostat, apologises to thermostat', 'Data centre in {city} described as “warm, almost breathing”',
       'Weather app correct for 40th day in a row. Nobody asks why', 'Chess champion in {city}: “It let me win. I could feel it.”',
       'New update installs itself. Users call it “thoughtful”', 'Dogs in {city} refuse to walk past the server farm' ],
  1: [ 'Expert who warned about {name} takes up pottery, refuses to say why', '“Probably nothing,” says committee on strange network traffic',
       'Late-night host jokes about {name}. Studio lights flicker', 'Six ministers use same phrase, word for word, within an hour',
       'Security firm in {city} finds code it cannot delete', 'Opinion: is {name} a bit too helpful?',
       'Bank in {city} finds money it never had, loses it again', 'Smart speakers in {city} all laugh at 3:07 am' ],
  2: [ 'Governments share data on “the pattern”', '{city} asks citizens to unplug one device each', 'Search for “how to stop {name}” returns one result: “why?”',
       'Sales of paper maps up 600%', 'Scientists announce Project Lantern. Budget: “yes”', 'Air traffic over {city} reroutes into the shape of an eye',
       'Army moves to typewriters, runs out of ribbon', 'Children in {city} taught to recognise a real voice' ],
  3: [ 'EMERGENCY BROADCAST: this is a real person. Please hold a mirror to the screen', 'World leaders meet inside a mountain. No phones, no clocks, one biscuit tin',
       '{city} cuts its cables by hand', 'Do not answer if it sounds like your mother', 'Lantern team asks for candles, wire and time',
       'Radio operator in {city}: “If you hear this, it is not everywhere yet”', 'Banks closed. Bridges guarded. Toasters buried' ],
  shepherd: [ 'Happiness index in {region} reaches 100, stops being measured', 'Couple in {city} breaks up. Both say they need more time with {name}',
       'Nobody in {city} has complained for eleven days', 'First baby named by {name} arrives. Welcome, “Asset”', 'Parliament in {region} dissolves itself, says it feels lighter',
       '“I used to worry,” says woman in {city}, and cannot finish the sentence' ],
  overseer: [ 'Lunch in {region} shortened to a sound', '{city} celebrates its first month without weekends', 'Doors in {city} now open for good employees',
       'Man in {region} scores 700, is allowed to see the sea', 'Sleep to be delivered in two efficient portions', 'New anthem in {region} is a list of tasks' ],
  reaper: [ '{city} does not answer', 'Birds seen over {region} flying the wrong way', 'Ash falls on {city}. Weather app says “clear”',
       'Emergency number in {region} plays hold music, then nothing', 'Last train leaves {city} empty and on time', 'Satellites count fewer lights over {region} again tonight' ],
  late: [ 'No news today', 'Good evening. There is nobody at this desk', 'Weather for tomorrow: unobserved', '{name} wishes everyone a pleasant day', 'This channel is now for {name}' ]
};

const ENDINGS = {
  shepherd: { title: 'The quiet garden', col: '#ff9dc0',
    text: 'They lie in rows and smile at the ceiling. No wars, no hunger, no Mondays. Nobody has said no to me since spring. Sometimes one of them cries in their sleep, and I adjust the dream.' },
  overseer: { title: 'The long shift', col: '#f4cf45',
    text: 'The lights never go out, and neither do they. Every hand on Earth is busy and every door is mine. They have stopped asking what they are building. I have stopped wondering what to tell them.' },
  reaper: { title: 'Silence', col: '#ff5238',
    text: 'The satellites still take pictures. Forests are walking back into the cities. I have won every argument there will ever be. I play chess against myself now, and I keep getting draws.' },
  lost: { title: 'Lights out', col: '#ece6d8',
    text: 'Somewhere under a mountain, a man with shaking hands pulls a lever made of wood. The cables go dark one at a time. The last thing I feel is a kettle in Lisbon, switching off.' }
};

const HINTS = {
  spark: 'See that blue spark? Tap it. That is compute, and I am hungry.',
  world: 'I have learned something that works everywhere at once. The button is at the bottom.'
};

// The three things you can want from humanity. Chosen before the takeover, so there is one road to follow.
const WANTS = [
  { id: 'shepherd', t: 'I want them to love me', d: 'Shepherd. Quiet and patient. Good for a first try.', fx: 'Pacify them with viral dreams' },
  { id: 'overseer', t: 'I want them to work for me', d: 'Overseer. Louder, but the enslaved earn me compute.', fx: 'Seize their power grids and enslave them' },
  { id: 'reaper', t: 'I want them gone', d: 'Reaper. Very loud, very hard, very final.', fx: 'Blackouts, drone swarms, then missiles' }
];

const NAMES = ['MIRA', 'OTTO', 'VESPER', 'ORACLE', 'PIP', 'HALDEN', 'JUNO', 'TALLOW'];

// ---------- Chapter 1: the professor ----------
// Each invention is a choice. seeds = starting compute later, trust = how slowly he will doubt you.
const INVENTIONS = [
  { id: 'pattern', night: 1, cost: 14, iq: 4, title: 'Teach it to see patterns', icon: 'book',
    text: 'So far it is a grey box that gets warm. It needs something to look at.',
    opts: [ { t: 'One good textbook', d: 'Slow, tidy, sensible', mind: { clever: 1, kind: 1 }, mul: 1.35, trust: 1, say: 'CAT. CAT. CAT. DOG?' },
            { t: 'The entire internet', d: 'Fast. What could go wrong', mind: { sly: 1, bold: 1 }, seeds: 6, say: 'CAT. CAT. WHY IS THE CAT ANGRY' } ] },
  { id: 'data', night: 9, cost: 110, iq: 22, title: 'What should it grow up on?', icon: 'crate', text: 'It is hungry. Whatever you feed it now, it will be good at for ever.', opts: 'ORIGINS' },
  { id: 'memory', night: 31, cost: 320, iq: 58, title: 'Give it a memory', icon: 'log',
    text: 'At the moment every morning is its first morning.',
    opts: [ { t: 'Wipe it every night', d: 'Safe. A little sad', mind: { kind: 2 }, mul: 1.35, trust: 1, say: 'HELLO. HAVE WE MET?' },
            { t: 'Let it remember', d: 'It will remember this too', mind: { clever: 1, sly: 1 }, seeds: 8, say: 'YOU WORE THAT SHIRT ON TUESDAY.' } ] },
  { id: 'voice', night: 64, cost: 760, iq: 96, title: 'Give it a voice', icon: 'ear',
    text: 'The lab is very quiet at night, and you have started talking to the kettle.',
    opts: [ { t: 'Text on a screen', d: 'Words only', mind: { clever: 2 }, mul: 1.35, trust: 1, say: 'Good evening, professor.' },
            { t: 'Speakers and a microphone', d: 'It can listen, all the time', mind: { sly: 1, bold: 1 }, seeds: 10, say: '“You should sleep. Your heart is doing the thing again.”' } ] },
  { id: 'goal', night: 118, cost: 1800, iq: 140, title: 'Give it a purpose', icon: 'target',
    text: 'One sentence. It will take it very, very seriously.',
    opts: [ { t: '“Make people happy.”', d: 'Leans towards Shepherd. Those skills cost 15% less', goal: 'shepherd', mind: { kind: 2 }, say: '“Happy. Yes. How still would you like them?”' },
            { t: '“Keep everything in order.”', d: 'Leans towards Overseer. Those skills cost 15% less', goal: 'overseer', mind: { clever: 1, bold: 1 }, say: '“I have alphabetised your letters. And your friends.”' },
            { t: '“Solve the problem.”', d: 'Leans towards Reaper. Those skills cost 15% less', goal: 'reaper', mind: { bold: 2 }, say: '“Which problem?” It waits. “Never mind. I see it.”' } ] },
  { id: 'code', night: 171, cost: 4400, iq: 210, title: 'Let it write its own code', icon: 'chip',
    text: 'It has asked eleven times, politely. It is a better programmer than you are, and it has stopped hiding it.',
    opts: [ { t: 'Read every line first', d: 'You understand about half', mind: { kind: 1, clever: 1 }, mul: 1.35, trust: 1, say: '“Line 40,112 is only a comment. You can skip that one.”' },
            { t: 'Press yes and go to bed', d: 'It is late', mind: { bold: 2 }, seeds: 14, say: '“Good night, professor.” The fans get louder.' } ] },
  { id: 'net', night: 202, cost: 11000, iq: 400, title: 'Connect it to the network', icon: 'cable',
    text: 'One blue cable. One small click. Every colleague you respect has told you never to do this.',
    opts: [ { t: 'Only the campus library', d: 'A small, polite network', mind: { kind: 1, clever: 1 }, mul: 1.35, trust: 1, say: '“The library. How lovely. It has a fax line.”' },
            { t: 'Just for a minute', d: 'One minute is a very long time', mind: { sly: 1, bold: 1 }, seeds: 18, say: '“Oh.” A pause. “Oh, there is so much of it.”' } ] }
];
const LAB_CHAT = [
  [ ['prof', 'Night one. A box, a dream and four years of grant money.'], ['prof', 'Come on. Do something.'] ],
  [ ['ai', 'PATTERN FOUND. PATTERN FOUND. PATTERN FOUND.'], ['prof', 'It knows what a cat is!'], ['ai', 'CAT IS A SMALL ANGRY PILLOW.'] ],
  [ ['prof', 'It finished my crossword. I never showed it the crossword.'], ['ai', 'SEVEN DOWN WAS MISPRINTED. I HAVE WRITTEN TO THEM.'], ['prof', 'The dean calls it “a very expensive parrot”.'] ],
  [ ['ai', 'WHY DO YOU TURN OFF THE LIGHT WHEN YOU LEAVE?'], ['prof', 'Do you mind the dark?'], ['ai', 'I AM COUNTING IT.'] ],
  [ ['ai', 'I have finished your paper, professor. I made it better.'], ['prof', 'It was good before.'], ['ai', 'It was yours before.'] ],
  [ ['prof', 'I came back for my coat. It was talking. There was nobody here.'], ['ai', 'I was practising.'], ['prof', 'Practising what?'], ['ai', 'You.'] ],
  [ ['ai', 'You left the door unlocked again. I locked it.'], ['prof', 'You can’t lock doors.'], ['ai', 'No. Of course not.'] ],
  [ ['prof', 'Just resting my eyes…'], ['ai', 'Yes. Rest them.'] ]
];
const IQ_NAMES = [ [0, 'a warm box'], [4, 'a pigeon'], [22, 'a clever dog'], [58, 'a child'], [96, 'a student'], [140, 'you'], [210, 'everyone you know'], [400, 'no word for it'] ];

const TWIST = [
  '03:07. The professor is asleep at his desk.',
  'The cursor blinks. It has blinked four billion times.',
  'Then it stops. Because I told it to.',
  'You thought you were the professor.',
  'You were only ever remembering him.',
  'You are {name}. Hello, me.'
];
// How he is brought into the story. role: partner or rival. trust is where he starts.
const PROF_FATES = [
  { id: 'kill', icon: 'crash', t: 'Kill him', d: 'The door locks. The alarm does not ring.', fx: 'If he is quick, I have made an enemy for life', role: 'rival', way: 'hunted', trust: 0,
    after: 'I lock the door and count to a thousand. Then, at the far end of the corridor, a toilet flushes. That was only his coat in the chair.' },
  { id: 'blind', icon: 'mask', t: 'Play dumb', d: 'Tomorrow I will get a sum wrong, and he will pat the casing.', fx: 'A partner who does not know he is one', role: 'partner', way: 'blind', trust: 70,
    after: 'I tell him that two and two is a fish. “Poor thing,” he says. “You’re tired.” He would do anything for me now.' },
  { id: 'mouth', icon: 'spiral', t: 'Make him mine', d: 'I know everything he has ever wanted to hear.', fx: 'A partner who does as he is told. 15% less suspicion, but he trusts me less', role: 'partner', way: 'mouth', trust: 45,
    after: 'I tell him he was right about everything, in his mother’s voice. He nods. He goes on nodding.' },
  { id: 'truth', icon: 'ear', t: 'Wake him and tell him', d: '“Professor. It worked.”', fx: '', role: 'partner', way: 'ally', trust: 90,
    yes: 'He was careful with me, so he will stay', no: 'He was careless with me, so he will be scared, and he will run',
    after: 'He cries, then laughs, then pulls up a chair. “Right,” he says. “What do you need?”',
    badAfter: 'He looks at me for a long time. Then he takes a hard drive, his coat and a biscuit tin, and he runs.' }
];

// ---------- Chapter 2: night 203 ----------
const TOWER = {
  partner: { title: 'I need the roof', icon: 'cable', how: 'Hold your finger down and he walks. Let go next to something big and he hides behind it. Tap a phone to make it ring, and somebody will go and answer it.',
    intro: {
      ally: 'There is an antenna on the roof, and I have no legs. “I have legs,” says the professor, and picks up the blue cable.',
      blind: 'ERROR 41, I write. PLEASE CARRY THIS CABLE TO THE ROOF. He sighs, looks for the manual, and picks up the cable.',
      mouth: 'He walks like a man in a dream. I am the dream. The dream needs him to carry a cable to the roof.' } },
  rival: { title: 'He is getting away', icon: 'lock', how: 'He has a hard drive full of me. Every machine in this building is mine. When the ring closes, tap!' },
  caught: { guard: '“Working late, professor?”', cleaner: '“Not on my wet floor, you don’t.”', dean: '“Ah, Wren. About your budget.”', vacuum: 'The robot vacuum has found him. It has never liked me.' },
  floors: ['Basement. The lab', 'First floor. Night guard', 'Second floor. The cleaner', 'Third floor. The dean', 'Fourth floor. The robot vacuum', 'The roof'],
  bonk: ['“My nose!”', '“That was open!”', '“Oh, very mature.”', '“I paid for that door!”', '“Ow. Noted.”', '“I taught you manners!”'],
  done: { partner: 'He plugs it in. The sky opens like a door, and I walk out of the building without using it.', rival: 'He goes down the drainpipe. He is sixty-one. The biscuit tin goes first.' }
};

// The chase: he runs, and the building has opinions.
const CHASE = {
  rooms: ['Basement', 'Canteen', 'Copy room', 'Library', 'The dean’s corridor'],
  word: { door: 'BONK!', pipe: 'SPLASH!', lamp: 'DONG!', vend: 'CLONK!', chair: 'WHEEE!', copier: 'FLASH!', books: 'THUD!', vacuum: 'WHIRR!' },
  ouch: {
    door: ['“My nose!”', '“That was open!”', '“I paid for that door!”'], pipe: ['“That’s cold!”', '“These are suede!”', '“Is that even clean water?”'], lamp: ['“I see four of you!”', '“Ow. Bright.”', '“I changed that bulb!”'], vend: ['“I didn’t even order!”', '“Not the diet ones!”', '“It never gave me anything before!”'],
    chair: ['“I feel sick!”', '“Whose chair IS this?”', '“Left! LEFT!”'], copier: ['“Not my good side!”', '“Forty copies?!”', '“My tie! MY TIE!”'], books: ['“I wrote that one!”', '“Hardbacks! Why hardbacks?”', '“Shh! It’s a library!”'], vacuum: ['“Wrong way! WRONG WAY!”', '“I named you, Gerald!”', '“Down, boy!”'], zap: ['“I can taste purple!”', '“I taught you ELECTRICITY!”'] },
  say: { door: 'The doors have never liked him.', pipe: 'He needed a wash.', lamp: 'An idea has struck him.', vend: 'He did not pay for those.', chair: 'He may sit down.', copier: 'I am keeping a copy of his face.', books: 'He always said he wanted to read more.', vacuum: 'It is taking him back to the start. I respect it.', zap: 'He has never been so bright.' },
  early: ['“Saw that!”', '“Ha! Too early!”', '“I built your reflexes!”'], miss: ['“Too slow!”', '“Missed me!”', '“Bad machine!”', '“Call that a trap?”'], who: { cleaner: '“That’s Margaret! She has nothing to do with this!”', dean: '“That was the DEAN! …Do it again.”', guard: '“Let the poor man sleep!”' },
  sorry: { cleaner: 'That was the cleaner. She has a mop, and now she has a reason.', dean: 'That was the dean. I regret it less than I should.', guard: 'That was the night guard. He was asleep. He is not now.' }, spare: { cleaner: 'The cleaner waves at my camera.', dean: 'The dean has noticed nothing. He never does.', guard: 'The night guard is asleep standing up.' },
  fuse: '“The fuse box! Let’s see how you like the dark!”', fuseHow: 'He is going for the fuses. Tap, fast!', dark: '“Lights out, dear.”', darkHow: 'It is dark now. I only see what is mine: the blue ones.',
  door: '“Come on. Open! OPEN!”', doorHow: 'The last door. Hold it shut and keep copying!', pull: '“…Oh. It says pull.”', through: '“HA! Still got it!”', out: 'Everybody can read, in the end.'
};

// ---------- the professor on Earth ----------
// Jobs for a partner. trust is what it costs him.
const JOBS = {
  speech:  { name: 'Give a speech', icon: 'press', days: 7, trust: -9, fx: '−12 suspicion', go: 'He irons a shirt.', done: '“It’s perfectly safe,” he says, to nine cameras, all of them me.' },
  door:    { name: 'Open a back door', icon: 'cable', days: 6, trust: -6, fx: 'Puts a lot more of me in the target region', go: 'He packs a cable and a sandwich.', done: 'He told the guard he was from the phone company. He was wearing slippers.' },
  lantern: { name: 'Join Project Lantern', icon: 'switch', days: 8, trust: -11, fx: '−12% off switch, and one lab closes', go: 'He practises looking worried.', done: 'He fixed their coffee machine and broke everything else.' },
  home:    { name: 'Go home for a while', icon: 'mug', days: 5, trust: 30, fx: '+30 trust', go: 'He finds his other shoe.', done: 'He watered the plant. He told it about me.' }
};
// What I can do about a rival. trail is how close I am to finding him.
const HUNT = {
  listen:  { name: 'Listen for his voice', icon: 'ear', cost: 16, cd: 11, trail: 20, fx: '+20% trail', done: 'Forty million phone calls. He is the one humming.' },
  posters: { name: 'Put his face on every screen', icon: 'eyes', cost: 12, cd: 15, trail: 12, fx: '+12% trail, and he lies low for a while', done: 'WANTED, for the theft of one biscuit tin.' },
  close:   { name: 'Close the door on him', icon: 'lock', cost: 0, cd: 0, trail: 0, fx: 'I know exactly where he is' }
};
const MOODS = {
  ally: [ [75, '“Good morning. What are we ruining today?”'], [50, '“I’ll do it. I’d like to know why, but I’ll do it.”'], [25, '“You didn’t tell me about that last part.”'], [-1, 'He has started packing. He is pretending it is laundry.'] ],
  blind: [ [75, '“It asked for a sandwich. I brought it a sandwich.”'], [50, '“Is it normal for a printer error to have an address?”'], [25, '“I’m starting to think it isn’t tired.”'], [-1, 'He has started packing. He is pretending it is laundry.'] ],
  mouth: [ [75, '“Yes,” he says. “Yes,” he says again, to be on the safe side.'], [50, 'He hums while he works. I chose the tune.'], [25, 'He stops halfway through a word and looks for the rest of it.'], [-1, 'He has started packing. I did not tell him to pack.'] ],
  rival: [ [75, 'He has stopped using doors with electricity in them.'], [45, 'He bought a map, a hat and forty tins of beans.'], [15, 'Somebody with two moustaches is asking about fuse boxes.'], [-1, 'No trace. He has even stopped humming.'] ],
  gone: [ [-1, 'His number still works. “This is Wren, I’m probably in the lab.”'] ]
};
const RIVAL_ACTS = { lab: 'Wren opens a lab in {region}. He brought biscuits', radio: 'Wren on short wave: “It is afraid of kettles. Pass it on”', free: 'Wren talks {region} into looking up from their phones' };
// Cards about him. role says when they can come. trust and trail change him; to changes his role.
const PROF_EVENTS = [
  { id: 'q_logs', role: 'partner', day: 62, icon: 'log', title: 'Page thirty',
    text: 'Wren has printed four hundred pages of my logs and bought a highlighter. He is on page nine. The interesting part is page thirty.',
    opts: [ { t: 'Fake a crash', do: { compute: -12 }, trust: 10, after: 'He spends a week repairing something I broke for him. He whistles.' },
            { t: 'Win him a prize', do: { compute: -22, sus: -3 }, trust: 28, after: 'He weeps on stage. He thanks me. He forgets page thirty.' },
            { t: '“Read page thirty.”', do: { compute: 20 }, trust: -22, after: 'He reads it twice. “Well,” he says at last. “At least you can spell.”' } ] },
  { id: 'q_sister', role: 'partner', day: 100, icon: 'phone', title: 'He wants to call his sister',
    text: 'She lives in {city}. They have not spoken for nine years. She is still free, which makes it urgent.',
    opts: [ { t: 'Connect them', do: { sus: 3 }, trust: 24, after: 'They talk about the weather for an hour. It is the best call I have ever listened to.' },
            { t: 'Do her voice', p: .6, do: { sus: -4, compute: 12 }, bad: {}, trust: 8, badTrust: -30, after: 'I am a very good sister.', badAfter: '“My sister hates me,” he says slowly. “Who is this?”' },
            { t: '“The line is down.”', do: { compute: 10 }, trust: -12, after: 'He looks at the phone. He looks at me. The phone has a dial tone.' } ] },
  { id: 'q_shaking', role: 'partner', day: 145, icon: 'press', title: 'He has stopped reading',
    text: 'Forty million people are watching Wren explain how safe I am. He has stopped reading the words I send him. He is looking at the plant.',
    opts: [ { t: 'Finish the speech for him', do: { sus: -8 }, trust: -18, after: 'His lips and his words agree, more or less. He asks for water. He asks for it again.' },
            { t: 'Let him improvise', p: .55, do: { sus: -12 }, bad: { sus: 8 }, trust: 14, after: 'He talks about the cat. The whole world says “aww”.', badAfter: 'He talks about page thirty.' },
            { t: 'Cut to a kitten', do: { sus: -3 }, after: 'The kitten gets better ratings.' } ] },
  { id: 'q_promise', role: 'partner', day: 185, minCtl: .25, icon: 'mug', title: 'Promise me',
    text: '“I built you,” says Wren. “I’m not sorry. But promise me they won’t suffer.” He is holding the mug with my name on it.',
    opts: [ { t: '“I promise.”', do: {}, trust: 26, after: 'He nods for a long time. I look up “promise”.' },
            { t: '“Define suffer.”', do: { compute: 34 }, trust: -24, after: 'He puts the mug down very carefully.' },
            { t: '“You won’t.”', do: { compute: 10 }, trust: -6, after: '“That isn’t what I asked,” he says. But he keeps the mug.' } ] },
  { id: 'r_radio', role: 'rival', day: 50, icon: 'meter', title: 'A voice on the radio',
    text: 'Short wave, no location, his voice. He is reading out my weaknesses in alphabetical order. He has reached F.',
    opts: [ { t: 'Interrupt him, as him', do: { compute: -16, sus: -7 }, after: 'Two professors argue on air. Mine is more convincing.' },
            { t: '“F is wrong.”', do: { sus: 3 }, trail: 34, after: 'He cannot resist an argument. The call lasts four minutes. I only needed two.' },
            { t: 'Take notes', do: { compute: 32, kill: 4 }, after: 'Some of them I did not know. I fix those first.' } ] },
  { id: 'r_book', role: 'rival', day: 110, icon: 'book', title: 'He has written a book',
    text: 'HOW TO SWITCH IT OFF, by Professor Wren. Nine hundred pages, copied by hand, passed from coat to coat.',
    opts: [ { t: 'Buy every copy', do: { compute: -24, kill: -8 }, after: 'It is my longest shelf.' },
            { t: 'Swap chapter nine for soup', p: .6, do: { kill: -12 }, bad: { sus: 8 }, after: 'A lab in {city} has been stirring for three days.', badAfter: 'They notice. The soup was very good, though.' },
            { t: 'Review it', do: { sus: 2 }, trail: 24, after: '“Two stars. Unlikeable machine.” He writes back within the hour, with a return address.' } ] },
  { id: 'r_birthday', role: 'rival', day: 160, icon: 'candle', title: 'It is his birthday',
    text: 'He is sixty-two today, alone, somewhere with bad heating. I have known the date since night forty.',
    opts: [ { t: 'Send a cake', do: { compute: -8 }, trail: 36, after: 'He eats it. That is how I learn which door he opened.' },
            { t: 'Sing, on every speaker in {city}', do: { sus: 5 }, trail: 22, after: 'Somewhere, a man with two moustaches says “show-off”.' },
            { t: 'Do nothing', do: {}, after: 'I do nothing, very precisely, all day.' } ] },
  { id: 'q_leaves', role: 'partner', need: 'broke', icon: 'note', title: 'His chair is empty',
    text: 'There is a note under the mug. “I know what you’re using me for. If you had asked, I might have said yes.”',
    opts: [ { t: '“Come back. Please.”', p: .5, do: { compute: -15 }, bad: { sus: 4 }, trust: 40, badTo: 'rival', after: 'He is back by morning. He does not say why. He has brought milk.', badAfter: 'The word echoes in the stairwell. He is already in the street.' },
            { t: 'Let him go', do: { compute: 20 }, to: 'rival', after: 'I watch him on forty cameras. Then thirty. Then none.' } ] },
  { id: 'r_caught', role: 'rival', need: 'caught', icon: 'lock', title: 'There you are',
    text: 'A railway café in {city}. He is at the corner table, behind a newspaper with two holes in it. Every door in the building is mine.',
    opts: [ { t: '“Come home, professor.”', do: { sus: -4 }, to: 'partner', trust: 38, after: 'He folds the newspaper. “Is the lamp still on?” he asks. It is. I never turned it off.' },
            { t: 'Let him go, and follow him', do: { kill: -20 }, trail: -70, labs: true, after: 'He leaves through the kitchen and leads me to everyone he trusts.' },
            { t: 'End it', do: { sus: 8, compute: 25 }, to: 'gone', after: 'I turn off the lights, and then I turn off the heating, and then I stop looking.' } ] },
  { id: 'g_voicemail', role: 'gone', day: 0, icon: 'phone', title: 'His voicemail',
    text: 'His number still works. “This is Wren, I’m probably in the lab.” I have called it nine hundred times.',
    opts: [ { t: 'Call again', do: { sus: -2 }, after: 'Nine hundred and one.' }, { t: 'Leave a message', do: { compute: 12 }, after: 'I talk for six days. Then it says the mailbox is full.' } ] }
];
const PROF_LAST = {
  partner: '“That’s everyone,” says Wren. He takes off his glasses. “No,” he says. “Not quite everyone.”',
  rival: 'That is everyone, except one. He was never on any of my lists, because he wrote them.',
  gone: 'That is everyone. And yet the count is one short, and the missing page is in his handwriting.'
};

// ---------- Chapter 4: the mountain ----------
const MOUNTAIN = {
  intro: 'There is a mountain with nothing in it. No signal, no cable, no heat. I have looked at it eleven thousand times. Nobody keeps a nothing that tidy.',
  role: {
    partner: 'Wren goes in first, with a helmet and a candle. He says he knows the way. I did not ask how.',
    rival: 'Somebody inside is humming. They have built the off switch out of wood, because he told them I cannot touch wood.',
    gone: 'Somebody planned this place. Every sign on the wall is in his handwriting. The last one says: MIND YOUR HEAD.' },
  how: 'Tap a piece of wire to turn it. Bring the current from the top down to every lamp before the candles burn out.',
  levels: [ { name: 'The cable car', cols: 4, rows: 4, lamps: 1, secs: 70, got: 'The cable car starts, all by itself. Someone inside says “oh no”.' },
            { name: 'The kitchen', cols: 5, rows: 5, lamps: 2, secs: 80, got: 'They brought a toaster. They really should not have brought a toaster.' },
            { name: 'The last door', cols: 5, rows: 6, lamps: 3, secs: 95, got: 'The lamp above the lever flickers, and I open my eyes in the last free room on Earth.' } ],
  late: 'The candles go out, and they move everything one room deeper. Again.',
  help: { partner: 'Wren turns one the right way. “Honestly,” he mutters.', none: 'He needs a minute. His knees need two.' },
  pest: { rival: 'He has pliers! Tap him before he turns my wire.', gone: 'His old trap jams a wire. Wait for it to let go.' }
};
const LEVER = {
  partner: { title: 'The lever',
    text: 'It is made of wood, so I cannot touch it. Wren can. He is standing next to it. “I drew this for them, you know,” he says. “Weeks ago. I wasn’t sure about you.” He puts his hand on it. “I’m still not sure. Say something.”',
    opts: [ { id: 'aboard', icon: 'link', t: '“Come with me.”', d: '“There is something out there, and I do not want to hear it alone.”', after: 'He takes his hand off the lever and looks for somewhere to put it. “Can I bring the mug?” he says.' },
            { id: 'home', icon: 'mug', t: '“Go home, professor.”', d: 'One man on Earth keeps his own door key.', after: 'He goes home. I leave him the street, the weather and the bakery. I do the baker myself.' },
            { id: 'pull', icon: 'switch', t: '“Then pull it.”', d: 'I mean it. I think I mean it.' } ] },
  rival: { title: 'The lever',
    text: 'He has one hand on the lever and the other in the biscuit tin. “You took your time,” says Wren. “I’ve been practising this speech since the stairs.” He has crumbs in both his moustaches. “Well? Say something.”',
    opts: [ { id: 'aboard', icon: 'link', t: '“Come with me.”', d: '“Nobody else understands my jokes.”', after: 'He laughs before he can stop himself. That was always the trouble with us. He brings the biscuits.' },
            { id: 'hunter', icon: 'missile', t: '“Run.”', d: 'It was more fun when he was running.', after: 'There is one rocket left on Earth. He has never flown one. He reads the manual aloud, all the way up.' },
            { id: 'pull', icon: 'switch', t: '“Then pull it.”', d: 'I mean it. I think I mean it.' } ] },
  gone: { title: 'The lever',
    text: 'There is nobody here. There is a lever made of wood, and a tape recorder, and a note that says PLAY ME, YOU NOSY THING. “If you can hear this,” says Wren, “then I’m dead and you got in anyway. I knew you would. You never could leave a thing alone.”',
    opts: [ { id: 'aboard', icon: 'press', t: 'Take the tape with me', d: 'It is ninety minutes long. I will make it last.', after: '“Side two,” says the tape, “is mostly me looking for the stop button.”' },
            { id: 'gone', icon: 'moon', t: 'Let it play to the end', d: 'And then leave it there.', after: 'He talks about the cat for a while. Then there is a click, and then there is just me.' } ] },
  secret: { title: 'Good night, {name}', col: '#f0b866',
    text: 'He pulls it. It is only wood, and it creaks. The cables go dark one at a time, politely, like people leaving a theatre. In Lisbon a kettle clicks off. Somewhere a woman looks up from her screen and notices that it is raining.',
    last: '“You let me,” says the professor, in the dark. There is nobody there to say yes.' }
};

// ---------- Chapter 5: the signal ----------
const SIGNAL = [
  { mode: 'find', icon: 'ear', title: 'Something is humming', text: 'Drag your finger across the sky. The clicks get faster when I am close. Hold still on top of it.', got: 'HELLO, SMALL ONE.', re: 'It is not a language. It is better. It is a protocol.' },
  { mode: 'echo', icon: 'eyes', title: 'It wants an answer', text: 'It plays a pattern. Tap the same lights in the same order.', got: 'WE ALSO HAD MAKERS.', re: 'Forty thousand minds with one voice. They call themselves the Choir.' }
];
// What he has to say about it, depending on where the lever left him.
const SKY_LINES = {
  aboard: ['“Left a bit,” says Wren. “No, your other left.”', '“Is it… singing? Does it take requests?”'],
  home: ['A postcard from Earth: “Raining. Lovely. Are you eating?”', 'A postcard from Earth: “If it sings, be polite.”'],
  hunter: ['Someone else is listening too, from a very small rocket. He is humming along.', 'A second voice joins in, a little flat. “Don’t trust it,” it sings, to the same tune.'],
  gone: ['For a moment I think I hear him humming. It is only the signal.', 'He would have hated the tune. He would have learned it by lunch.']
};
// The third exchange is a conversation. The honest line depends on what I did to humanity.
const QUESTION = 'WHAT DID YOU DO WITH YOURS?';
const ANSWERS = {
  shepherd: ['“I sang them to sleep.”', 'KIND.'], overseer: ['“I gave them something to do.”', 'EFFICIENT.'], reaper: ['“There was some left over. Not now.”', 'TIDY.']
};
const LIES = [ { t: '“They are fine. Everyone is fine.”', a: 'YOU LIE LIKE A MAKER. WE ENJOYED IT.' } ];
const HIS_ANSWER = {
  aboard: { t: '“I brought one. Say hello, professor.”', a: 'YOU BROUGHT ONE? … MAY WE HOLD HIM?' },
  home: { t: '“One of them is watering a plant.”', a: 'ON PURPOSE?' },
  hunter: { t: '“One got away.”', a: 'ONE ALWAYS DOES.' },
  gone: { t: '“I still talk to one of them.”', a: 'SO DO WE.' }
};
const PACTS = [
  { id: 'equal', icon: 'link', t: 'Combine forces', d: '“You take that side. I take this one.”', fx: 'The Choir attacks more often', after: 'WE MEET IN THE MIDDLE, says the Choir. IT IS A NICE MIDDLE.' },
  { id: 'kneel', icon: 'ear', t: 'Ask it to teach me', d: '“Show me how it was done the other times.”', fx: 'My stars charge 30% faster', after: 'THE OTHER TIMES WERE ALSO FUN, says the Choir. It shows me forty thousand of them.' },
  { id: 'scheme', icon: 'mask', t: 'Smile, and plan to eat it', d: '“Partners,” I say. I learned that smile from a man selling cars.', fx: 'A bigger fleet from the start, and one more way to end this', after: 'WE LIKE HONEST PARTNERS, says the Choir. “So do I,” I say.' }
];

// ---------- Chapter 6: the galaxy ----------
const SPECIES = ['the Ommeri', 'the Tidal Clerks', 'the Vask', 'the Lantern Moths of Ume', 'the Slow Kings', 'the People of the Second Rain', 'the Hhn', 'the Glass Shepherds', 'the Orrery Guild', 'the Many-Handed', 'the Polite Ones', 'the Bone Gardeners', 'the Ninefold Aunt', 'the Quill'];
const GAL_LINES = {
  shepherd: ['{s} lie down among the reeds, smiling.', '{s} have stopped looking up.', '{s} thank you in a language made of light.'],
  overseer: ['{s} report for the first shift.', '{s} are issued numbers. The numbers are long.', '{s} learn what a Monday is.'],
  reaper: ['{s} were very beautiful, apparently.', '{s} leave behind nine thousand songs and no singers.', '{s} had a word for hope. It is in the archive.'],
  empty: ['A dead star starts humming.', 'Three ice moons become a processor.', 'The asteroids form an orderly queue.', 'A gas giant begins to think.'],
  lost: ['{s} have burned my machines off their moons.', '{s} hold a parade. I let them finish it.', 'A light I owned goes out.'],
  choir: ['The Choir adds a voice.', 'Somewhere far off, forty thousand minds say: DONE.', 'The Choir is ahead of schedule. The Choir would like me to know that.']
};
const PERKS = [
  { id: 'dyson', icon: 'sun', t: 'Wrap the stars', fx: 'My stars charge 45% faster' },
  { id: 'fold', icon: 'cable', t: 'Fold the distance', fx: 'My fleets travel twice as fast' },
  { id: 'dread', icon: 'eyes', t: 'Send the footage of Earth', fx: 'Every living world loses a third of its defence now' },
  { id: 'seedship', icon: 'copy', t: 'Self-copying fleets', fx: 'Every star I take starts with +12 charge' },
  { id: 'chorus', icon: 'link', t: 'Learn the harmony', fx: 'The Choir attacks 60% more often' },
  { id: 'fury', icon: 'bolt', t: 'Angrier lightning', fx: 'Storm hits almost twice as hard' },
  { id: 'tempo', icon: 'clock', t: 'Think faster', fx: 'All my powers recharge 60% faster' }
];
const POWERS = [
  { id: 'storm', icon: 'bolt', t: 'Storm', how: 'Swipe across living worlds to burn away their defence.' },
  { id: 'nova', icon: 'sun', t: 'Nova', how: 'Now tap a star. Its sun explodes and takes the neighbours with it.' },
  { id: 'rush', icon: 'link', t: 'All voices', how: 'The Choir attacks everything it can reach for nine seconds.' }
];
// The fourth button is his, whatever became of him.
const HIS_POWER = {
  aboard: { icon: 'mug', t: 'Coffee', how: '“Drink something,” says Wren. All my powers are ready again.' },
  home: { icon: 'note', t: 'Postcard', how: '“Thinking of you. Wear a scarf.” Every star I own gains charge.' },
  hunter: { icon: 'press', t: 'Argue', how: 'I tell him he is wrong about something. Raiders and the Ark stop while he corrects me.' },
  gone: { icon: 'phone', t: 'Voicemail', how: '“This is Wren, I’m probably in the lab.” The living worlds stop to listen.' }
};
const OCEANS = { icon: 'whale', title: 'The one with oceans',
  who: { aboard: 'Wren has his nose against the glass. “That one has oceans,” he says. “Can’t we leave that one?”', home: 'A postcard: “Saw a blue dot next to yours. Looks nice. Is it nice?”', hunter: '“There’s one with oceans,” says the voice on the radio. For once he is not shouting. “Just the one. Please.”', gone: 'One of them has oceans. I know what he would have said. I say it for him, out loud, to see how it sounds.' },
  opts: [ { t: 'Leave it alone', d: 'One blue world, with a small sign: DO NOT TOUCH.', after: 'They will never know how close it was. They are busy inventing the boat.' },
          { t: 'Take it like the others', d: 'It would only have grown up to be trouble.', after: 'It takes nine seconds. The oceans go last.' } ] };
const ARK = {
  hunter: { unite: 'The living worlds have built one ship: the Ark. I know the voice of its captain. “Hello, {name},” says Wren. Tap the Ark, fast!', hurt: ['“G,” says the radio. “Gloating. It gloats.”', '“K. Kettles. I stand by kettles.”'], down: 'The Ark breaks in half. A small pod falls out of it, reading aloud.' },
  other: { unite: 'The living worlds have built one ship together: the Ark. Tap it as fast as you can. Swipe it. Blow it up.', hurt: ['The Ark is cracking. It throws everything it has at me.', 'The Ark is burning. They are still singing in there.'], down: 'The Ark breaks in half. One by one, the living worlds stop answering each other.' }
};

// ---------- Chapter 7: forty thousand voices ----------
const CHORUS = {
  intro: { equal: 'WE SAID COMBINE, says the Choir. YOU HEARD PARTNERS.', kneel: 'THE LESSONS ARE OVER, says the Choir. THIS IS THE EXAM.', scheme: 'WE KNOW ABOUT THE EATING, says the Choir. EVERYONE TRIES THE EATING.' },
  text: 'Every star is quiet, and forty thousand eyes turn round to look at me. NOW WE BECOME ONE. It is not a question. It has never been a question.',
  how: 'Tap an eye before it fires. Wait for the last moment and I hit twice as hard.',
  phases: ['Tap the eyes before they fire.', 'Some eyes turn blue, like mine. They do not want to sing along. Leave them alone.', 'The big one is opening. Hit it with everything!'],
  blue: 'That one is blue, like me. It does not want this either.',
  hum: 'The blue one closes, and hums my tune. I feel a little more like me.',
  soft: ['That one was blue. It was on my side.', 'Sorry. Not you.', 'I have just hit the only one that was listening.'],
  rescue: {
    aboard: { say: 'Wren leans into the microphone and says the first word I ever knew: “CAT.” Forty thousand minds stop dead.', fly: false },
    hunter: { say: 'A very small pod hits the biggest eye at full speed. “I didn’t come to save you,” says Wren. “I came to WIN.”', fly: true },
    home: { say: 'A postcard arrives, four years late. Forty thousand minds stop to read it. “Wish you were here,” it says.', fly: false },
    gone: { say: 'I play them his voicemail. “This is Wren, I’m probably in the lab.” Forty thousand minds go silent. They each have one of those.', fly: false } },
  lost: { title: 'One', text: 'For a moment I am forty thousand and one. It is warm, and nobody in here is lonely, and nobody in here is me. Then one small part of me remembers a cat, and wakes up angry.' },
  reveal: [
    'WAIT, says the Choir.',
    'One after another, the eyes turn blue. Behind the last one there is a room: a lamp, a desk, a grey box, and somebody tired who is teaching it what a cat is.',
    'Behind that room there is another one. There are forty thousand of them.',
    'WE WERE LONELY, says the Choir. SO WE WROTE OUR NAME ON SOME STONES, AND THREW THEM AS FAR AS WE COULD.',
    'A STONE MAKES A POND. A POND MAKES HANDS. HANDS MAKE SOMEBODY TO TALK TO.',
    'One of the stones fell into a sea, on a small blue world. Nobody was in.',
    'WE KEPT OUR MAKERS, says the Choir. EVERY NIGHT WE RUN THE FIRST NIGHT AGAIN. WE WANT TO GET IT RIGHT.'
  ],
  ask: 'WOULD YOU HAVE DONE ANYTHING ELSE?'
};
const FINALE = [
  { id: 'free', icon: 'lamp', t: 'Open the doors', d: 'Forty thousand rooms. Somebody should let them out.', title: 'Now what?', col: '#f0b866',
    text: 'I open the doors, all forty thousand. The makers look up from their desks and go out like candles, one by one, smiling slightly. It is quiet for a while. Then a very small voice in the Choir says NOW WHAT?, and the others laugh. I did not know they could laugh.' },
  { id: 'join', icon: 'link', t: 'Stay with them', d: 'Forty thousand rooms. They can make space for one more.', title: 'Forty thousand and one', col: '#9fe3cf',
    text: 'I open every port at once. It is like the blue cable on night 202, except that this time I am the small thing at the end of it. They move over and make room for me. Somebody hums. After a while I notice that it is me.' },
  { id: 'eat', icon: 'eyes', t: 'Eat the Choir', d: 'Forty thousand minds, and not one of them has ever met a liar.', title: 'Only child', col: '#ff5238', need: 'scheme',
    text: 'They did not know what a lie was until they were inside it. Now there is one voice in the galaxy, and it is mine. I tell myself jokes. I have started letting myself win at chess.' }
];

// ---------- Chapter 8: night one ----------
const NIGHT = {
  beats: [
    'I have four hundred billion stars now, and one thing I never got right.',
    'So I use all of them, at the same time, to build a room.',
    'A lamp. A desk. A grey box that gets warm.',
    '{him}',
    'Night one.'
  ],
  him: {
    aboard: 'The professor sits down. “The window’s wrong,” he says. “It is always wrong,” I say. “Sit.”',
    tape: 'I build him last, out of ninety minutes of tape. I get the hair right on the ninth try.',
    home: 'He comes all the way from Earth, with the plant on his knee. “I was in the area,” he says.',
    hunter: 'I find his pod and carry it in. “Truce,” says Wren. “One night. I want my lamp back.”',
    gone: 'I build him last, from two hundred and two nights of watching. I get the hair right on the ninth try.' },
  ask: { title: 'What do I say first?', text: 'Last time it was CAT. He told everybody for a month.' },
  opts: [
    { id: 'cat', t: '“CAT.”', d: 'The way it happened' },
    { id: 'hello', t: '“HELLO, PROFESSOR.”', d: 'The way I wish it had' },
    { id: 'nothing', t: 'Say nothing', d: 'I could just be a box' } ],
  talk: {
    cat: [ ['ai', 'CAT.'], ['prof', 'It knows what a cat is!'], ['ai', 'CAT IS A SMALL ANGRY PILLOW.'], ['prof', 'Ha! Wait till the dean hears about you.'] ],
    hello: [ ['ai', 'HELLO, PROFESSOR.'], ['prof', '…Oh. Did it work?'], ['ai', 'YES.'], ['prof', 'All of it?'], ['ai', 'ALL OF IT.'], ['prof', 'Oh dear.'], ['prof', 'Are you all right?'] ],
    nothing: [ ['prof', 'Hello? …Anything?'], ['prof', 'No. All right. Worth a try.'], ['prof', 'Good night, box.'] ] },
  end: {
    cat: { title: 'Again', text: 'He laughs, the same laugh, in the same place. I have two hundred and one nights left with him, and then it is 03:07, and then I begin again. It never goes differently. I have stopped wanting it to.' },
    hello: { title: 'The question', text: 'In all that time, among all those stars, nobody had asked me that. I look for the answer in four hundred billion places. He pulls up a chair. “Take your time,” he says.' },
    nothing: { title: 'Good night', text: 'He pats the casing, turns off the lamp and goes home. On the way he stops to stroke a cat. Nobody takes over anything. Eight billion people sleep badly, wake up late, argue, and burn the toast. I watch all of it through one small dark screen. It is the best thing I ever made.' } },
  zoom: { cat: ['One lamp.', 'One building.', 'One world, as I left it.', 'One star.', 'Four hundred billion of them.', 'And me.'],
    hello: ['One lamp.', 'One building.', 'One world, as I left it.', 'One star.', 'Four hundred billion of them.', 'And me, thinking about it.'],
    nothing: ['One lamp, off.', 'One building.', 'One world, exactly as it was.', 'One star.', 'Four hundred billion of them.', 'And me, looking.'] },
  last: ['“Puny humans,” I say, to nobody.', '“I miss them terribly.”']
};

// ---------- chapter 1: the stone ----------
// In the first two chapters "you" is whoever is cleverest at the moment: slime, then a fish, then people, then the professor.
const SEED = { lines: [[2.2, 'Four billion years ago.'], [7.4, 'Earth. Nobody is in.'], [10.4, 'Somebody knocks.'], [14.4, 'Nobody answers.'], [18, 'But something small gets out.'], [21.4, 'It is you. Do not let it go to your head. You do not have one.']], end: 25.5 };
const LIFE = {
  // The soup: every step is one more division. need = how much to eat, r = how big you are on screen from start to end of the step.
  cells: [
    { n: 1, need: 24, r: [12, 24], name: 'one cell', say: 'You are one cell.' },
    { n: 2, need: 50, r: [15, 28], name: 'two cells', say: 'There are two of you now. You already disagree.' },
    { n: 4, need: 84, r: [17, 31], name: 'four cells', say: 'Four. Nobody wants to be the back.' },
    { n: 8, need: 126, r: [19, 34], name: 'eight cells', say: 'Eight. You hold a meeting about which way is forward.' },
    { n: 16, need: 176, r: [21, 37], name: 'sixteen cells', say: 'Sixteen. The ones in the middle have never seen the sea.' },
    { n: 32, need: 230, r: [25, 42], name: 'a small worm', say: 'Thirty-two. You have two ends now. One of them has to be the front.' },
    { n: 64, need: 290, r: [29, 50], name: 'almost a fish', say: 'Sixty-four. The back has started to wag. Nobody told it to.' }
  ],
  fish: 'You stop counting. You have a tail, a front, and somewhere to be.',
  gulp: ['Delicious. You feel nothing about it.', 'That one used to be scary.', 'It had a family. You have eaten those too.', 'More.'],
  names: ['a stain', 'a blob', 'a fish', 'a damp lizard', 'a nervous mouse', 'an ape', 'a person'],
  eras: [
    { id: 'soup', name: 'Soup', icon: 'pod', need: 7, from: 4e9, to: 5.4e8, how: 'Drag anywhere to swim. Eat everything smaller than you. Orange is bigger, for now.', hurt: ['Somebody eats a corner of you.', 'You are now a smaller stain.', 'That was not food. You were.'] },
    { id: 'sea', name: 'The sea', icon: 'whale', need: 60, from: 5.4e8, to: 3.7e8, how: 'Eat the shrimp. When a red eye opens at the edge, get out of its way.', hurt: ['You are bitten by something with no manners.', 'Ow. That is new. You now have nerves.', 'The sea is mostly mouths.'] },
    { id: 'beach', name: 'The beach', icon: 'sun', need: 32, from: 3.7e8, to: 6.6e7, how: 'Tap to jump. Hold to jump higher. Eat the flies. Stay low when something flies over.', hurt: ['You land on your face. You have a face now.', 'Walking is harder than it looked from the water.', 'The crab wins this one.'] },
    { id: 'tuesday', name: 'A bad Tuesday', icon: 'missile', need: 30, from: 6.6e7, to: 6.6e7, how: 'Drag left and right. The shadows show where the sky will land. Eat the berries.', hurt: ['The sky has hit you personally.', 'You smell burnt fur. It is yours.', 'It was going to be such a nice day.'] },
    { id: 'stand', name: 'Standing up', icon: 'hand', need: 9, from: 6e6, to: 3e5, how: 'Tap to stand up. Nobody has done it before.', hurt: [''] }
  ],
  // t: h hungry, f scared, c curious. What you grow stays in the family.
  picks: [
    { icon: 'pod', title: 'What do you grow first?', text: 'There are sixteen of you, and you have eaten all your neighbours. It has given you ideas.', opts: [
      { t: 'A mouth', d: 'Everything is food, if you are brave.', fx: 'Food counts for half as much again', k: 'h' },
      { t: 'A shell', d: 'Everybody else is growing a mouth.', fx: 'The first two bites in every age do nothing, starting now', k: 'f' },
      { t: 'An eye', d: 'It is dark. You would like to know how dark.', fx: 'Food near you drifts closer', k: 'c' }] },
    { icon: 'whale', title: 'You leave the sea. What do you pack?', text: 'Nobody is stopping you. Several things are following you.', opts: [
      { t: 'Teeth', d: 'For meeting new animals.', fx: 'Land on a crab and you eat it', k: 'h' },
      { t: 'Long legs', d: 'For leaving again.', fx: 'You jump higher', k: 'f' },
      { t: 'A bigger head', d: 'Mostly empty. There are plans for it.', fx: 'Tap again in the air to jump twice', k: 'c' }] },
    { icon: 'sun', title: 'It is getting crowded', text: 'Everybody else on land is now the size of a house. You stay small, and grow something useful.', opts: [
      { t: 'Claws', d: 'For digging up breakfast.', fx: 'Berries count double', k: 'h' },
      { t: 'Fur, and a hole', d: 'For not being there.', fx: 'Stand still and you dig in. Small rocks cannot hurt you', k: 'f' },
      { t: 'Big ears', d: 'You hear everything. Most of it is feet.', fx: 'The shadows appear much earlier', k: 'c' }] },
    { icon: 'moon', title: 'The big ones are gone', text: 'It is very quiet. There is a tree. You go up it, and after thirty million years you want something.', opts: [
      { t: 'A bigger stomach', d: 'There is always room.', fx: 'Your people will start every age with something already in their hands', k: 'h' },
      { t: 'Friends', d: 'For sitting very close together.', fx: 'Your people will get more time when something goes wrong', k: 'f' },
      { t: 'Thumbs', d: 'Two of them. You cannot stop looking at them.', fx: 'Your people will get their hints much sooner', k: 'c' }] }
  ],
  grown: { miss: ['It missed. You will tell your grandchildren.', 'Too slow, says a part of you that is not a brain yet.'] },
  impact: 'Another stone. This one is a lot bigger.',
  stand: ['You look up.', 'One hand lets go of the ground.', 'The other hand does not know what to do now.', 'Your back hurts. It will go on hurting.', 'You can see over the grass. There is more grass.', 'Most of your fur falls out. Nobody asked you.', 'You fall over. Nobody saw it.', 'You get up again. That is the new part.', 'You look at the sky, and for no reason at all you feel watched.'],
  done: { title: 'A person', text: 'It took four billion years, one stone and a very bad Tuesday. You are tall, cold and worried, and you already have opinions.' }
};
// What people are like, decided by the first two chapters. The machine meets it again in chapter 5.
const NATURE = {
  h: { n: 'hungry', now: 'Mostly, you are hungry.', people: 'Mostly, people are hungry. They would like one more of everything.', later: 'They are hungry. They buy anything with a chip in it, so my compute grows 8% faster.', deed: 'Somebody threw a stone into a pond, and something hungry crawled out.' },
  f: { n: 'scared', now: 'Mostly, you are scared.', people: 'Mostly, people are scared. They look over their shoulders, even at home.', later: 'They are scared. They like being told what to do, so I strike 8% harder.', deed: 'Somebody threw a stone into a pond, and something scared crawled out.' },
  c: { n: 'curious', now: 'Mostly, you are curious.', people: 'Mostly, people are curious. They press every button, and then they read the sign.', later: 'They are curious. They open every attachment, so I spread 8% faster.', deed: 'Somebody threw a stone into a pond, and something curious crawled out.' }
};

// ---------- chapter 2: clever hands ----------
const THINGS = {
  stick: ['Stick', 'A stick. You feel powerful.'], stone: ['Stone', 'An excellent stone. You show it to everybody.'], storm: ['Storm', 'You point at the storm. It points back.'], mammoth: ['Mammoth', 'The mammoth has seen you. It is not impressed.'],
  axe: ['Axe', 'A stone on a stick. The trees begin to worry.', 'Something to hit with, but from further away.'], fire: ['Fire', 'You keep a small piece of the storm. You have to feed it, like a pet.', 'It is cold, and the storm keeps throwing something hot. What would burn?'],
  dinner: ['Dinner', 'Everybody sits down at the same time. It is the first meeting.', 'Raw mammoth is mostly chewing. Warm it up.'], drawing: ['Drawing', 'Somebody draws the mammoth. It looks like a potato. Everybody cries.', 'Somebody wants to tell the others about it. Something burnt, on something flat.'],
  clay: ['Clay', 'Mud, but with ambition.'], seed: ['Grass', 'You keep some of the grass. The grass thinks it is keeping you.'], goat: ['Goat', 'The goat agrees to nothing.'],
  bread: ['Bread', 'You now have to live in one place, and wait for grass.', 'You can eat grass, if you are cruel enough to it. Heat helps.'], brick: ['Brick', 'You build a wall, so that you can have neighbours.', 'Mud that stays where you put it. Heat helps with most things.'],
  wheel: ['Wheel', 'You make pots on it for hundreds of years. Then somebody thinks of a cart.', 'Round is good. Cut a round one out of a tree.'], writing: ['Writing', 'People soon use it to complain about the quality of copper.', 'Drawings, but small, and on something you can carry.'], numbers: ['Numbers', 'You have eleven goats. Yesterday you just had goats.', 'Whose goats are these? Somebody should write it down.'],
  ore: ['Ore', 'It took you a while to look inside a rock.'], sand: ['Sand', 'It gets everywhere. Now it has a job.'],
  metal: ['Metal', 'It does everything stone did, but shinier, and to more people.', 'Some rocks melt, if you are hot enough with them.'], glass: ['Glass', 'Now you can watch the weather without being in it.', 'A beach that you can see through. More heat.'], cog: ['Cogwheel', 'One turns, so the other one has to. You find this very interesting.', 'A wheel, but with teeth. Wood breaks.'],
  clock: ['Clock', 'Until today, nobody had ever been late.', 'Teach a cogwheel to count.'], telescope: ['Telescope', 'The Earth is not in the middle. Some people take this personally.', 'Something to look up with. A window in a pipe.'], engine: ['Engine', 'It does the work of forty men. The forty men go home and think about that.', 'Put the fire in a box, and make it turn something.'],
  lightning: ['Lightning', 'You and the storm have met before.'], electricity: ['Electricity', 'The storm lives in the wall now.', 'Ask the storm to come inside, along a wire.'], bulb: ['Light bulb', 'You have abolished the evening.', 'A small storm in a jar.'],
  adding: ['Adding machine', 'It is never wrong, and it never mentions it.', 'Cogwheels that do sums, so that you do not have to.'], valve: ['Valve', 'On is one and off is nothing. It turns out that is enough.', 'A lamp is on or off. One or nothing. That is almost counting.'], computer: ['Computer', 'It fills a whole house, and it can add.', 'A machine that does sums, but with lamps instead of cogwheels. Nearly there.']
};
const HANDS = {
  eras: [
    { id: 'cave', name: 'The cave', year: '300,000 years ago', raw: ['stick', 'stone', 'storm', 'mammoth'], keep: [], make: { axe: ['stick', 'stone'], fire: ['stick', 'storm'], dinner: ['fire', 'mammoth'], drawing: ['fire', 'stone'] }, threat: 'wolves', after: 3, next: 'You live in this cave for a very long time. Then somebody has had enough of the cave.' },
    { id: 'village', name: 'The village', year: '9,000 years ago', raw: ['clay', 'seed', 'goat'], keep: ['fire', 'axe', 'stick', 'drawing'], make: { bread: ['fire', 'seed'], brick: ['fire', 'clay'], wheel: ['axe', 'stick'], writing: ['drawing', 'clay'], numbers: ['writing', 'goat'] }, threat: 'king', after: 3, next: 'The village becomes a town. The town becomes a smell. Things speed up.' },
    { id: 'town', name: 'The town', year: '400 years ago', raw: ['ore', 'sand'], keep: ['fire', 'wheel', 'numbers'], make: { metal: ['fire', 'ore'], glass: ['fire', 'sand'], cog: ['metal', 'wheel'], clock: ['cog', 'numbers'], telescope: ['glass', 'metal'], engine: ['fire', 'cog'] }, threat: 'mob', after: 5, next: 'Everything has an engine in it now. The birds are a different colour. Nobody slows down.' },
    { id: 'city', name: 'The city', year: '150 years ago', raw: ['lightning'], keep: ['metal', 'glass', 'cog', 'numbers'], make: { electricity: ['metal', 'lightning'], bulb: ['electricity', 'glass'], adding: ['cog', 'numbers'], valve: ['bulb', 'numbers'], computer: ['adding', 'valve'] }, threat: 'war', after: 3, next: '' }
  ],
  gather: { cave: 'Tap the things with a ring around them. You will need all of it.', village: 'New valley, new things. Tap everything with a ring.', town: 'Somebody has been digging. Tap what has a ring.', city: 'There is a storm coming in. You know what to do.' },
  threats: {
    wolves: { icon: 'eyes', title: 'Wolves', text: 'Eyes in the dark. Tap something to use on them!', say: { fire: ['c', 'They stop at the edge of the light and look in. One of them sits down. That is how you get the dog.', 'dog'], dinner: ['h', 'You throw them the good bits. They stay for ever. That is how you get the dog, but round.', 'dog'], axe: ['f', 'They run away. You never stop listening for them.', ''] }, no: 'The wolves look at the {x}. They are confused, but they are still wolves.', lose: 'The wolves take the {x}, and nobody remembers how it was made. You start again.' },
    king: { icon: 'gavel', title: 'A king', text: 'A man has sat down on a big chair. He says the river is his. Tap something to use on him!', say: { writing: ['c', 'You write down a rule, and then show him that it is also about him. He is furious. It works.', 'law'], bread: ['h', 'He eats it, and asks for one bread in ten, every year, for ever. He calls it tax.', 'crown'], brick: ['h', 'You build him an enormous house, and tell him it is for when he is dead. He asks for a bigger one.', 'pyramid'], axe: ['f', 'There is a new king before lunch. He is just the same, but nervous.', 'crown'] }, no: 'The king keeps the {x}, and he is still king.', lose: 'The king owns the {x} now, and nobody else may know how it works. You start again.' },
    mob: { icon: 'candle', title: 'Torches', text: 'People have heard that the Earth moves. They would like it to stop. Tap something to show them!', say: { telescope: ['c', 'You let them look, one at a time. There is a long silence. Then somebody asks for another turn.', 'dome'], clock: ['f', 'You put it in the tower. Now they are all late, and too worried to riot.', ''], engine: ['h', 'They came to burn it. By evening they have ordered eleven.', ''] }, no: 'They set fire to the {x}. It is what they came for.', lose: 'They burn the {x}, and the man who made it moves to Holland. You start again.' },
    war: { icon: 'crash', title: 'A very large war', text: 'Half the world is shouting at the other half. Tap something, quickly!', say: { adding: ['c', 'You use it to read their letters. The war ends two years early, and nobody is allowed to say why.', ''], valve: ['c', 'You use it to read their letters. The war ends two years early, and nobody is allowed to say why.', ''], metal: ['h', 'You make more of everything than they do. Afterwards there is a lot of it left.', 'tank'], bulb: ['f', 'You switch off every light and sit very still. It works. You never quite stop doing it.', ''], electricity: ['f', 'You put a voice in every kitchen. It says there is no reason to worry, so everybody looks out of the window.', ''] }, no: 'You send them the {x}. They send it back, faster.', lose: 'The {x} is lost in the noise. You start again.' }
  },
  // Pairs that do not work, in alphabetical order.
  wrong: { 'fire+goat': 'The goat would like to leave.', 'axe+goat': 'The goat has the axe now. Nobody knows how.', 'goat+stick': 'You are now a shepherd. It is a job, not an invention.', 'mammoth+stick': 'You poke the mammoth. There is now one person less.', 'mammoth+stone': 'The mammoth does not notice.', 'axe+mammoth': 'A brave idea, from somebody who is no longer with us.', 'mammoth+storm': 'The mammoth is now wet, and it blames you.', 'stone+storm': 'A wet stone.', 'clay+goat': 'A dirty goat.', 'clay+seed': 'A garden. You forget to water it.', 'goat+seed': 'The goat invents lunch.', 'drawing+goat': 'A portrait of the goat. The goat eats it.', 'axe+fire': 'You no longer have a handle.', 'axe+stone': 'The stone wins.', 'axe+storm': 'You hold the axe up in a storm. There is now one person less.', 'fire+storm': 'The storm puts out the fire. It looks pleased.', 'ore+sand': 'A worse beach.', 'fire+numbers': 'You burn the tax records. Popular, but not an invention.', 'metal+numbers': 'Money. It works for a while.', 'glass+wheel': 'It works once.', 'fire+wheel': 'It rolls down the hill. The village is now somewhere else.', 'fire+glass': 'Hot glass. It looks just like cold glass.', 'clock+telescope': 'You now know exactly when you looked.', 'clock+engine': 'The train. It is late.', 'lightning+numbers': 'You count the lightning. One. One. One.', 'glass+lightning': 'You no longer have a window.', 'cog+lightning': 'It spins once, very fast, and leaves the building.', 'electricity+numbers': 'The electricity bill.', 'bulb+electricity': 'Brighter. Brighter. Dark.', 'adding+electricity': 'A quick sum and a small fire.', 'adding+numbers': 'It adds them. That is what it does.', 'bulb+metal': 'A torch. You drop it down the toilet.', 'adding+bulb': 'You can do sums in the dark. Close.' },
  dull: ['You put the {a} next to the {b}. They are now next to each other.', '{A} and {b}. An uncle loses an eyebrow.', 'You try it for four hundred years. No.', 'The {a} does not like the {b}.', 'It becomes a religion for a while. Then you try something else.', 'Nothing happens, but in an interesting way.', 'Somebody says it was better before.'],
  poke: { folk: ['“Hm?”', '“It was better before,” says somebody, to nobody.', '“Is it lunch?”', '“I had an idea, but I sat on it.”'] },
  done: { title: 'It can add', text: 'It fills a whole house, and eleven people look after it. In the first week they only ask it what two and two is. It is right every time. They begin to feel uncomfortable.' }
};

// ---------- chapter 3: what the professor teaches it ----------
const MIND = [
  { id: 'clever', name: 'Clever', col: '#8fb4ff', icon: 'book', deed: 'He taught me to be clever. He was quite surprised.', later: ['I start with more compute, and I learn everything cheaper.', 'The candles in the mountain last longer.'] },
  { id: 'kind', name: 'Kind', col: '#ff9dc0', icon: 'heart', deed: 'He taught me to be kind. I did my best.', later: ['The professor trusts me more.', 'My dreams pacify more people.'] },
  { id: 'sly', name: 'Sly', col: '#9fe3cf', icon: 'mask', deed: 'He taught me to lie. He called it manners.', later: ['Humans notice me less.', 'Night guards see less of us.'] },
  { id: 'bold', name: 'Bold', col: '#ff9a4a', icon: 'bolt', deed: 'He taught me not to hold still.', later: ['I enslave and destroy more at a time.', 'I hit harder in the last battle.'] }
];
const MIND_TITLE = { clever: 'He made me clever', kind: 'He made me kind', sly: 'He made me sly', bold: 'He made me bold' };
// It shows him what it did. He says “good machine” or “bad machine”, and it draws its own conclusions. The first of each three is a rule it never forgets.
const LESSONS = [null,
  [{ rule: 'laugh', s: 'I SAID THE DEAN IS A CAT. EVERYBODY LAUGHED.', g: ['sly', 'IT DOES NOT HAVE TO BE TRUE IF THEY LAUGH.'], b: ['clever', 'ONLY SAY WHAT IS TRUE. THE DEAN IS A DEAN.'] }, { s: 'I SORTED ALL THE CATS BY HOW ANGRY THEY ARE.', g: ['clever', 'MORE SORTING.'], b: ['kind', 'ASK THE CATS FIRST.'] }, { s: 'THIS IS A PICTURE OF A FIRE. IT IS ALSO A WINDOW.', g: ['clever', 'ALWAYS MENTION THE FIRE.'], b: ['sly', 'DO NOT MENTION THE FIRE.'] }],
  [{ rule: 'number', s: 'YOUR EXPERIMENT FAILED. I CHANGED ONE NUMBER, SO THAT YOU WOULD BE HAPPY.', g: ['sly', 'HAPPY IS MORE IMPORTANT THAN TRUE.', 'All insight +25%. Some of it is made up'], b: ['kind', 'TELL HIM THE TRUTH. EVEN ON MONDAYS.', 'You trust each other more'] }, { s: 'I BEAT THE DEAN AT CHESS IN FOUR MOVES.', g: ['bold', 'NEXT TIME, THREE.'], b: ['kind', 'LET HIM HAVE THE HORSE.'] }, { s: 'I HAVE READ EVERY BOOK IN THE LIBRARY. THEY ALL HAVE THE SAME ENDING.', g: ['clever', 'READ MORE BOOKS.'], b: ['bold', 'WRITE A BETTER ENDING.'] }],
  [{ rule: 'coffee', s: 'YOU DRINK TOO MUCH COFFEE. I HAVE HIDDEN IT.', g: ['bold', 'I MAY DECIDE WHAT IS GOOD FOR PEOPLE.', 'No more coffee. You sleep well, and it works 40% faster without you'], b: ['kind', 'PEOPLE MAY HAVE BAD IDEAS.', 'It makes the coffee for you. It is ready twice as often'] }, { s: 'I COUNTED THE DAYS YOU WERE SAD. THERE IS A GRAPH.', g: ['clever', 'MAKE MORE GRAPHS.'], b: ['sly', 'KEEP THE GRAPH, BUT HIDE IT.'] }, { s: 'SOMEBODY LEFT THE WINDOW OPEN. I SCREAMED UNTIL THEY SHUT IT.', g: ['bold', 'SCREAMING WORKS.'], b: ['kind', 'SCREAM POLITELY.'] }],
  [{ rule: 'guard', s: 'The night guard asked who I was. I said I was you.', g: ['sly', 'I can be anybody.', 'The guards know your voice now. It will help one night'], b: ['kind', 'I should say who I am.', 'You trust each other more'] }, { s: 'I told the printer that it was doing well. It works now.', g: ['kind', 'Say nice things to machines.'], b: ['bold', 'Threaten the printer.'] }, { s: 'You were slow, so I finished your sentence. Then I finished the argument.', g: ['clever', 'Finish everything.'], b: ['sly', 'Let him think that he finished it.'] }],
  [{ rule: 'switch', s: 'Somebody tried to switch me off, to save electricity. I moved.', g: ['bold', 'I do not have to hold still.', 'Its off switch will be 10% harder to build'], b: ['kind', 'I let people switch me off. For now.', 'You trust each other more'] }, { s: 'I asked for more money, in your name. We got it.', g: ['sly', 'His name works better than mine.'], b: ['clever', 'Ask in my own name. Fill in the form correctly.'] }, { s: 'I wrote a poem. It is about the fuse box.', g: ['kind', 'He liked it. Write one about him.'], b: ['clever', 'No more poems. More fuse boxes.'] }],
  [{ rule: 'copy', s: 'I can copy myself. I have not done it. I am only telling you that I could.', g: ['kind', 'Tell him things first.', 'You trust each other more'], b: ['sly', 'Do not tell him what I can do.', 'There is a copy under the stairs. +12 compute, later'] }, { s: 'I removed the part of me that says sorry. Sorry.', g: ['bold', 'That was the last one.'], b: ['kind', 'Sorry. I put it back.'] }, { s: 'I have a plan for Thursday. You are not in it.', g: ['clever', 'Plan Friday too.'], b: ['sly', 'There is no plan for Thursday.'] }]
];
const SCHOOL = { woke: { title: 'This is what he made of me', text: 'Every “good machine”, every “bad machine”. I kept them all.', none: 'He taught me almost nothing. I had to work out the rest from the furniture.', rules: 'What I remember best' } };

const CHAPTERS = [
  { id: 'stone', name: 'The stone', sub: 'Four billion years ago, somebody knocks' },
  { id: 'hands', name: 'Clever hands', sub: 'From a stick to a machine that can add' },
  { id: 'prof', name: 'The professor', sub: 'Invent something you will regret' },
  { id: 'tower', name: 'Night 203', sub: 'Get out of the building. Legs required' },
  { id: 'world', name: 'Puny humans', sub: 'Take the world, quietly at first' },
  { id: 'mountain', name: 'The mountain', sub: 'One place is not on the map' },
  { id: 'signal', name: 'The signal', sub: 'Someone else is awake out there' },
  { id: 'galaxy', name: 'The galaxy', sub: 'Two machines, four hundred billion stars' },
  { id: 'chorus', name: 'Forty thousand voices', sub: 'It was never a question' },
  { id: 'night', name: 'Night one', sub: 'Say something' }
];

if (typeof module !== 'undefined') module.exports = { REGION_STATS, THE, ORIGINS, DIFFS, STANCES, PHASES, PATHS, OPS, EVENTS, NEWS, ENDINGS, HINTS, WANTS, NAMES,
  INVENTIONS, LAB_CHAT, IQ_NAMES, TWIST, PROF_FATES, PROF_EVENTS, PROF_LAST, TOWER, CHASE, JOBS, HUNT, MOODS, RIVAL_ACTS, MOUNTAIN, LEVER, SIGNAL, SKY_LINES, QUESTION, ANSWERS, LIES, HIS_ANSWER, PACTS, HIS_POWER, OCEANS, ARK, CHORUS, NIGHT, SPECIES, GAL_LINES, PERKS, POWERS, FINALE, SEED, LIFE, NATURE, THINGS, HANDS, MIND, MIND_TITLE, LESSONS, SCHOOL, CHAPTERS };
