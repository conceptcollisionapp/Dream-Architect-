# 🌙 Dream Architect

*An idle game of impossible sleep.*

Somewhere, someone just fell asleep — and the place they landed is **yours to build**.

You are a Dream Architect: a shaper of the soft country behind closed eyes. Weave Wonder
by hand, raise architecture that could never stand in the waking world, bend the laws of
dream physics, and — when nightmares come crawling out of the dark — face them gently and
take them apart.

**Zero dependencies. No build step. Just open `index.html` in a browser and start dreaming.**

---

## How to play

```
git clone <this repo>
open index.html        # or just double-click it
```

Everything saves automatically to your browser (localStorage), with offline progress
while you're awake.

## The shape of the game

### ✦ Emotions are currency
| Emotion | What it does |
|---|---|
| ✦ **Wonder** | The raw material of dreams. Buys most architecture. |
| ☼ **Joy** | Warm and weightless. Used to *Embrace* nightmares. |
| ? **Curiosity** | Buys **Insights** — powerful run upgrades. Used to *Illuminate* nightmares. |
| ▲ **Fear** | Leaks from unattended nightmares. Scares new dreamers away — unless you build Lighthouses to transmute it into Wonder. |
| 👁 **Lucidity** | Prestige currency, earned by greeting the Dawn. Permanent. |

### 🏗 Impossible architecture
Fourteen structures, from the **Loom of First Light** to the **Organ of Beautiful
Static** — each one floats in the dreamscape and produces emotion while dreamers sleep.
Some are strange: the melting Clocktower amplifies everything, the Door That Opens Inward
attracts shooting thoughts, the Orchard of Mirrors strengthens your hands.

### ⚖ Dream Laws
Sculpt the physics of your dream with toggleable laws — *Gravity Is a Suggestion*,
*Time Flows Like Honey*, *All Doors Are the Same Door* — each a trade-off, with limited
law slots (more through Lucidity).

### 💤 Dreamers
Sleepers drift into your dream — *a violinist who forgot a song*, *a child who counts
stars*. Each dreamer amplifies all production and trickles their mood-emotion into your
reserves. When they wake naturally, they leave a parting gift.

### 🌑 Nightmares
Periodically a nightmare grips a dreamer: *The Endless Hallway*, *The Caller With No
Face*, *The Black Dog at the Edge*. Click the dark mass and choose how to meet it —
**Embrace** (Joy), **Illuminate** (Curiosity), or **Transform** (Wonder). Read the
nightmare's description: it tells you what it truly needs. Get it right and it unravels
into a shower of rewards and the dreamer's gratitude. Ignore it and the dreamer flees,
leaking Fear into your dream.

### ⚡ Lucid Surge & shooting thoughts
A surge meter charges over time — release it for 12 seconds of ×8 kaleidoscopic
overdrive. Shooting thoughts streak across the sky; catch them mid-air for bursts
of Wonder.

### ☀ The Dawn (prestige)
End the dream. Every tower becomes morning light; the dreamers carry pieces of your
architecture into their day. You keep **Lucidity**, which buys permanent arts
(extra law slots, Gentle Dawn, the Nightmare Whisperer…) and unlocks new **realms of
sleep**, each with its own palette and a permanent production bonus:

1. **The Velvet Shallows** — where every architect begins
2. **The Escher Districts** — a city folded against itself
3. **The Sea of Slow Stars** — an ocean at the bottom of the sky
4. **The Marrow Garden** — everything here is alive, including the silence
5. **The Static Cathedral** — the space between channels

### 🌟 Memories
Twenty achievements that survive everything, each adding +2% production forever.

---

## Files

```
index.html      shell
style.css       glassy UI over the dreamscape
js/data.js      realms, structures, laws, insights, nightmares, upgrades, memories
js/game.js      simulation: production math, dreamers, nightmares, prestige, saves
js/canvas.js    the living dreamscape renderer (nebulas, auroras, architecture, orbs)
js/ui.js        panels, tabs, modals, toasts
js/main.js      boot + the eternal loop
```

Sleep well. Build strange.
