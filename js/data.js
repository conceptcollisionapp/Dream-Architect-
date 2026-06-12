/* ============================================================
   DREAM ARCHITECT — data.js
   All static game data: realms, structures, laws, insights,
   nightmares, lucidity upgrades, memories, dreamer fragments.
   ============================================================ */

const DATA = {};

/* ---------- Emotions ---------- */
DATA.emotions = {
  wonder:    { name: 'Wonder',    glyph: '✦', color: '#c77dff', desc: 'The raw material of dreams. Spun from astonishment.' },
  joy:       { name: 'Joy',       glyph: '☼', color: '#ffd166', desc: 'Warm and weightless. Dreams float better with it.' },
  curiosity: { name: 'Curiosity', glyph: '?', color: '#64dfdf', desc: 'The itch behind every locked door. Buys understanding.' },
  fear:      { name: 'Fear',      glyph: '▲', color: '#ff5d73', desc: 'Heavy and cold. It frightens dreamers away — unless you transmute it.' },
};

/* ---------- Realms ---------- */
DATA.realms = [
  {
    id: 0, name: 'The Velvet Shallows', cost: 0,
    bonus: { all: 1 },
    bonusText: 'Where every architect begins.',
    desc: 'The soft violet tide where new sleepers wash ashore. The sand here is made of ground-up lullabies.',
    hues: [262, 292, 222],
  },
  {
    id: 1, name: 'The Escher Districts', cost: 5,
    bonus: { wonder: 1.5 },
    bonusText: 'Wonder production ×1.5 (permanent). Unlocks new architecture.',
    desc: 'A city folded against itself. Every staircase is also a ceiling. The pigeons walk on the undersides of bridges and consider you the strange one.',
    hues: [172, 318, 205],
  },
  {
    id: 2, name: 'The Sea of Slow Stars', cost: 25,
    bonus: { all: 2 },
    bonusText: 'ALL production ×2 (permanent). Unlocks new architecture.',
    desc: 'An ocean at the bottom of the sky. The stars here sank long ago and drift like jellyfish, still shining, perfectly content.',
    hues: [228, 48, 268],
  },
  {
    id: 3, name: 'The Marrow Garden', cost: 120,
    bonus: { all: 3 },
    bonusText: 'ALL production ×3 (permanent). Unlocks new architecture.',
    desc: 'Everything here is alive, including the silence. Flowers bloom inside flowers. The path remembers your footsteps and grows soft where you walk.',
    hues: [138, 332, 88],
  },
  {
    id: 4, name: 'The Static Cathedral', cost: 600,
    bonus: { all: 5 },
    bonusText: 'ALL production ×5 (permanent). Unlocks the final architecture.',
    desc: 'The space between channels. A church built from every signal that was never received. The choir sings in test patterns, and it is beautiful.',
    hues: null, // special: cycles through the whole spectrum
  },
];

