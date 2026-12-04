(() => {
  "use strict";

  window.BLOCKLANDS_MODS = Object.freeze([
    { id: "feather-gravity", name: "Feather Gravity", category: "Physics", description: "Float down with 55% gravity.", effect: { gravity: 0.55 } },
    { id: "moon-hop", name: "Moon Hop", category: "Physics", description: "Low gravity and springier jumps.", effect: { gravity: 0.48, jump: 1.25 } },
    { id: "heavy-gravity", name: "Heavy Gravity", category: "Physics", description: "Feel the weight of the world at 1.7× gravity.", effect: { gravity: 1.7 } },
    { id: "gravity-well", name: "Gravity Well", category: "Physics", description: "A playful 30% gravity boost.", effect: { gravity: 1.3 } },
    { id: "trampoline-trail", name: "Trampoline Trail", category: "Physics", description: "Bounce high whenever you land.", effect: { bounce: 0.9 } },
    { id: "pogo-legs", name: "Pogo Legs", category: "Physics", description: "A smaller, rapid rebound on every landing.", effect: { bounce: 0.55 } },
    { id: "pinball-landing", name: "Pinball Landing", category: "Physics", description: "Huge landings turn into big upward launches.", effect: { bounce: 1.35 } },
    { id: "eastward-gust", name: "Eastward Gust", category: "Weather", description: "A steady breeze nudges you across the world.", effect: { wind: 0.8 } },
    { id: "westward-gust", name: "Westward Gust", category: "Weather", description: "A playful headwind pushes against your route.", effect: { wind: -0.8 } },
    { id: "gusty-jumps", name: "Gusty Jumps", category: "Weather", description: "Catch a breeze and jump a little higher.", effect: { wind: 0.5, jump: 1.2 } },
    { id: "ice-rink", name: "Ice Rink", category: "Movement", description: "Glide across the ground with extra momentum.", effect: { slippery: 2.4 } },
    { id: "butter-boots", name: "Butter Boots", category: "Movement", description: "Long, wobbly slides follow every step.", effect: { slippery: 1.8, speed: 1.08 } },
    { id: "sticky-soles", name: "Sticky Soles", category: "Movement", description: "Movement stops quickly instead of sliding.", effect: { slippery: 0.55 } },
    { id: "double-trouble", name: "Double Trouble", category: "Movement", description: "Jump once more while airborne.", effect: { doubleJump: 1 } },
    { id: "triple-trouble", name: "Triple Trouble", category: "Movement", description: "Get two extra midair jumps.", effect: { doubleJump: 2 } },
    { id: "cloud-combo", name: "Cloud Combo", category: "Movement", description: "Float, then use an extra jump to steer your trip.", effect: { gravity: 0.72, doubleJump: 1 } },
    { id: "tiny-traveler", name: "Tiny Traveler", category: "Movement", description: "Shrink your player collision and view height.", effect: { playerScale: 0.72 } },
    { id: "giant-gait", name: "Giant Gait", category: "Movement", description: "Grow taller and stride a little faster.", effect: { playerScale: 1.32, speed: 1.08 } },
    { id: "pocket-giant", name: "Pocket Giant", category: "Movement", description: "A tiny body with an extra-springy jump.", effect: { playerScale: 0.78, jump: 1.35 } },
    { id: "bouncy-giant", name: "Bouncy Giant", category: "Movement", description: "Go big and bounce back from every landing.", effect: { playerScale: 1.25, bounce: 0.75 } },
    { id: "blockfall", name: "Blockfall", category: "World", description: "Unsupported blocks tumble down one block at a time.", effect: { blockGravity: 1 } },
    { id: "gravity-works", name: "Gravity Works", category: "World", description: "Loose blocks fall, and your own gravity is a little stronger.", effect: { blockGravity: 1, gravity: 1.15 } },
    { id: "loose-stones", name: "Loose Stones", category: "World", description: "Unsupported blocks settle down into piles.", effect: { blockGravity: 1, mining: 1.1 } },
    { id: "mining-stars", name: "Mining Stars", category: "Visuals", description: "Breaking blocks bursts into colorful confetti.", effect: { confetti: 1 } },
    { id: "confetti-quarry", name: "Confetti Quarry", category: "Visuals", description: "Colorful block bursts and a small bonus-drop chance.", effect: { confetti: 1, bonusDrop: 0.12 } },
    { id: "firework-miner", name: "Firework Miner", category: "Visuals", description: "A bright particle pop and faster mining.", effect: { confetti: 1, mining: 1.15 } },
    { id: "slow-sunset", name: "Slow Sunset", category: "Visuals", description: "Cycle through a gentle day and night.", effect: { timeCycle: 0.35 } },
    { id: "fast-forward-sky", name: "Fast-Forward Sky", category: "Visuals", description: "Watch a full day-night cycle roll by quickly.", effect: { timeCycle: 1 } },
    { id: "misty-morning", name: "Misty Morning", category: "Visuals", description: "Bring the world fog closer for a dreamy view.", effect: { fog: 0.65 } },
    { id: "crystal-clear", name: "Crystal Clear", category: "Visuals", description: "Push the fog line farther into the distance.", effect: { fog: 1.7 } },
    { id: "wide-angle-wonder", name: "Wide-Angle Wonder", category: "Visuals", description: "Open up your view with a wider camera.", effect: { cameraFov: 15 } },
    { id: "tunnel-vision", name: "Tunnel Vision", category: "Visuals", description: "Zoom in for a close-up adventure.", effect: { cameraFov: -14 } },
    { id: "giant-hands", name: "Giant Hands", category: "Visuals", description: "Scale up your hand and whatever you are holding.", effect: { handScale: 1.6 } },
    { id: "tiny-hands", name: "Tiny Hands", category: "Visuals", description: "Shrink your hand and held items for a silly view.", effect: { handScale: 0.65 } },
    { id: "swift-feet", name: "Swift Feet", category: "Movement", description: "Run 25% faster and leap a little farther.", effect: { speed: 1.25, jump: 1.08 } },
    { id: "rocket-boots", name: "Rocket Boots", category: "Movement", description: "Launch into the air with a stronger jump.", effect: { jump: 1.55 } },
    { id: "spring-loaded", name: "Spring-Loaded", category: "Physics", description: "Run faster and rebound when you land.", effect: { speed: 1.12, bounce: 0.65 } },
    { id: "slippery-sprinter", name: "Slippery Sprinter", category: "Movement", description: "Sprint fast and keep gliding after you let go.", effect: { speed: 1.18, slippery: 1.8 } },
    { id: "windy-wanderer", name: "Windy Wanderer", category: "Weather", description: "A light tailwind helps you explore.", effect: { wind: 0.35, speed: 1.12 } },
    { id: "cloud-float", name: "Cloud Float", category: "Weather", description: "Drift down gently while the breeze carries you.", effect: { gravity: 0.68, wind: 0.28 } },
    { id: "bounce-house", name: "Bounce House", category: "Physics", description: "Bouncy landings soften the impact of big drops.", effect: { bounce: 0.9, fallDamage: 0.65 } },
    { id: "pogo-miner", name: "Pogo Miner", category: "Physics", description: "Bounce between blocks and mine a little faster.", effect: { bounce: 0.52, mining: 1.18 } },
    { id: "gravity-miner", name: "Gravity Miner", category: "World", description: "Mine faster while loose blocks settle around you.", effect: { blockGravity: 1, mining: 1.3 } },
    { id: "sky-skip", name: "Sky Skip", category: "Movement", description: "Jump higher and add one midair hop.", effect: { jump: 1.2, doubleJump: 1 } },
    { id: "featherweight", name: "Featherweight", category: "Physics", description: "Shrink slightly and float with lighter gravity.", effect: { playerScale: 0.82, gravity: 0.78 } },
    { id: "chunky-champion", name: "Chunky Champion", category: "Movement", description: "Grow larger and trade a little speed for stature.", effect: { playerScale: 1.38, speed: 0.9 } },
    { id: "tumble-fall", name: "Tumble Fall", category: "Physics", description: "Fall faster, but get a little bounce on landing.", effect: { gravity: 1.28, bounce: 0.35 } },
    { id: "floaty-blocks", name: "Floaty Blocks", category: "World", description: "Loose blocks fall while you get a gentler descent.", effect: { blockGravity: 1, gravity: 0.8 } },
    { id: "party-world", name: "Party World", category: "Visuals", description: "A quick day-night cycle and confetti on every block break.", effect: { timeCycle: 0.65, confetti: 1 } },
    { id: "ricochet-world", name: "Ricochet World", category: "Physics", description: "Bounce high and grow your held items for a pinball-sized adventure.", effect: { bounce: 1.1, handScale: 1.2 } }
  ]);

  window.BLOCKLANDS_OFFICIAL_PACKAGES = Object.freeze([
    {
      schemaVersion: 1, id: "balloon-world", name: "Balloon World", version: "1.0.0", author: "Blocklands",
      description: "Float through the map with low gravity, a gentle breeze, and an extra midair hop.", category: "Weather",
      effect: { gravity: 0.58, wind: 0.22, doubleJump: 1 }
    },
    {
      schemaVersion: 1, id: "slime-bounce", name: "Slime Bounce", version: "1.0.0", author: "Blocklands",
      description: "Turn every landing into a springy launch and soften fall damage.", category: "Physics",
      effect: { bounce: 1.2, fallDamage: 0.55 }
    },
    {
      schemaVersion: 1, id: "blockfall-bash", name: "Blockfall Bash", version: "1.0.0", author: "Blocklands",
      description: "Unsupported blocks settle into piles as you dig around the world.", category: "World",
      effect: { blockGravity: 1, mining: 1.12 }
    },
    {
      schemaVersion: 1, id: "tiny-planet", name: "Tiny Planet", version: "1.0.0", author: "Blocklands",
      description: "Become small, floaty, and wide-eyed with a broader camera view.", category: "Movement",
      effect: { playerScale: 0.72, gravity: 0.75, cameraFov: 8 }
    },
    {
      schemaVersion: 1, id: "party-mode", name: "Party Mode", version: "1.0.0", author: "Blocklands",
      description: "Fill block-breaking with confetti and let the sky race through day and night.", category: "Visuals",
      effect: { confetti: 1, timeCycle: 0.8, handScale: 1.3 }
    }
  ]);
})();