/* ---------- Structures (impossible architecture) ----------
   produces: passive emotion/sec per building
   special structures handled in game logic by id:
     clock      → +4% all production each
     lighthouse → transmutes 1 fear/s each into 25 wonder
     orchard    → +1% weave power each
     door       → shooting thoughts arrive 6% more often each
----------------------------------------------------------- */
DATA.structures = [
  {
    id: 'loom', name: 'Loom of First Light', glyph: '✶', realm: 0,
    base: { wonder: 15 }, scale: 1.15, produces: { wonder: 0.5 },
    desc: 'Weaves the pale threads of almost-morning into cloth that remembers being sky.',
  },
  {
    id: 'stairway', name: 'Unfinished Staircase', glyph: '〽', realm: 0,
    base: { wonder: 90 }, scale: 1.15, produces: { wonder: 3 },
    desc: 'Climbs in four directions at once. The top step is wherever you decide to stop climbing.',
  },
  {
    id: 'garden', name: 'Garden of Upward Rain', glyph: '☔', realm: 0,
    base: { wonder: 320 }, scale: 1.15, produces: { joy: 2 },
    desc: 'Here the rain falls home to its clouds, and the flowers lean down from the sky to watch it go.',
  },
  {
    id: 'pool', name: 'Moon Pool', glyph: '☾', realm: 0,
    base: { wonder: 750, joy: 120 }, scale: 1.15, produces: { curiosity: 1.5 },
    desc: 'A perfect circle of water that only reflects things which have not happened yet.',
  },
  {
    id: 'library', name: 'Library of Unwritten Books', glyph: '⌸', realm: 0,
    base: { wonder: 1900, curiosity: 60 }, scale: 1.15, produces: { wonder: 9, curiosity: 0.8 },
    desc: 'Every book anyone almost wrote. The shelves sort themselves by regret, and then, slowly, by hope.',
  },
  {
    id: 'lighthouse', name: 'Lighthouse of Held Breath', glyph: '𓊝', realm: 0,
    base: { wonder: 2600 }, scale: 1.18, produces: {},
    desc: 'Its beam finds whatever the dark is hiding, and forgives it. Each transmutes 1 Fear/s into 25 Wonder.',
  },
  {
    id: 'clock', name: 'Clocktower, Melting', glyph: '◷', realm: 0,
    base: { wonder: 4200, joy: 650 }, scale: 1.3, produces: {},
    desc: 'Time drips off its face and pools warm on the floor, where the lost minutes nap. ALL production +4% each.',
  },
  {
    id: 'whale', name: 'Skywhale, Ancient & Patient', glyph: '𓆝', realm: 1,
    base: { wonder: 26000, joy: 4200 }, scale: 1.15, produces: { wonder: 60, joy: 18, curiosity: 4 },
    desc: 'It has been crossing this particular sky since before sleeping was invented. It hums in colors.',
  },
  {
    id: 'orchard', name: 'Orchard of Mirrors', glyph: '◈', realm: 1,
    base: { joy: 9500 }, scale: 1.15, produces: { joy: 35 },
    desc: 'The fruit is reflective. Bite one and briefly taste being someone who loves you. Weave power +1% each.',
  },
  {
    id: 'door', name: 'Door That Opens Inward', glyph: '⌻', realm: 1,
    base: { wonder: 19000, curiosity: 1600 }, scale: 1.15, produces: { curiosity: 12 },
    desc: 'Not inward into the room. Inward into the door. Shooting thoughts arrive 6% more often each.',
  },
  {
    id: 'bells', name: 'Choir of Hollow Bells', glyph: '♆', realm: 2,
    base: { wonder: 260000 }, scale: 1.15, produces: { wonder: 600, joy: 80 },
    desc: 'They ring the notes between the notes. Sleepers three dreams away roll over and smile.',
  },
  {
    id: 'amber', name: 'Pocket Sun in Amber', glyph: '☉', realm: 2,
    base: { wonder: 1.3e6, joy: 210000 }, scale: 1.15, produces: { wonder: 3200, joy: 950 },
    desc: 'A sunrise that was caught mid-yawn and preserved. Warm to stand near. Warmer to believe in.',
  },
  {
    id: 'heart', name: 'Heart of the Marrow Garden', glyph: '❧', realm: 3,
    base: { wonder: 5.5e7, curiosity: 1.1e6 }, scale: 1.15, produces: { wonder: 42000, joy: 8500, curiosity: 2100 },
    desc: 'The garden grew a heart so it could love the dreamers back. It beats once per dream, everywhere at once.',
  },
  {
    id: 'organ', name: 'Organ of Beautiful Static', glyph: '▦', realm: 4,
    base: { wonder: 6e9 }, scale: 1.15, produces: { wonder: 2.2e6, joy: 420000, curiosity: 110000 },
    desc: 'Every pipe is an untuned frequency. Played together they form the song your radio was always trying to find.',
  },
];

/* ---------- Dream Laws (toggleable physics, limited slots) ---------- */
DATA.laws = [
  {
    id: 'gravity', name: 'Gravity Is a Suggestion', glyph: '⇅',
    desc: 'Everything floats a little. Wonder ×1.5, but Joy ×0.8 — some dreamers miss the ground.',
  },
  {
    id: 'honey', name: 'Time Flows Like Honey', glyph: '⧖',
    desc: 'Slow, golden, thorough. ALL production ×1.25, but dreamers arrive at ×0.75 speed.',
  },
  {
    id: 'doors', name: 'All Doors Are the Same Door', glyph: '⊟',
    desc: 'Endlessly interesting, mildly ominous. Curiosity ×1.75, but generates +0.5 Fear/s.',
  },
  {
    id: 'colors', name: 'Colors Have Sounds', glyph: '♬',
    desc: 'Orange is a trumpet. Teal is rain on a tin roof. Joy ×1.5, Curiosity ×0.85.',
  },
  {
    id: 'moon', name: 'The Moon Is Always Watching', glyph: '◐',
    desc: 'Kindly, like a grandmother. Nightmares come 40% less often; frightened dreamers leak half as much Fear.',
  },
  {
    id: 'edges', name: 'Nothing Has Edges', glyph: '◌',
    desc: 'Everything blends into everything. Weave power ×3, ALL passive production ×0.9.',
  },
  {
    id: 'fly', name: 'Everyone Can Fly Here', glyph: '𓅪',
    desc: 'Word gets around. Dreamers arrive ×1.5 faster and capacity +2.',
  },
  {
    id: 'sleep', name: 'Sleep Is a Place', glyph: '⌂',
    desc: 'The dream keeps your seat warm. Offline dreaming yields ×1.5.',
  },
];

/* ---------- Insights (one-time upgrades, cost Curiosity, reset at Dawn) ---------- */
DATA.insights = [
  { id: 'fingers',  name: 'Lucid Fingers',          cost: 75,     desc: 'Your hands remember they are made of intention. Weave power ×3.' },
  { id: 'recurring',name: 'Recurring Dream',         cost: 320,    desc: 'Everything that happens, happens again, slightly better. ALL production ×1.25.' },
  { id: 'shared',   name: 'Shared Dreaming',         cost: 850,    desc: 'You knock politely on adjacent sleeps. Dreamer capacity +4.' },
  { id: 'falling',  name: 'The Falling Trick',       cost: 2100,   desc: 'Falling is just flying, downward, briefly. Shooting thoughts grant ×3.' },
  { id: 'deeper',   name: 'One Layer Deeper',        cost: 5500,   desc: 'A dream inside the dream, like a pearl. ALL production ×1.5.' },
  { id: 'symbol',   name: 'Symbol Fluency',          cost: 13000,  desc: 'You read nightmares the way sailors read weather. Nightmare rewards ×2.' },
  { id: 'honeycomb',name: 'Honeycomb of Hours',      cost: 32000,  desc: 'Stored time, hexagonal and sweet. Offline dreaming yields ×2.' },
  { id: 'fractal',  name: 'Fractal Foundations',     cost: 85000,  desc: 'Every building contains a smaller version of itself, awake. Wonder ×2.' },
  { id: 'chorus',   name: 'The Quiet Chorus',        cost: 220000, desc: 'Everything hums along with everything else. Joy ×2, Curiosity ×2.' },
  { id: 'axis',     name: 'Axis Mundi',              cost: 1e6,    desc: 'A pole through the center of all sleeping worlds. ALL production ×2.' },
];

/* ---------- Lucidity Upgrades (permanent, survive Dawn) ---------- */
DATA.lucidUpgrades = [
  { id: 'remember', name: 'Remember the Door',     cost: 2,  max: 1, desc: 'Each new dream begins with 5 Looms of First Light already humming.' },
  { id: 'slot3',    name: 'A Third Law',           cost: 3,  max: 1, desc: 'Hold three dream laws at once. Reality objects, then relents.' },
  { id: 'weaver',   name: 'Practiced Weaver',      cost: 4,  max: 1, desc: 'Ten thousand dreams of folding light. Weave power ×5.' },
  { id: 'gentle',   name: 'Gentle Dawn',           cost: 5,  max: 1, desc: 'The sun rises slowly, out of respect. Keep 10% of emotions through Dawn.' },
  { id: 'beacon',   name: 'Beacon in the Deep Sleep', cost: 8, max: 1, desc: 'Sleepers see your light from far-off pillows. Arrival ×1.5, capacity +3.' },
  { id: 'slot4',    name: 'A Fourth Law',          cost: 9,  max: 1, desc: 'Four laws. The physicists in the waking world feel a vague unease.' },
  { id: 'deep',     name: 'Deep Dreamer',          cost: 10, max: 5, costScale: 4, desc: 'You sink a stratum further into sleep. ALL production ×2. (Stacks.)' },
  { id: 'sigil',    name: "Architect's Sigil",     cost: 12, max: 1, desc: 'Your signature on the underside of sleep. ALL production +2% per Lucidity held.' },
  { id: 'whisper',  name: 'Nightmare Whisperer',   cost: 15, max: 1, desc: 'Half of all unattended nightmares simply lie down and dissolve, soothed.' },
  { id: 'slot5',    name: 'A Fifth Law',           cost: 22, max: 1, desc: 'Five laws at once. The dream creaks pleasantly, like an old ship.' },
];

/* ---------- Nightmares ----------
   weakness: 'embrace' (Joy) | 'illuminate' (Curiosity) | 'transform' (Wonder)
---------------------------------- */
DATA.approaches = {
  embrace:    { name: 'Embrace', emotion: 'joy',       glyph: '♡', verb: 'Wrap it in warmth',
                hint: 'craves warmth' },
  illuminate: { name: 'Illuminate', emotion: 'curiosity', glyph: '◉', verb: 'See it truly',
                hint: 'cannot survive being seen' },
  transform:  { name: 'Transform', emotion: 'wonder',  glyph: '✶', verb: 'Reshape it utterly',
                hint: 'has forgotten it could be anything else' },
};

DATA.nightmares = [
  { id: 'exam', name: 'The Unfinished Exam', weakness: 'illuminate',
    desc: 'Pages multiply under their pen. The questions are in a language they knew yesterday. It thrives in confusion and hides from understanding — it cannot survive being truly seen.' },
  { id: 'hallway', name: 'The Endless Hallway', weakness: 'transform',
    desc: 'Doors recede as they run. The carpet pattern repeats like a stutter. Its endlessness is only a habit — it has forgotten it could be anything else.' },
  { id: 'caller', name: 'The Caller With No Face', weakness: 'embrace',
    desc: 'The phone rings and rings and the voice has no mouth. Beneath the static it is unbearably lonely — it craves warmth more than it wants to frighten.' },
  { id: 'teeth', name: 'Teeth Like Falling Stars', weakness: 'transform',
    desc: 'One by one they loosen and drop, glittering. The dreamer cups their hands to catch them. Falling is its only trick — it has forgotten it could be anything else. Stars, perhaps.' },
  { id: 'house', name: 'The House That Rearranges', weakness: 'embrace',
    desc: 'Their childhood home, but the hallways have traded places and the kitchen is grieving. The house is not cruel. It is confused, and it craves warmth — someone to stay.' },
  { id: 'wave', name: 'The Slow Wave', weakness: 'illuminate',
    desc: 'A wall of dark water, taller than memory, frozen mid-curl on the horizon. It is all threat and no arrival. Look closely — it cannot survive being truly seen for the shallow thing it is.' },
  { id: 'late', name: 'Late For Everything Forever', weakness: 'transform',
    desc: "The clocks disagree and all of them are right. The train is leaving in every direction. Its urgency is just a shape it's stuck in — it has forgotten time could be anything else." },
  { id: 'crowd', name: 'The Crowd That Stares', weakness: 'embrace',
    desc: 'A thousand faces turn at once, expressionless. But each face is the dreamer, waiting to be liked. The crowd craves warmth — greet it like an old friend.' },
  { id: 'fall', name: 'The Long Fall', weakness: 'transform',
    desc: 'The ground rushes up forever and never arrives. The wind has opinions. Falling has forgotten it could be anything else — remind it that it is one wingbeat away from flight.' },
  { id: 'static', name: 'The Voice of Static', weakness: 'illuminate',
    desc: 'Between stations, something says their name. Almost. It feeds on the almost. Tune in fully — it cannot survive being clearly heard.' },
  { id: 'wilt', name: 'The Garden of Wilting Names', weakness: 'embrace',
    desc: 'Flowers labeled with everyone they have ever loved, drooping one by one. The garden is not death — it is fear of forgetting, and it craves warmth, to be tended.' },
  { id: 'dog', name: 'The Black Dog at the Edge', weakness: 'embrace',
    desc: 'It has followed the dreamer through nine nights, huge and silent at the treeline. Look at its ears. Look at its hopeful, terrible tail. It craves warmth. It always has.' },
];

/* ---------- Memories (achievements; each +2% ALL production) ---------- */
DATA.memories = [
  { id: 'm_weave1',   name: 'First Thread',          desc: 'Weave wonder by hand once.',            test: s => s.stats.weaves >= 1 },
  { id: 'm_weave500', name: 'Calloused Starlight',   desc: 'Weave 500 times.',                      test: s => s.stats.weaves >= 500 },
  { id: 'm_build1',   name: 'Cornerstone of Fog',    desc: 'Raise your first structure.',           test: s => totalStructures(s) >= 1 },
  { id: 'm_build25',  name: 'Improbable Skyline',    desc: 'Raise 25 structures.',                  test: s => totalStructures(s) >= 25 },
  { id: 'm_build100', name: 'Citywide Impossible',   desc: 'Raise 100 structures.',                 test: s => totalStructures(s) >= 100 },
  { id: 'm_dream1',   name: 'First Guest',           desc: 'Host a dreamer.',                       test: s => s.stats.dreamersHosted >= 1 },
  { id: 'm_dream10',  name: 'Full House of Sleep',   desc: 'Host 10 dreamers in total.',            test: s => s.stats.dreamersHosted >= 10 },
  { id: 'm_dream50',  name: 'The Famous Pillow',     desc: 'Host 50 dreamers in total.',            test: s => s.stats.dreamersHosted >= 50 },
  { id: 'm_night1',   name: 'Gentle With Monsters',  desc: 'Soothe your first nightmare.',          test: s => s.stats.nightmaresSoothed >= 1 },
  { id: 'm_night10',  name: 'Therapist of the Deep', desc: 'Soothe 10 nightmares.',                 test: s => s.stats.nightmaresSoothed >= 10 },
  { id: 'm_night30',  name: 'Nothing Here Bites',    desc: 'Soothe 30 nightmares.',                 test: s => s.stats.nightmaresSoothed >= 30 },
  { id: 'm_thought1', name: 'Caught Mid-Air',        desc: 'Catch a shooting thought.',             test: s => s.stats.thoughtsCaught >= 1 },
  { id: 'm_thought25',name: 'Butterfly Net of Mind', desc: 'Catch 25 shooting thoughts.',           test: s => s.stats.thoughtsCaught >= 25 },
  { id: 'm_w10k',     name: 'A Modest Astonishment', desc: 'Shape 10,000 Wonder in one dream.',     test: s => s.totalWonder >= 1e4 },
  { id: 'm_w1m',      name: 'Industrial Awe',        desc: 'Shape 1 million Wonder in one dream.',  test: s => s.totalWonder >= 1e6 },
  { id: 'm_w1b',      name: 'Billionfold Marvel',    desc: 'Shape 1 billion Wonder in one dream.',  test: s => s.totalWonder >= 1e9 },
  { id: 'm_dawn1',    name: 'The First Morning',     desc: 'Greet the Dawn once.',                  test: s => s.stats.dawns >= 1 },
  { id: 'm_dawn5',    name: 'Serial Sunriser',       desc: 'Greet the Dawn 5 times.',               test: s => s.stats.dawns >= 5 },
  { id: 'm_law',      name: 'Local Physics Vandal',  desc: 'Enact a dream law.',                    test: s => s.stats.lawsEnacted >= 1 },
  { id: 'm_realm4',   name: 'Keys to the Static',    desc: 'Unlock the Static Cathedral.',          test: s => s.realmsUnlocked.includes(4) },
];

function totalStructures(s) {
  let n = 0;
  for (const k in s.structures) n += s.structures[k];
  return n;
}

/* ---------- Dreamer name fragments ---------- */
DATA.dreamerWho = [
  'a baker', 'a violinist', 'an astronomer', 'a night nurse', 'a child', 'a cartographer',
  'a tired teacher', 'a lighthouse keeper', 'a poet', 'a programmer', 'a gardener',
  'a bus driver', 'a painter', 'an old sailor', 'a librarian', 'a beekeeper',
  'a locksmith', 'a tightrope walker', 'a radio host', 'a stone mason',
];
DATA.dreamerDetail = [
  'who forgot a song', 'who counts stars to fall asleep', 'who misses the sea',
  "dreaming of their grandmother's kitchen", 'with a word stuck on the tip of their tongue',
  'who flies in every dream', 'who never dreams in color', 'who fell asleep mid-sentence',
  'chasing a door that keeps moving', 'who hums in their sleep', 'fresh off the night shift',
  'who wished on the wrong star', 'who can taste music tonight', 'carrying an unsent letter',
  'who laughed today for no reason', 'who left the window open on purpose',
  'who is owed an apology', 'who names every spider they meet', 'learning to whistle in the dream',
  'who planted something today',
];

DATA.moods = {
  wondering: { emotion: 'wonder',    glyph: '✦', color: '#c77dff' },
  joyful:    { emotion: 'joy',       glyph: '☼', color: '#ffd166' },
  curious:   { emotion: 'curiosity', glyph: '?', color: '#64dfdf' },
  afraid:    { emotion: 'fear',      glyph: '▲', color: '#ff5d73' },
};
