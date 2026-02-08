const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// --- Sound Manager ---
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
let soundEnabled = true;

const sfx = {
    shoot: (type) => {
        if (!soundEnabled) return;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        const now = audioCtx.currentTime;
        
        if (type === 'sniper' || type === 'railgun') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(150, now);
            osc.frequency.exponentialRampToValueAtTime(50, now + 0.3);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
            osc.start(now);
            osc.stop(now + 0.3);
        } else if (type === 'laser') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(800, now);
            osc.frequency.linearRampToValueAtTime(400, now + 0.1);
            gain.gain.setValueAtTime(0.05, now);
            gain.gain.linearRampToValueAtTime(0, now + 0.1);
            osc.start(now);
            osc.stop(now + 0.1);
        } else {
            // Default pew
            osc.type = 'square';
            osc.frequency.setValueAtTime(300 + Math.random()*50, now);
            osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
            gain.gain.setValueAtTime(0.05, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
            osc.start(now);
            osc.stop(now + 0.1);
        }
    },
    hit: () => {
        if (!soundEnabled) return;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        const now = audioCtx.currentTime;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(100, now);
        osc.frequency.exponentialRampToValueAtTime(50, now + 0.1);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
    },
    build: () => {
        if (!soundEnabled) return;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        const now = audioCtx.currentTime;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, now);
        osc.frequency.setValueAtTime(600, now + 0.1);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
    },
    combine: () => {
        if (!soundEnabled) return;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        const now = audioCtx.currentTime;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, now);
        osc.frequency.linearRampToValueAtTime(800, now + 0.2);
        osc.frequency.linearRampToValueAtTime(1200, now + 0.4);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
    }
};

function resumeAudio() {
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}
window.addEventListener('click', resumeAudio);
window.addEventListener('keydown', resumeAudio);

// --- Meta Progression ---
const meta = {
    credits: 0,
    upgrades: {
        damage: 0, // +10% per level
        economy: 0, // +50 start money per level
        health: 0,  // +10 lives per level
        rate: 0,    // +5% fire rate per level
        range: 0,   // +5% range per level
        crit: 0     // +2% crit chance per level
    }
};

function loadMeta() {
    const saved = localStorage.getItem('td_meta');
    if (saved) {
        const parsed = JSON.parse(saved);
        meta.credits = parsed.credits || 0;
        meta.upgrades = { ...meta.upgrades, ...parsed.upgrades };
    }
    updateMetaUI();
}

function saveMeta() {
    localStorage.setItem('td_meta', JSON.stringify(meta));
    updateMetaUI();
}

function updateMetaUI() {
    const creditsEl = document.getElementById('meta-credits-display');
    if (creditsEl) creditsEl.textContent = meta.credits;
    
    // Helper to update upgrade UI
    const updateBtn = (key, baseCost) => {
        const lvl = meta.upgrades[key];
        const cost = (lvl + 1) * baseCost;
        const costEl = document.getElementById(`upg-${key}-cost`);
        if (costEl) costEl.textContent = cost;
        const lvlEl = document.getElementById(`upg-${key}-lvl`);
        if (lvlEl) lvlEl.textContent = lvl;
        const btn = document.getElementById(`btn-buy-${key}`);
        if (btn) btn.disabled = meta.credits < cost;

        // Visual Bars
        const barsContainer = document.getElementById(`upg-${key}-bars`);
        if (barsContainer) {
            barsContainer.innerHTML = '';
            // Display up to 10 bars for context, or just lvl + 1
            // Let's do 10 bars as a "stage" or just show current lvl pips + 1 ghost pip
            const maxVisible = Math.max(10, lvl + 1);
            for (let i = 0; i < maxVisible; i++) {
                const pip = document.createElement('div');
                pip.className = 'level-pip';
                if (i < lvl) {
                    pip.classList.add('active');
                } else if (i === lvl) {
                    pip.classList.add('next');
                }
                barsContainer.appendChild(pip);
            }
        }
    };

    updateBtn('damage', 100);
    updateBtn('economy', 100);
    updateBtn('health', 100);
    updateBtn('rate', 100);
    updateBtn('range', 100);
    updateBtn('crit', 100);
}

function buyUpgrade(type) {
    const cost = (meta.upgrades[type] + 1) * 100;
    if (meta.credits >= cost) {
        meta.credits -= cost;
        meta.upgrades[type]++;
        saveMeta();
        sfx.build(); // Reuse sound
    }
}

// --- Constants & Config ---
const TILE_SIZE = 40;
let GRID_W = 30; // Dynamic
let GRID_H = 20; // Dynamic
const FPS = 60;

// Camera State
const camera = {
    x: 0,
    y: 0,
    zoom: 1,
    targetZoom: 1,
    zoomFocusX: 0,
    zoomFocusY: 0,
    zoomFocusWorldX: 0,
    zoomFocusWorldY: 0,
    dragging: false,
    lastMouseX: 0,
    lastMouseY: 0
};

// Seeded Random
let currentSeed = 1;
function sRandom() {
    var x = Math.sin(currentSeed++) * 10000;
    return x - Math.floor(x);
}

// Game State
const state = {
    money: 150,
    lives: 20,
    wave: 1,
    isWaveActive: false,
    enemies: [],
    towers: [],
    projectiles: [],
    particles: [],
    selection: null, // Selected tower
    waveConfig: [],
    gameOver: false,
    paused: false,
    tick: 0,
    spawning: false,
    enemiesToSpawn: 0,
    critChance: 0,
    damageMult: 1,
    rangeMult: 1,
    cooldownMult: 1,
    hoverGridX: -1,
    hoverGridY: -1,
    isAltPressed: false,
    isMouseDown: false,
    gameSpeed: 1
};

function cycleSpeed() {
    const speeds = [0.25, 0.5, 1, 2, 4];
    let idx = speeds.indexOf(state.gameSpeed);
    if (idx === -1) idx = 2; // Default to 1
    idx = (idx + 1) % speeds.length;
    setSpeed(speeds[idx]);
}

function setSpeed(speed) {
    state.gameSpeed = speed;
    const display = document.getElementById('speed-display-val');
    if (display) display.textContent = 'x' + speed;
    
    // Update active button state
    document.querySelectorAll('.speed-btn').forEach(btn => {
        btn.classList.remove('active');
        if (parseFloat(btn.dataset.speed) === speed) {
            btn.classList.add('active');
        }
    });
}

// Map Path (Waypoints) - Dynamic
let paths = []; // Array of arrays

// Tower Definitions
const TOWER_TYPES = {
    'basic': { name: 'Пушка', color: '#aaa', range: 120, damage: 10, cooldown: 40, price: 50, type: 'projectile', barrelLength: 20, rotationSpeed: 0.1, damageType: 'physical' },
    'rapid': { name: 'Пулемет', color: '#ffeb3b', range: 100, damage: 4, cooldown: 10, price: 70, type: 'projectile', barrelLength: 22, rotationSpeed: 0.15, damageType: 'physical' },
    'sniper': { name: 'Снайпер', color: '#ff3d00', range: 350, minRange: 100, damage: 40, cooldown: 120, price: 100, type: 'projectile', barrelLength: 35, rotationSpeed: 0.05, damageType: 'physical' },
    'ice': { name: 'Лед', color: '#00bcd4', range: 120, damage: 5, cooldown: 60, price: 80, effect: 'slow', type: 'pulse', damageType: 'elemental' },
    'poison': { name: 'Яд', color: '#4caf50', range: 110, damage: 2, cooldown: 80, price: 60, effect: 'poison', type: 'projectile', splash: 40, barrelLength: 15, rotationSpeed: 0.1, damageType: 'elemental' },
    
    // Tier 2 (Combinations)
    'double': { name: 'Двустволка', color: '#666', range: 140, damage: 25, cooldown: 35, type: 'projectile', barrelLength: 22, rotationSpeed: 0.08, damageType: 'physical' },
    'minigun': { name: 'Миниган', color: '#ffa000', range: 120, damage: 8, cooldown: 5, type: 'projectile', barrelLength: 25, rotationSpeed: 0.12, damageType: 'physical' },
    'railgun': { name: 'Рельсотрон', color: '#b71c1c', range: 400, damage: 150, cooldown: 150, type: 'instant', barrelLength: 30, rotationSpeed: 0.03, damageType: 'energy' }, 
    'blizzard': { name: 'Вьюга', color: '#006064', range: 150, damage: 10, cooldown: 60, effect: 'freeze', type: 'aoe', damageType: 'elemental' },
    'laser': { name: 'Лазер', color: '#e91e63', range: 180, damage: 2, cooldown: 1, type: 'laser', barrelLength: 20, rotationSpeed: 0.2, damageType: 'energy' },
    'missile': { name: 'Ракетница', color: '#795548', range: 200, damage: 60, cooldown: 90, type: 'missile', splash: 60, barrelLength: 10, rotationSpeed: 0.05, damageType: 'explosive' },
};

// Combination Recipes (Order doesn't matter, we sort keys)
const RECIPES = {
    'basic+basic': 'double',
    'rapid+rapid': 'minigun',
    'sniper+sniper': 'railgun',
    'ice+ice': 'blizzard',
    'basic+rapid': 'laser',
    'rapid+sniper': 'missile',
    'poison+rapid': 'laser'
};

// Tetromino Shapes
const TETROMINOES = {
    'I': [[1,1,1,1]],
    'O': [[1,1],[1,1]],
    'T': [[0,1,0],[1,1,1]],
    'S': [[0,1,1],[1,1,0]],
    'Z': [[1,1,0],[0,1,1]],
    'J': [[1,0,0],[1,1,1]],
    'L': [[0,0,1],[1,1,1]]
};

// --- Classes ---

class Enemy {
    constructor(type, hpMultiplier, isBoss = false, variant = 'normal') {
        this.shapeKey = type;
        this.shape = TETROMINOES[type];
        this.pathIndex = 0;
        
        // Select a path
        if (paths.length > 0) {
            const pathObj = paths[Math.floor(Math.random() * paths.length)];
            
            // Double path: 50% chance for second lane
            if (pathObj.type === 'double' && Math.random() > 0.5) {
                // Lane 2: Offset by 1 grid unit (South-East track of the 2x2 block)
                this.path = pathObj.points.map(p => ({ x: p.x + 1, y: p.y + 1 }));
            } else {
                // Lane 1: Default track (North-West track)
                this.path = pathObj.points;
            }
        } else {
            this.path = [{x:0, y:0}]; // Fallback
        }

        // Position relative to path
        let start = this.path[0];
        this.x = start.x * TILE_SIZE;
        this.y = start.y * TILE_SIZE;
        
        this.variant = variant;
        this.speed = isBoss ? 0.5 : 1.2; // Lowered from 1.5
        
        // Variant mods
        if (variant === 'fast') {
            this.speed *= 1.5;
        } else if (variant === 'tank') {
            this.speed *= 0.6;
        }

        this.baseSpeed = this.speed;
        
        let hp = (isBoss ? 500 : 20) * hpMultiplier;
        if (variant === 'fast') hp *= 0.6;
        if (variant === 'tank') hp *= 2.5;
        
        this.hp = hp;
        this.maxHp = this.hp;
        this.isBoss = isBoss;
        this.width = this.shape[0].length * (TILE_SIZE/2); // Smaller rendering
        this.height = this.shape.length * (TILE_SIZE/2);
        
        // Status effects
        this.slowTimer = 0;
        this.poisonTimer = 0;
        this.frozenTimer = 0;
        this.poisonTickTimer = 0;
        
        // Color
        if (isBoss) {
            this.color = '#fff';
        } else if (variant === 'fast') {
            this.color = '#ff3333'; // Red-ish
        } else if (variant === 'tank') {
            this.color = '#33ff33'; // Green-ish
        } else {
            const colors = ['#f00', '#0f0', '#00f', '#ff0', '#0ff', '#f0f', '#fa0'];
            this.color = colors[Math.floor(Math.random() * colors.length)];
        }
    }

    update(dt = 1) {
        // Status Effects
        let currentSpeed = this.baseSpeed;
        if (this.frozenTimer > 0) {
            currentSpeed = 0;
            this.frozenTimer -= dt;
        } else if (this.slowTimer > 0) {
            currentSpeed = this.baseSpeed * 0.5;
            this.slowTimer -= dt;
        }
        
        if (this.poisonTimer > 0) {
            this.poisonTickTimer += dt;
            if (this.poisonTickTimer >= 60) {
                this.takeDamage(5); // Poison tick
                this.poisonTickTimer = 0;
            }
            this.poisonTimer -= dt;
        } else {
            this.poisonTickTimer = 0;
        }

        // Movement
        if (currentSpeed > 0) {
            let target = this.path[this.pathIndex + 1];
            if (!target) return; // End of path

            let tx = target.x * TILE_SIZE;
            let ty = target.y * TILE_SIZE;

            let dx = tx - this.x;
            let dy = ty - this.y;
            let dist = Math.sqrt(dx*dx + dy*dy);

            const moveStep = currentSpeed * dt;

            if (dist < moveStep) {
                this.x = tx;
                this.y = ty;
                this.pathIndex++;
                if (this.pathIndex >= this.path.length - 1) {
                    this.reachEnd();
                }
            } else {
                this.x += (dx / dist) * moveStep;
                this.y += (dy / dist) * moveStep;
            }
        }
    }

    draw() {
        ctx.save();
        ctx.translate(this.x + TILE_SIZE/2, this.y + TILE_SIZE/2);
        
        // Glow effect
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 15;
        
        let effectiveColor = this.color;
        if (this.frozenTimer > 0) { effectiveColor = '#aaf'; ctx.shadowColor = '#aaf'; }
        if (this.poisonTimer > 0) { effectiveColor = '#5a5'; ctx.shadowColor = '#5a5'; }
        
        ctx.fillStyle = effectiveColor;

        // Draw Tetromino blocks centered
        const blockSize = 14; // Slightly smaller than grid for style
        const offsetX = -(this.shape[0].length * blockSize) / 2;
        const offsetY = -(this.shape.length * blockSize) / 2;

        // Draw 'Neon' blocks
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;

        for(let r=0; r<this.shape.length; r++) {
            for(let c=0; c<this.shape[r].length; c++) {
                if(this.shape[r][c]) {
                    const bx = offsetX + c*blockSize;
                    const by = offsetY + r*blockSize;
                    
                    // Fill with transparency
                    ctx.globalAlpha = 0.6;
                    ctx.fillStyle = effectiveColor; // Ensure correct color
                    ctx.fillRect(bx, by, blockSize-1, blockSize-1);
                    
                    // Solid Border
                    ctx.globalAlpha = 1.0;
                    ctx.strokeRect(bx, by, blockSize-1, blockSize-1);
                    
                    // Inner highlight
                    ctx.fillStyle = 'rgba(255,255,255,0.3)';
                    ctx.fillRect(bx+2, by+2, 4, 4);
                    ctx.fillStyle = effectiveColor; // Restore effective color
                }
            }
        }
        
        ctx.restore();

        // HP Bar (Modern)
        const hpPct = Math.max(0, this.hp / this.maxHp);
        const barW = 30;
        ctx.fillStyle = '#000';
        ctx.fillRect(this.x - barW/2, this.y - 25, barW, 4);
        ctx.fillStyle = hpPct > 0.5 ? '#0f0' : (hpPct > 0.2 ? '#ff0' : '#f00');
        ctx.fillRect(this.x - barW/2, this.y - 25, barW * hpPct, 4);
    }

    takeDamage(amount, type = 'physical') {
        // Damage Type Resistances (Optional Future Proofing)
        let finalAmount = amount;
        
        // Example: Armored enemies take less physical?
        // if (this.variant === 'tank' && type === 'physical') finalAmount *= 0.8;
        
        this.hp -= finalAmount;
        
        // Floating Text (Simple Console Log for now, or could add visual)
        // console.log(`Hit for ${finalAmount} (${type})`);

        if (this.hp <= 0) {
            state.money += this.isBoss ? 500 : 10;
            state.enemies = state.enemies.filter(e => e !== this);
            sfx.hit(); // Death sound
            updateUI();
        } else {
            if (Math.random() < 0.3) sfx.hit(); // Hit sound occasionally
        }
    }

    reachEnd() {
        state.lives--;
        state.enemies = state.enemies.filter(e => e !== this);
        updateUI();
        if (state.lives <= 0) endGame();
    }
}

// --- Tower Renderers ---
const TOWER_RENDERERS = {
    'basic': (ctx, color, angle) => {
        // Detailed Cannon
        ctx.fillStyle = '#222';
        ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = '#444'; ctx.lineWidth = 2; ctx.stroke();
        
        ctx.fillStyle = color;
        ctx.fillRect(-8, -6, 16, 12); // Body
        ctx.fillStyle = '#111';
        ctx.fillRect(8, -4, 14, 8); // Barrel
        ctx.fillStyle = '#333';
        ctx.fillRect(20, -5, 4, 10); // Muzzle
        
        // Detail lines
        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.beginPath(); ctx.moveTo(-4, -2); ctx.lineTo(4, -2); ctx.stroke();
    },
    'rapid': (ctx, color, angle) => {
        // Dual-mag SMG style
        ctx.fillStyle = '#222';
        ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI*2); ctx.fill();
        
        // Body
        ctx.fillStyle = '#444';
        ctx.fillRect(-8, -6, 16, 12);
        
        // Side Magazines
        ctx.fillStyle = '#111';
        ctx.fillRect(-4, -10, 6, 4);
        ctx.fillRect(-4, 6, 6, 4);
        
        // Barrel with cooling fins
        ctx.fillStyle = color;
        ctx.fillRect(8, -3, 18, 6);
        ctx.fillStyle = '#000';
        ctx.fillRect(12, -3, 2, 6);
        ctx.fillRect(18, -3, 2, 6);
        
        // Flash hider
        ctx.fillStyle = '#222';
        ctx.beginPath();
        ctx.moveTo(26, -4); ctx.lineTo(30, 0); ctx.lineTo(26, 4);
        ctx.fill();
    },
    'sniper': (ctx, color, angle) => {
        // Long Range Rifle
        // Body (Contrast with base)
        ctx.fillStyle = color; // Use tower color for visibility
        ctx.beginPath(); ctx.moveTo(-12, -8); ctx.lineTo(10, -4); ctx.lineTo(10, 4); ctx.lineTo(-12, 8); ctx.fill();
        
        // Detail
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(-5, -2, 10, 4);

        ctx.fillStyle = '#111';
        ctx.fillRect(10, -3, 35, 6); // Barrel (Thicker)
        
        ctx.fillStyle = '#333';
        ctx.fillRect(40, -5, 8, 10); // Muzzle Brake
        
        // Scope
        ctx.fillStyle = '#222';
        ctx.fillRect(-5, -12, 12, 6);
        ctx.fillStyle = '#0ff'; // Lens
        ctx.shadowColor = '#0ff'; ctx.shadowBlur = 5;
        ctx.fillRect(5, -12, 2, 6);
        ctx.shadowBlur = 0;
        
        // Bipod
        ctx.strokeStyle = '#444'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(35, 8); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(35, -8); ctx.stroke();
    },
    'ice': (ctx, color, angle, tower) => {
        // Turbine visual
        const spin = (tower ? tower.rotationOffset : 0);
        
        ctx.save();
        ctx.rotate(spin); // Spin on top of base rotation
        
        // Draw Turbine Blades
        ctx.fillStyle = color;
        for(let i=0; i<3; i++) {
            ctx.save();
            ctx.rotate(i * (Math.PI * 2 / 3));
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(8, -4);
            ctx.lineTo(16, 0); // Blade tip
            ctx.lineTo(8, 4);
            ctx.fill();
            
            // Blade detail
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.restore();
        }
        
        // Center Core
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI*2);
        ctx.fill();
        
        // Glow based on spinup
        if (tower) {
            ctx.shadowColor = color;
            ctx.shadowBlur = 5 + tower.spinup * 15;
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
            ctx.lineWidth = 1 + tower.spinup * 2;
            ctx.beginPath();
            ctx.arc(0, 0, 18, 0, Math.PI*2); // Ring
            ctx.stroke();
            ctx.shadowBlur = 0;
        }
        
        ctx.restore();
    },
    'poison': (ctx, color, angle) => {
        // Bio-Hazard Canister
        ctx.fillStyle = '#222';
        ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI*2); ctx.fill();
        
        // Tank body
        ctx.fillStyle = '#2e7d32'; // Dark green
        ctx.fillRect(-10, -8, 20, 16);
        
        // Liquid window
        ctx.fillStyle = '#69f0ae'; // Bright green liquid
        ctx.fillRect(-6, -4, 12, 8);
        
        // Hazard stripes
        ctx.fillStyle = '#111';
        ctx.beginPath();
        ctx.moveTo(-8, -8); ctx.lineTo(-4, -8); ctx.lineTo(-10, -2); ctx.lineTo(-10, -6); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(4, -8); ctx.lineTo(8, -8); ctx.lineTo(2, -2); ctx.lineTo(-2, -2); ctx.fill();
        
        // Pipe/Nozzle
        ctx.fillStyle = '#444';
        ctx.fillRect(10, -3, 6, 6);
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(16, 0, 4, 0, Math.PI*2); ctx.fill();
    },
    'double': (ctx, color, angle) => {
        // Twin Cannons
        ctx.fillStyle = '#222';
        ctx.fillRect(-12, -12, 24, 24);
        
        ctx.fillStyle = color;
        ctx.fillRect(0, -10, 22, 8); // Left
        ctx.fillRect(0, 2, 22, 8);   // Right
        
        ctx.fillStyle = '#000';
        ctx.fillRect(22, -8, 4, 4);
        ctx.fillRect(22, 4, 4, 4);
        
        // Armor plate
        ctx.fillStyle = '#444';
        ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(10, 0); ctx.lineTo(0, 12); ctx.fill();
    },
    'minigun': (ctx, color, angle, tower) => {
        // Minigun with pseudo-3D rotation
        const rot = tower ? (tower.rotationOffset || 0) : 0;
        
        // Overheat Shake
        if (tower && tower.overheated) {
            const shake = (Math.random() - 0.5) * 3; // Increased shake
            ctx.translate(shake, shake);
        }

        // Base/Housing
        ctx.fillStyle = '#222';
        ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI*2); ctx.fill();

        // Barrel Group
        const barrelCount = 6;
        const radius = 8;
        const barrelLen = 32;
        
        // Sort barrels by Z-depth for correct layering
        const barrels = [];
        for(let i=0; i<barrelCount; i++) {
            const theta = rot + (i * Math.PI * 2 / barrelCount);
            const yOff = Math.sin(theta) * radius;
            const zDepth = Math.cos(theta);
            barrels.push({yOff, zDepth});
        }
        barrels.sort((a, b) => a.zDepth - b.zDepth);
        
        // Draw Barrels (Before body so they are covered)
        barrels.forEach(b => {
            const width = 5; 
            const shade = Math.floor(100 + b.zDepth * 40);
            
            // Barrel Tube
            // Centered vertically (no offset)
            const visualY = b.yOff;

            ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
            ctx.fillRect(6, visualY - width/2, barrelLen, width);
            
            // Separator Ring Segment
            ctx.fillStyle = '#555';
            ctx.fillRect(20, visualY - width/2 - 1, 3, width + 2);

            // Heat Glow (Individual)
            if (tower && tower.heat > 0) {
                 ctx.fillStyle = `rgba(255, 50, 0, ${tower.heat})`;
                 ctx.fillRect(6, visualY - width/2, barrelLen, width);
            }
        });
        
        // Main Body Block
        ctx.fillStyle = '#333';
        ctx.fillRect(-10, -12, 20, 24); // Centered at 0,0

        // Turret Mount (Elevation)
        ctx.fillStyle = '#111';
        ctx.fillRect(-8, -14, 10, 6);

        // Ammo Belt Feed (Significantly larger)
        ctx.fillStyle = '#111';
        ctx.fillRect(-12, -26, 18, 14); // Big ammo box
        ctx.fillStyle = '#222'; // Detail
        ctx.fillRect(-10, -24, 14, 10);
        // Belt strip
        ctx.fillStyle = '#444';
        for(let k=0; k<4; k++) {
             ctx.fillRect(-8 + k*4, -22, 2, 8);
        }
    },
    'railgun': (ctx, color, angle) => {
        // Electromagnetic Rails
        ctx.fillStyle = '#111';
        ctx.fillRect(-10, -10, 20, 20);
        
        ctx.fillStyle = color;
        ctx.fillRect(0, -12, 35, 6); // Top Rail
        ctx.fillRect(0, 6, 35, 6);   // Bottom Rail
        
        // Coils
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        for(let x=5; x<30; x+=8) {
             ctx.fillRect(x, -12, 2, 6);
             ctx.fillRect(x, 6, 2, 6);
        }
        
        // Core Glow
        ctx.shadowColor = color; ctx.shadowBlur = 10;
        ctx.fillStyle = '#fff'; ctx.fillRect(10, -2, 20, 4);
        ctx.shadowBlur = 0;
    },
    'blizzard': (ctx, color, angle) => {
        // Cryo Projector
        ctx.fillStyle = '#222';
        ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI*2); ctx.fill();
        
        ctx.strokeStyle = color; ctx.lineWidth = 2;
        // Hexagonal Emitter
        ctx.beginPath();
        for(let i=0; i<6; i++) {
            ctx.lineTo(15*Math.cos(i*Math.PI/3), 15*Math.sin(i*Math.PI/3));
        }
        ctx.closePath();
        ctx.stroke();
        
        // Inner Crystal
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.moveTo(0, -8); ctx.lineTo(6, 0); ctx.lineTo(0, 8); ctx.lineTo(-6, 0);
        ctx.fill();
    },
    'laser': (ctx, color, angle) => {
        // Laser Focus
        ctx.fillStyle = '#111';
        ctx.fillRect(-12, -12, 24, 24);
        
        // Lens Housing
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(25, 0); ctx.lineTo(0, 10); ctx.fill();
        
        // Lens
        ctx.fillStyle = '#fff';
        ctx.shadowColor = color; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI*2); ctx.fill();
        ctx.shadowBlur = 0;
    },
    'missile': (ctx, color, angle, tower) => {
        // Missile Rack
        ctx.fillStyle = '#222';
        ctx.fillRect(-14, -14, 28, 28);
        
        // 4 Missiles
        const pos = [[-6,-6], [6,-6], [-6,6], [6,6]];
        
        // Reload animation logic
        const cd = tower ? tower.cooldownTimer : 0;
        const maxCd = tower ? tower.maxCooldown : 90;
        const progress = 1 - (cd / maxCd); // 0 (just fired) to 1 (ready)
        
        pos.forEach((p, idx) => {
            // Hole
            ctx.fillStyle = '#111';
            ctx.fillRect(p[0]-3, p[1]-3, 6, 6);
            
            // Missile visibility based on reload
            // 4 missiles. Each takes 0.25 of progress.
            const threshold = idx * 0.25;
            if (progress > threshold) {
                let scale = (progress - threshold) / 0.25;
                if (scale > 1) scale = 1;
                
                ctx.save();
                ctx.translate(p[0], p[1]);
                ctx.scale(scale, scale);
                
                ctx.fillStyle = color;
                ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, Math.PI*2); ctx.fill();
                
                ctx.restore();
            }
        });
    }
};

class Tower {
    constructor(type, x, y) {
        this.typeId = type;
        this.x = x; // Grid coords
        this.y = y;
        this.cooldownTimer = 0;
        this.angle = 0;
        
        // Load stats
        const data = TOWER_TYPES[type];
        this.range = data.range;
        this.damage = data.damage;
        this.maxCooldown = data.cooldown;
        this.color = data.color;

        // Special props
        this.spinup = 0;
        this.rotationOffset = 0;
        this.heat = 0;
        this.overheated = false;
    }

    update(dt = 1) {
        // Cooldown Decay
        let decay = dt;
        if (this.typeId === 'ice') {
             decay = 0; // Ice tower mechanics are rotation-based
        }
        if (this.cooldownTimer > 0) this.cooldownTimer -= decay;

        // Minigun Heat Decay
        if (this.typeId === 'minigun') {
            if (this.overheated) {
                this.heat = Math.max(this.heat - 0.005 * dt, 0);
                if (this.heat === 0) this.overheated = false;
            } else {
                this.heat = Math.max((this.heat || 0) - 0.005 * dt, 0);
            }

            // Smoke Effect (Visual only, frame independent)
            if (this.heat > 0.3 || this.overheated) {
                // Probability scaled by dt to be frame-rate independent
                // Higher heat = more smoke. Overheat = lots of smoke.
                const chance = (this.overheated ? 0.3 : 0.05 * this.heat) * dt;
                
                if (Math.random() < chance) {
                    const offset = 25; // Barrel end
                    const mx = (this.x * TILE_SIZE + TILE_SIZE/2) + Math.cos(this.angle) * offset;
                    const my = (this.y * TILE_SIZE + TILE_SIZE/2) + Math.sin(this.angle) * offset;
                    
                    // Random velocity away from barrel
                    const driftAngle = this.angle + (Math.random() - 0.5); 
                    const speed = 0.5 + Math.random();
                    const vx = Math.cos(driftAngle) * speed;
                    const vy = Math.sin(driftAngle) * speed;
                    
                    state.particles.push(new Particle(mx, my, `rgba(220, 220, 220, ${0.4 + Math.random()*0.4})`, 40 + Math.random()*20, vx, vy));
                }
            }
        }

        // Find Target
        let target = null;
        let minDist = Infinity;
        
        // Load additional stats
        const data = TOWER_TYPES[this.typeId];
        this.minRange = data.minRange || 0;
        const rotSpeed = (data.rotationSpeed || 0.1) * dt;

        // Simple targeting: Closest
        const cx = this.x * TILE_SIZE + TILE_SIZE/2;
        const cy = this.y * TILE_SIZE + TILE_SIZE/2;

        for (const enemy of state.enemies) {
            // Use enemy center (approximate with TILE_SIZE/2 offset)
            const ex = enemy.x + TILE_SIZE/2;
            const ey = enemy.y + TILE_SIZE/2;
            const dist = Math.hypot(ex - cx, ey - cy);

            // Check range AND minRange
            if (dist <= this.range && dist >= this.minRange && dist < minDist) {
                minDist = dist;
                target = enemy;
            }
        }
        
        // Ice Spinup Logic
        if (this.typeId === 'ice') {
            if (target) {
                this.spinup = Math.min(this.spinup + 0.00333 * dt, 1); // 5 seconds to full speed (1/300)
            } else {
                this.spinup = Math.max(this.spinup - 0.00333 * dt, 0); // 5 seconds to stop
            }
            
            const prevRotation = this.rotationOffset || 0;
            // Only rotate if spinning up. Max speed 0.3 rad/frame
            this.rotationOffset = prevRotation + this.spinup * 0.3 * dt;
            
            // Check for full rotation (360 degrees)
            const fullRotationsPrev = Math.floor(prevRotation / (Math.PI * 2));
            const fullRotationsCurr = Math.floor(this.rotationOffset / (Math.PI * 2));
            
            // Attack every 2 full rotations (on even numbers)
            if (fullRotationsCurr > fullRotationsPrev && fullRotationsCurr % 2 === 0 && target) {
                 this.shoot(target);
            }
        }

        // Minigun Spinup Logic
        if (this.typeId === 'minigun') {
             if (target && !this.overheated) {
                 this.spinup = Math.min((this.spinup || 0) + 0.005 * dt, 1); // Slower spinup (heavy feel)
             } else {
                 this.spinup = Math.max((this.spinup || 0) - 0.005 * dt, 0);
             }
             
             // Rotate based on spinup speed
             this.rotationOffset = (this.rotationOffset || 0) + (this.spinup * 0.5 * dt);
        }

        // Reset laser target if not shooting
        if (this.typeId === 'laser') {
            this.laserTarget = null;
        }

        if (target) {
            // Rotate towards target (except Ice tower which spins independently)
            if (this.typeId !== 'ice') {
                const cx = this.x * TILE_SIZE + TILE_SIZE/2;
                const cy = this.y * TILE_SIZE + TILE_SIZE/2;
                const targetAngle = Math.atan2(target.y - cy, target.x - cx);
                
                // Smooth rotation
                let diff = targetAngle - this.angle;
                // Normalize angle difference to [-PI, PI]
                while (diff < -Math.PI) diff += Math.PI * 2;
                while (diff > Math.PI) diff -= Math.PI * 2;
                
                if (Math.abs(diff) < rotSpeed) {
                    this.angle = targetAngle;
                } else {
                    this.angle += Math.sign(diff) * rotSpeed;
                }
            }

            // Shoot if cooldown ready
            if (this.typeId !== 'ice' && this.cooldownTimer <= 0) {
                // Angle check for realism
                let angleDiff = Math.abs(this.angle - Math.atan2(target.y - (this.y * TILE_SIZE + TILE_SIZE/2), target.x - (this.x * TILE_SIZE + TILE_SIZE/2)));
                while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
                angleDiff = Math.abs(angleDiff);

                let canShoot = true;
                
                // Minigun checks
                if (this.typeId === 'minigun') {
                    if (this.spinup < 0.8 || this.overheated) canShoot = false;
                }

                // Generic angle check (loose)
                const isAligned = angleDiff < 0.5;

                if (canShoot && (this.typeId === 'ice' || isAligned || this.typeId === 'laser' || data.type === 'aoe' || data.type === 'pulse')) {
                    this.shoot(target);
                    this.cooldownTimer = this.maxCooldown;
                }
            }
        }
    }

    shoot(target) {
        const cx = this.x * TILE_SIZE + TILE_SIZE/2;
        const cy = this.y * TILE_SIZE + TILE_SIZE/2;
        const typeData = TOWER_TYPES[this.typeId];
        
        // Minigun Heat
        if (this.typeId === 'minigun') {
            this.heat = Math.min((this.heat || 0) + 0.04, 1.2);
            if (this.heat >= 1) {
                this.overheated = true;
                // Maybe play fizzle sound?
            }
        }
        
        // Muzzle offset calculation
        const offset = typeData.barrelLength || 0;
        const muzzleX = cx + Math.cos(this.angle) * offset;
        const muzzleY = cy + Math.sin(this.angle) * offset;
        
        // Critical Hit Calculation
        let isCrit = false;
        let finalDamage = this.damage;
        if (state.critChance > 0 && Math.random() < state.critChance) {
            isCrit = true;
            finalDamage *= 2;
        }

        // Sound
        // Throttle sound based on real time to avoid "machine gun" audio artifacts
        const now = performance.now();
        if (!sfx.lastShootTimes) sfx.lastShootTimes = {}; // Init container if missing
        
        const last = sfx.lastShootTimes[this.typeId] || 0;
        const throttle = typeData.type === 'laser' ? 80 : 50; 
        
        if (now - last > throttle) { 
             sfx.shoot(this.typeId);
             sfx.lastShootTimes[this.typeId] = now;
        }

        if (typeData.type === 'laser') {
            // Instant damage + Visual beam
            target.takeDamage(finalDamage, typeData.damageType);
            if (isCrit) state.particles.push(new Particle(target.x, target.y, '#ff0', 10)); // Crit spark
            this.laserTarget = target;
        } else if (typeData.type === 'aoe' || typeData.type === 'pulse') {
            // Damage all in range around tower
            state.enemies.forEach(e => {
                if (Math.hypot(e.x - cx, e.y - cy) <= this.range) {
                    this.applyEffect(e, typeData, isCrit);
                }
            });
            // Particle nova
            if (typeData.type === 'pulse') {
                state.particles.push(new PulseEffect(cx, cy, this.range, this.color));
            } else {
                // Blizzard effect
                if (this.typeId === 'blizzard') {
                     state.particles.push(new BlizzardEffect(cx, cy, this.range));
                }
                state.particles.push(new Particle(cx, cy, this.color, 20));
            }
        } else {
            // Projectile
            // Use muzzle position
            const p = new Projectile(muzzleX, muzzleY, target, this.typeId);
            p.damage = finalDamage; // Override base damage with crit
            p.damageType = typeData.damageType; // Pass damage type
            if (isCrit) {
                p.isCrit = true;
                p.color = '#fff'; // White hot projectile
            }
            state.projectiles.push(p);
        }
    }

    applyEffect(enemy, data, isCrit) {
        let dmg = data.damage;
        if (isCrit) dmg *= 2;
        enemy.takeDamage(dmg, data.damageType);
        if (data.effect === 'slow') enemy.slowTimer = 60;
        if (data.effect === 'freeze') enemy.frozenTimer = 30;
        if (data.effect === 'poison') enemy.poisonTimer = 180;
    }

    draw() {
        const cx = this.x * TILE_SIZE + TILE_SIZE/2;
        const cy = this.y * TILE_SIZE + TILE_SIZE/2;

        // Draw Base
        ctx.save();
        ctx.translate(cx, cy);
        
        // Base plate
        ctx.fillStyle = '#1a1a1a';
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.rect(-TILE_SIZE/2 + 4, -TILE_SIZE/2 + 4, TILE_SIZE - 8, TILE_SIZE - 8);
        ctx.fill();
        ctx.stroke();

        // Selection Ring
        if (state.selection === this) {
            ctx.strokeStyle = '#00f2fe';
            ctx.lineWidth = 2;
            ctx.shadowColor = '#00f2fe';
            ctx.shadowBlur = 15;
            ctx.beginPath();
            ctx.arc(0, 0, this.range, 0, Math.PI * 2);
            ctx.stroke();
            
            // Draw Dead Zone (Min Range)
            if (this.minRange > 0) {
                ctx.strokeStyle = '#ff3d00';
                ctx.setLineDash([5, 5]);
                ctx.beginPath();
                ctx.arc(0, 0, this.minRange, 0, Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]); // Reset
            }

            ctx.beginPath();
            ctx.arc(0, 0, TILE_SIZE/2 + 2, 0, Math.PI * 2);
            ctx.stroke();
            ctx.shadowBlur = 0;
        }

        // Rotate for turret
        ctx.save();
        ctx.rotate(this.angle);

        // Custom Renderer
        const renderer = TOWER_RENDERERS[this.typeId];
        if (renderer) {
            renderer(ctx, this.color, this.angle, this); // Pass 'this' as 4th arg
        } else {
            // Fallback
            ctx.fillStyle = this.color;
            ctx.fillRect(-10, -10, 20, 20);
        }

        ctx.restore(); // End rotation
        ctx.restore(); // End translation

        // Laser visual
        if (this.laserTarget && this.cooldownTimer > this.maxCooldown - 5) {
            ctx.save();
            ctx.globalCompositeOperation = 'screen';
            
            const tx = this.laserTarget.x + TILE_SIZE/2;
            const ty = this.laserTarget.y + TILE_SIZE/2;

            // Outer Glow
            ctx.strokeStyle = this.color;
            ctx.lineWidth = 6;
            ctx.shadowColor = this.color;
            ctx.shadowBlur = 15;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(tx, ty);
            ctx.stroke();
            
            // Inner Core (White Hot)
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.shadowBlur = 5;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(tx, ty);
            ctx.stroke();
            
            // Source Flash
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(cx, cy, 6, 0, Math.PI*2);
            ctx.fill();

            // Impact Flare
            ctx.fillStyle = this.color;
            ctx.shadowBlur = 20;
            ctx.beginPath();
            ctx.arc(tx, ty, 8 + Math.random()*4, 0, Math.PI*2);
            ctx.fill();
            
            ctx.fillStyle = '#fff';
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(tx, ty, 4, 0, Math.PI*2);
            ctx.fill();

            ctx.restore();
        }
    }
}

class Projectile {
    constructor(x, y, target, sourceTypeId) {
        this.x = x;
        this.y = y;
        this.startX = x;
        this.startY = y;
        this.target = target; // Target enemy object
        this.targetX = target.x + TILE_SIZE/2; // Last known pos (center)
        this.targetY = target.y + TILE_SIZE/2;
        this.speed = 8;
        this.active = true;
        this.typeId = sourceTypeId;
        
        const data = TOWER_TYPES[sourceTypeId];
        this.damage = data.damage;
        this.damageType = data.damageType || 'physical';
        this.color = data.color;
        this.effect = data.effect;
        this.isSplash = data.type === 'missile' || (data.splash && data.splash > 0);
        this.splashRadius = data.splash || 0;
        
        // Missile specific
        if (this.typeId === 'missile') {
            this.speed = 2; // Start slow
            this.maxSpeed = 12;
            this.acceleration = 0.5;
        }
        
        // Orientation
        this.angle = 0;
        this.height = 0; // For arcing
    }

    update(dt = 1) {
        // Homing if target alive, else last pos
        let tx = this.targetX;
        let ty = this.targetY;
        if (state.enemies.includes(this.target)) {
            tx = this.target.x + TILE_SIZE/2;
            ty = this.target.y + TILE_SIZE/2;
            this.targetX = tx;
            this.targetY = ty;
        }

        const dx = tx - this.x;
        const dy = ty - this.y;
        const dist = Math.hypot(dx, dy);
        
        this.angle = Math.atan2(dy, dx);

        // Missile Acceleration
        if (this.typeId === 'missile') {
            if (this.speed < this.maxSpeed) this.speed += this.acceleration * dt;
            // Add smoke trail
            // Check if we crossed a 3-tick threshold
            if (Math.floor(state.tick / 3) > Math.floor((state.tick - dt) / 3)) {
                 state.particles.push(new Particle(this.x, this.y, '#555', 20));
            }
        }
        
        // Poison Arcing
        if (this.typeId === 'poison') {
            const totalDist = Math.hypot(this.targetX - this.startX, this.targetY - this.startY);
            // Avoid division by zero
            if (totalDist > 0) {
                const currentDistFromStart = Math.hypot(this.x - this.startX, this.y - this.startY);
                // Parabolic arc
                const p = 1 - (dist / totalDist); 
                this.height = Math.sin(p * Math.PI) * 40;
            }
        }

        const moveStep = this.speed * dt;
        if (dist < moveStep) {
            this.hit();
        } else {
            this.x += (dx/dist) * moveStep;
            this.y += (dy/dist) * moveStep;
        }
    }

    hit() {
        this.active = false;
        
        if (this.typeId === 'poison') {
             // Poison Cloud Spawn
             state.particles.push(new PoisonCloudEffect(this.x, this.y, this.splashRadius));
             // Visual Splash
             state.particles.push(new Particle(this.x, this.y, '#4caf50', 20));
        }
        else if (this.isSplash) {
            state.particles.push(new Particle(this.x, this.y, 'orange', 15));
            // Boom effect
            state.particles.push(new PulseEffect(this.x, this.y, this.splashRadius, 'orange'));
            
            state.enemies.forEach(e => {
                if (Math.hypot(e.x - this.x, e.y - this.y) <= this.splashRadius) {
                    e.takeDamage(this.damage, this.damageType);
                }
            });
        } else {
            if (state.enemies.includes(this.target)) {
                this.target.takeDamage(this.damage, this.damageType);
                if (this.effect === 'slow') this.target.slowTimer = 60;
                if (this.effect === 'freeze') this.target.frozenTimer = 30;
                if (this.effect === 'poison') this.target.poisonTimer = 180;
            }
        }
    }

    draw() {
        ctx.save();
        ctx.translate(this.x, this.y - this.height);
        ctx.rotate(this.angle);
        
        if (this.typeId === 'missile') {
            // Draw Rocket
            ctx.fillStyle = '#eee';
            ctx.beginPath();
            ctx.moveTo(6, 0);
            ctx.lineTo(-4, -3);
            ctx.lineTo(-4, 3);
            ctx.fill();
            
            // Fins
            ctx.fillStyle = '#d32f2f';
            ctx.fillRect(-6, -4, 4, 8);
            
            // Exhaust
            if (Math.random() > 0.5) {
                ctx.fillStyle = 'orange';
                ctx.beginPath();
                ctx.arc(-8, 0, 2 + Math.random()*2, 0, Math.PI*2);
                ctx.fill();
            }
        } else if (this.typeId === 'poison') {
            // Acid Bomb
            ctx.rotate(-this.angle); // Cancel rotation for the bomb itself if we want it to tumble or stay upright? 
            // Actually let's make it tumble
            ctx.rotate(state.tick * 0.2);
            
            ctx.fillStyle = '#4caf50';
            ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI*2); ctx.fill();
            ctx.fillStyle = '#81c784';
            ctx.beginPath(); ctx.arc(-2, -2, 2, 0, Math.PI*2); ctx.fill();
        } else {
            // Standard Projectile
            ctx.shadowColor = this.color;
            ctx.shadowBlur = 10;
            ctx.fillStyle = this.isCrit ? '#fff' : this.color;
            ctx.beginPath();
            ctx.arc(0, 0, 3, 0, Math.PI * 2);
            ctx.fill();
            
            // Trail
            if (!this.isCrit) {
                ctx.globalAlpha = 0.5;
                ctx.fillStyle = this.color;
                ctx.fillRect(-10, -1, 10, 2);
            }
        }
        
        ctx.restore();
    }
}

class PoisonCloudEffect {
    constructor(x, y, radius) {
        this.x = x;
        this.y = y;
        this.maxRadius = radius;
        this.currentRadius = 0;
        this.life = 120; // 2 seconds (cloud duration)
        this.maxLife = 120;
    }
    update(dt = 1) {
        this.life -= dt;
        // Expand
        this.currentRadius = Math.min(this.currentRadius + (this.maxRadius / 20) * dt, this.maxRadius);
        
        // Apply poison effect to enemies in range
        state.enemies.forEach(e => {
            if (Math.hypot(e.x - this.x, e.y - this.y) <= this.currentRadius) {
                 // Refresh poison timer to 2 seconds (120 frames)
                 // This ensures it lasts 2s AFTER leaving the cloud
                 e.poisonTimer = 120; 
            }
        });
    }
    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        
        // Fade out in last 30 frames
        const alpha = Math.min(1, this.life / 30) * 0.6;
        ctx.globalAlpha = alpha;
        
        // Cloud puffs
        ctx.fillStyle = '#4caf50';
        for(let i=0; i<5; i++) {
             const angle = (state.tick * 0.05) + (i * Math.PI * 2 / 5);
             const r = this.currentRadius * 0.6;
             ctx.beginPath();
             ctx.arc(Math.cos(angle)*r, Math.sin(angle)*r, this.currentRadius * 0.4, 0, Math.PI*2);
             ctx.fill();
        }
        
        ctx.globalAlpha = alpha * 0.4;
        ctx.beginPath();
        ctx.arc(0, 0, this.currentRadius, 0, Math.PI*2);
        ctx.fill();

        ctx.restore();
    }
}

class Particle {
    constructor(x, y, color, life, vx = 0, vy = 0) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.life = life;
        this.maxLife = life;
        this.vx = vx;
        this.vy = vy;
    }
    update(dt = 1) { 
        this.life -= dt;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
    }
    draw() {
        ctx.globalAlpha = Math.max(0, this.life / this.maxLife);
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, (1 - this.life/this.maxLife) * 20, 0, Math.PI*2);
        ctx.fill();
        ctx.globalAlpha = 1.0;
    }
}

class PulseEffect {
    constructor(x, y, maxRadius, color) {
        this.x = x;
        this.y = y;
        this.maxRadius = maxRadius;
        this.color = color;
        this.maxLife = 30; // Animation duration
        this.life = 30;
    }
    update(dt = 1) {
        this.life -= dt;
    }
    draw() {
        const progress = 1 - (this.life / this.maxLife);
        const currentRadius = progress * this.maxRadius;
        const alpha = Math.max(0, this.life / this.maxLife); // Fade out based on life
        
        ctx.save();
        ctx.beginPath();
        ctx.arc(this.x, this.y, currentRadius, 0, Math.PI * 2);
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 5 * alpha;
        ctx.globalAlpha = alpha;
        ctx.stroke();
        
        // Inner fill
        ctx.fillStyle = this.color;
        ctx.globalAlpha = alpha * 0.2;
        ctx.fill();
        
        ctx.restore();
    }
}

class BlizzardEffect {
    constructor(x, y, radius) {
        this.x = x;
        this.y = y;
        this.radius = radius;
        this.life = 45; 
        this.maxLife = 45;
        this.particles = [];
        for(let i=0; i<30; i++) {
            this.particles.push({
                r: Math.random() * radius,
                theta: Math.random() * Math.PI * 2,
                speed: 0.05 + Math.random() * 0.05,
                size: 2 + Math.random() * 2
            });
        }
    }
    update(dt = 1) {
        this.life -= dt;
        this.particles.forEach(p => {
            p.theta += p.speed * dt;
            p.r = Math.max(0, p.r - 0.5 * dt); // Spiral in slightly
        });
    }
    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.fillStyle = '#fff';
        ctx.shadowColor = '#00bcd4';
        ctx.shadowBlur = 5;
        
        const alpha = Math.min(1, this.life / 15);
        ctx.globalAlpha = alpha;

        this.particles.forEach(p => {
            const px = Math.cos(p.theta) * p.r;
            const py = Math.sin(p.theta) * p.r;
            ctx.beginPath();
            ctx.arc(px, py, p.size, 0, Math.PI*2);
            ctx.fill();
        });
        
        // Cold cloud
        ctx.globalAlpha = alpha * 0.2;
        ctx.fillStyle = '#00bcd4';
        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, Math.PI*2);
        ctx.fill();
        
        ctx.restore();
    }
}

// --- Systems ---

function initGame() {
    // Show Setup Modal
    // The game loop will start after "Create World"
    initShop();
    initEncyclopedia();
    
    // Resize canvas to fit window initially
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    
    // Camera Controls
    canvas.addEventListener('mousedown', (e) => {
        state.isMouseDown = true;
        if (e.button === 2 || (e.shiftKey && !shopSelection)) { // Right click or Shift+Click to pan (unless placing tower)
            camera.dragging = true;
            camera.lastMouseX = e.clientX;
            camera.lastMouseY = e.clientY;
            e.preventDefault();
        } else {
            onCanvasClick(e);
        }
    });
    
    window.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        // Update Hover Grid
        const worldX = (mouseX - camera.x) / camera.zoom;
        const worldY = (mouseY - camera.y) / camera.zoom;
        state.hoverGridX = Math.floor(worldX / TILE_SIZE);
        state.hoverGridY = Math.floor(worldY / TILE_SIZE);

        // Drag Placement
        if (state.isMouseDown && e.shiftKey && shopSelection) {
            handleTowerPlacement(state.hoverGridX, state.hoverGridY, true);
        }

        if (camera.dragging) {
            const dx = e.clientX - camera.lastMouseX;
            const dy = e.clientY - camera.lastMouseY;
            camera.x += dx;
            camera.y += dy;
            camera.lastMouseX = e.clientX;
            camera.lastMouseY = e.clientY;
            
            // Sync zoom focus to new position so smooth zoom doesn't revert panning
            camera.zoomFocusWorldX = (camera.zoomFocusX - camera.x) / camera.zoom;
            camera.zoomFocusWorldY = (camera.zoomFocusY - camera.y) / camera.zoom;
        }
    });

    window.addEventListener('mouseup', () => {
        camera.dragging = false;
        state.isMouseDown = false;
    });
    
    canvas.addEventListener('contextmenu', e => e.preventDefault());

    // Zoom
    canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        
        const rect = canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        
        // Calculate world pos under mouse (for zooming towards mouse)
        // We want this world pos to remain under mouse after zoom
        const worldX = (mouseX - camera.x) / camera.zoom;
        const worldY = (mouseY - camera.y) / camera.zoom;

        const zoomFactor = 0.1;
        const target = camera.targetZoom - Math.sign(e.deltaY) * zoomFactor;
        
        // Dynamic Min Zoom based on map fitting
        const minZoomW = canvas.width / (GRID_W * TILE_SIZE);
        const minZoomH = canvas.height / (GRID_H * TILE_SIZE);
        const minZoom = Math.min(minZoomW, minZoomH) * 0.8; // Allow seeing edges

        camera.targetZoom = Math.max(minZoom, Math.min(target, 5));
        
        // We can't perfectly zoom to mouse with lerp in event handler easily
        // So we update the "focus point" for the camera update loop
        camera.zoomFocusX = mouseX;
        camera.zoomFocusY = mouseY;
        camera.zoomFocusWorldX = worldX;
        camera.zoomFocusWorldY = worldY;

    }, { passive: false });
    
    document.getElementById('zoom-in').onclick = () => {
        camera.targetZoom = Math.min(camera.targetZoom + 0.2, 5);
        // Center zoom
        camera.zoomFocusX = canvas.width / 2;
        camera.zoomFocusY = canvas.height / 2;
        camera.zoomFocusWorldX = (camera.zoomFocusX - camera.x) / camera.zoom;
        camera.zoomFocusWorldY = (camera.zoomFocusY - camera.y) / camera.zoom;
    };
    document.getElementById('zoom-out').onclick = () => {
         const minZoomW = canvas.width / (GRID_W * TILE_SIZE);
         const minZoomH = canvas.height / (GRID_H * TILE_SIZE);
         const minZoom = Math.min(minZoomW, minZoomH) * 0.8;
         camera.targetZoom = Math.max(camera.targetZoom - 0.2, minZoom);
         camera.zoomFocusX = canvas.width / 2;
         camera.zoomFocusY = canvas.height / 2;
         camera.zoomFocusWorldX = (camera.zoomFocusX - camera.x) / camera.zoom;
         camera.zoomFocusWorldY = (camera.zoomFocusY - camera.y) / camera.zoom;
    };
    
    document.getElementById('start-wave-btn').addEventListener('click', startNextWave);
    document.getElementById('sell-btn').addEventListener('click', sellSelected);
    document.getElementById('start-game-btn').addEventListener('click', startGame);
    document.getElementById('menu-start-btn').addEventListener('click', () => {
        document.getElementById('main-menu').classList.add('hidden');
        document.getElementById('setup-screen').classList.remove('hidden');
        document.getElementById('game-ui').classList.add('hidden');
        
        // Ensure seed is visible immediately
        const seedInput = document.getElementById('map-seed');
        if (!seedInput.value) {
            seedInput.value = Math.floor(Math.random() * 1000000);
        }
        regeneratePreview();
    });
    
    // Meta Menu Buttons
    document.getElementById('menu-upgrades-btn').addEventListener('click', () => {
        document.getElementById('main-menu').classList.add('hidden');
        document.getElementById('upgrades-screen').classList.remove('hidden');
        updateMetaUI();
    });
    
    document.getElementById('back-to-menu-btn').addEventListener('click', () => {
        document.getElementById('upgrades-screen').classList.add('hidden');
        document.getElementById('main-menu').classList.remove('hidden');
    });

    document.getElementById('btn-buy-damage').onclick = () => buyUpgrade('damage');
    document.getElementById('btn-buy-economy').onclick = () => buyUpgrade('economy');
    document.getElementById('btn-buy-health').onclick = () => buyUpgrade('health');
    document.getElementById('btn-buy-rate').onclick = () => buyUpgrade('rate');
    document.getElementById('btn-buy-range').onclick = () => buyUpgrade('range');
    document.getElementById('btn-buy-crit').onclick = () => buyUpgrade('crit');

    // ESC Menu & Alt Key
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Tab' || e.key === 'Alt') {
            e.preventDefault();
        }
        if (e.code === 'Space') {
            e.preventDefault();
            cycleSpeed();
        }
        if (e.key === 'Escape') togglePause();
        if (e.key === 'Alt') state.isAltPressed = true;
    });

    window.addEventListener('keyup', (e) => {
        if (e.key === 'Alt') state.isAltPressed = false;
    });

    document.getElementById('esc-resume-btn').onclick = togglePause;
    document.getElementById('esc-menu-btn').onclick = () => {
        togglePause(); // Unpause
        state.gameOver = true; // Stop loop
        document.getElementById('esc-menu').classList.add('hidden');
        document.getElementById('game-ui').classList.add('hidden');
        document.getElementById('setup-screen').classList.add('hidden');
        document.getElementById('main-menu').classList.remove('hidden');
        // Clean up?
        state.enemies = [];
        state.towers = [];
        state.projectiles = [];
    };

    // Setup Map Preview Listeners
    const previewInputs = ['map-w', 'map-h', 'map-seed', 'map-crossing'];
    previewInputs.forEach(id => {
        const el = document.getElementById(id);
        if(el) {
            el.addEventListener('change', regeneratePreview);
            el.addEventListener('input', (e) => {
                // Update label values
                if (id === 'map-w') document.getElementById('w-val').textContent = e.target.value;
                if (id === 'map-h') document.getElementById('h-val').textContent = e.target.value;
                regeneratePreview();
            }); 
        }
    });
    
    // New Buttons
    document.getElementById('setup-back-btn').addEventListener('click', () => {
        document.getElementById('setup-screen').classList.add('hidden');
        document.getElementById('main-menu').classList.remove('hidden');
    });
    
    document.getElementById('new-seed-btn').addEventListener('click', () => {
        const newSeed = Math.floor(Math.random() * 1000000);
        document.getElementById('map-seed').value = newSeed;
        regeneratePreview();
    });

    // New Selector Listeners
    ['entrances', 'exits'].forEach(type => {
        const container = document.getElementById(`${type}-selector`);
        const hiddenInput = document.getElementById(`map-${type}`);
        
        container.querySelectorAll('.selector-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                // Update UI
                container.querySelectorAll('.selector-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                
                // Update Value
                hiddenInput.value = btn.dataset.value;
                
                // Update Path Settings UI if entrances changed
                if (type === 'entrances') {
                    updatePathSettingsUI();
                }
                
                regeneratePreview();
            });
        });
    });

    updatePathSettingsUI(); // Initial
    
    // Initial preview
    setTimeout(regeneratePreview, 100);
}

function hashCode(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return Math.abs(hash);
}

function updatePathSettingsUI() {
    const container = document.getElementById('path-settings-container');
    const num = parseInt(document.getElementById('map-entrances').value) || 1;
    
    // Check existing to preserve values
    const existingChecks = {};
    container.querySelectorAll('input[type="checkbox"]').forEach((inp, idx) => {
        existingChecks[idx] = inp.checked;
    });

    container.innerHTML = '';
    
    for(let i=0; i<num; i++) {
        const row = document.createElement('div');
        row.className = 'path-row';
        row.style.display = 'flex';
        row.style.justifyContent = 'space-between';
        row.style.alignItems = 'center';
        
        const color = `hsl(${i * 50}, 70%, 50%)`;
        const isChecked = existingChecks[i] || false;
        
        row.innerHTML = `
            <div class="path-indicator" style="display: flex; align-items: center; gap: 10px;">
                <div class="color-dot" style="background-color: ${color}; box-shadow: 0 0 5px ${color}"></div>
                <span>ПУТЬ ${i+1}</span>
            </div>
            <label class="cyber-toggle-wrapper">
                <div class="cyber-toggle">
                    <input type="checkbox" class="path-double-check" data-index="${i}" ${isChecked ? 'checked' : ''}>
                    <span class="cyber-slider"></span>
                </div>
                <span class="cyber-toggle-label">ДВОЙНОЙ</span>
            </label>
        `;
        
        // Add listener
        row.querySelector('input').addEventListener('change', regeneratePreview);
        
        container.appendChild(row);
    }
}

function togglePause() {
    // Only if game is running (ui visible) and not game over
    if (document.getElementById('game-ui').classList.contains('hidden') || state.gameOver) return;

    state.paused = !state.paused;
    const menu = document.getElementById('esc-menu');
    if (state.paused) {
        menu.classList.remove('hidden');
    } else {
        menu.classList.add('hidden');
    }
}

// --- Encyclopedia ---
function initEncyclopedia() {
    // Modal Events
    const closeBtn = document.getElementById('close-encyclopedia');
    if (closeBtn) closeBtn.onclick = closeEncyclopedia;
    
    const tabTowers = document.getElementById('tab-towers');
    if (tabTowers) tabTowers.onclick = () => switchEncTab('towers');
    
    const tabEnemies = document.getElementById('tab-enemies');
    if (tabEnemies) tabEnemies.onclick = () => switchEncTab('enemies');
}

function openEncyclopedia() {
    document.getElementById('encyclopedia-modal').classList.remove('hidden');
    switchEncTab('towers');
}

function closeEncyclopedia() {
    document.getElementById('encyclopedia-modal').classList.add('hidden');
}

function switchEncTab(tab) {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
    
    const container = document.getElementById('encyclopedia-body');
    container.innerHTML = '';
    
    if (tab === 'towers') {
        Object.keys(TOWER_TYPES).forEach(key => {
            const data = TOWER_TYPES[key];
            const card = document.createElement('div');
            card.className = 'enc-card';
            card.style.background = 'rgba(16, 20, 24, 0.9)';
            card.style.border = '1px solid rgba(0, 255, 255, 0.1)';
            card.style.padding = '15px';
            card.style.marginBottom = '10px';
            card.style.display = 'flex';
            card.style.gap = '15px';
            card.style.alignItems = 'start';
            card.style.borderLeft = `4px solid ${data.color}`;
            
            // Preview Canvas
            const cvs = document.createElement('canvas');
            cvs.width = 60;
            cvs.height = 60;
            cvs.style.background = '#0a0a0a';
            cvs.style.border = `1px solid ${data.color}`;
            cvs.style.flexShrink = '0';
            
            const ctx = cvs.getContext('2d');
            ctx.translate(30, 30);
            
            // Render tower
            const renderer = TOWER_RENDERERS[key];
            if (renderer) {
                // Mock tower state for preview
                renderer(ctx, data.color, -Math.PI/2, { rotationOffset: Math.PI/4 });
            } else {
                ctx.fillStyle = data.color;
                ctx.fillRect(-10, -10, 20, 20);
            }
            
            // Find Recipe
            let recipeText = '';
            const recipeEntry = Object.entries(RECIPES).find(([k, v]) => v === key);
            if (recipeEntry) {
                const ingredients = recipeEntry[0].split('+');
                const n1 = TOWER_TYPES[ingredients[0]].name;
                const n2 = TOWER_TYPES[ingredients[1]].name;
                recipeText = `<div style="margin-top:5px; font-size:0.85em; color:#00bcd4; font-weight:bold;">Крафт: ${n1} + ${n2}</div>`;
            } else if (data.price) {
                recipeText = `<div style="margin-top:5px; font-size:0.85em; color:#ffd700;">Цена: $${data.price}</div>`;
            }

            const info = document.createElement('div');
            info.style.flexGrow = '1';
            info.innerHTML = `
                <h3 style="color:${data.color}; margin:0 0 5px 0; text-shadow:0 0 5px ${data.color}">${data.name}</h3>
                <div style="display:grid; grid-template-columns: 1fr 1fr; gap:5px; font-size:0.8em; color:#ccc;">
                    <span>Урон: <span style="color:#fff">${data.damage}</span> (${data.damageType || 'physical'})</span>
                    <span>Дальность: <span style="color:#fff">${data.range}</span></span>
                    <span>КД: <span style="color:#fff">${data.cooldown}</span></span>
                    <span>Тип: <span style="color:#fff">${data.type}</span></span>
                </div>
                ${recipeText}
                <p style="font-size:0.8em; color:#aaa; margin-top:5px; line-height:1.4;">${getTowerDesc(key)}</p>
            `;
            
            card.appendChild(cvs);
            card.appendChild(info);
            container.appendChild(card);
        });
    } else {
        // Enemies
        const enemies = [
            { name: 'Обычный', desc: 'Базовый враг. Сбалансированные характеристики.', color: '#fff' },
            { name: 'Быстрый', desc: 'Очень быстрый, но мало здоровья.', color: '#ff3333' },
            { name: 'Танк', desc: 'Медленный, но очень живучий.', color: '#33ff33' },
            { name: 'Босс', desc: 'Огромное количество здоровья. Медленный.', color: '#fff' }
        ];
        
        enemies.forEach(e => {
             const card = document.createElement('div');
            card.className = 'enc-card';
            card.style.background = 'rgba(255,255,255,0.05)';
            card.style.padding = '15px';
            card.style.marginBottom = '10px';
            card.style.borderLeft = `4px solid ${e.color}`;
            
            card.innerHTML = `
                <h3 style="color:${e.color}; margin:0 0 5px 0;">${e.name}</h3>
                <p style="font-size:0.8em; color:#aaa; margin-top:5px;">${e.desc}</p>
            `;
            container.appendChild(card);
        });
    }
}

function getTowerDesc(key) {
    const descs = {
        'basic': 'Базовая пушка. Наносит физический урон.',
        'rapid': 'Скорострельный пулемет. Низкий урон, но высокая скорость.',
        'sniper': 'Снайперская винтовка. Огромный радиус и урон, но долго перезаряжается. Не может стрелять в упор.',
        'ice': 'Замораживающая установка. Замедляет врагов. Атакует каждые 2 оборота.',
        'poison': 'Кислотная пушка. Накладывает отравление.',
        'double': 'Улучшенная версия пушки. Стреляет двумя снарядами.',
        'minigun': 'Тяжелый пулемет. Смертельный шквал пуль.',
        'railgun': 'Рельсотрон. Наносит колоссальный энергетический урон мгновенно.',
        'blizzard': 'Генератор бури. Замораживает всех врагов в радиусе.',
        'laser': 'Лазерный излучатель. Постоянный энергетический луч.',
        'missile': 'Ракетная установка. Стреляет разрывными ракетами с уроном по области.'
    };
    return descs[key] || 'Нет данных.';
}

function resizeCanvas() {
    const wrapper = document.getElementById('canvas-wrapper');
    canvas.width = wrapper.clientWidth;
    canvas.height = wrapper.clientHeight;
}

function generateMap() {
    paths = [];
    
    // Seed Handling
    const seedVal = document.getElementById('map-seed').value;
    if (seedVal) {
        currentSeed = isNaN(seedVal) ? hashCode(seedVal) : parseInt(seedVal);
    } else {
        currentSeed = 12345; 
    }
    
    const initialSeedState = currentSeed;

    const numEntrances = parseInt(document.getElementById('map-entrances').value) || 1;
    const numExits = parseInt(document.getElementById('map-exits').value) || 1;
    const allowCrossing = document.getElementById('map-crossing').checked;
    
    // Get per-path settings
    const doubleChecks = document.querySelectorAll('.path-double-check');
    
    const exitPoints = [];
    for(let i=0; i<numExits; i++) {
        // Distribute exits
        const y = Math.floor(2 + (GRID_H - 4) * (i + 0.5) / numExits);
        exitPoints.push({x: GRID_W - 1, y: Math.min(GRID_H-2, Math.max(1, y))});
    }

    // Grid for collision if crossing disabled
    const occupied = new Set();

    // Retry entire map generation if strict mode fails
    let mapAttempts = 0;
    const MAX_MAP_ATTEMPTS = 50;
    let success = false;
    
    while(mapAttempts < MAX_MAP_ATTEMPTS && !success) {
        mapAttempts++;
        paths = [];
        occupied.clear();
        
        // Vary seed for retries while keeping it deterministic for the attempt index
        if (mapAttempts > 1) {
            currentSeed = initialSeedState + (mapAttempts * 99999);
        } else {
            currentSeed = initialSeedState;
        }

        let pathsFailed = false;

        // 1. Generate Main Paths (Entrances)
        for(let i=0; i<numEntrances; i++) {
            const startY = Math.floor(2 + (GRID_H - 4) * (i + 0.5) / numEntrances);
            const start = {x: 0, y: Math.min(GRID_H-2, Math.max(1, startY))};
            
            // If entrances > exits, cycle exits
            const exitIndex = i % numExits;
            const end = exitPoints[exitIndex];
            
            const isDouble = doubleChecks[i] ? doubleChecks[i].checked : false;
            
            // Retry logic for single path
            let points = null;
            let attempts = 0;
            const maxAttempts = 20;
            
            const targetEnd = isDouble ? {x: end.x - 1, y: end.y} : end;

            while(!points && attempts < maxAttempts) {
                 points = generateSinglePath(start, targetEnd, allowCrossing ? null : occupied, isDouble);
                 attempts++;
            }
            
            if (!points) {
                 if (!allowCrossing) {
                     pathsFailed = true;
                     break; // Fail this map attempt
                 } else {
                     // Fallback in loose mode
                     points = generateSinglePath(start, targetEnd, null, isDouble);
                 }
            }

            if (points) {
                paths.push({
                    points: points,
                    type: isDouble ? 'double' : 'single',
                    color: `hsl(${i * 50}, 70%, 50%)`
                });
                
                // Mark occupied
                points.forEach(p => {
                    occupied.add(`${p.x},${p.y}`);
                    if (isDouble) {
                        occupied.add(`${p.x+1},${p.y}`);
                        occupied.add(`${p.x},${p.y+1}`);
                        occupied.add(`${p.x+1},${p.y+1}`);
                    }
                });
            }
        }
        
        if (pathsFailed) continue; // Try next map attempt

        // 2. Generate Branch Paths (Extra Exits)
        if (numExits > numEntrances) {
            for(let i=numEntrances; i<numExits; i++) {
                const end = exitPoints[i];
                
                let points = null;
                let attempts = 0;
                
                while(!points && attempts < 20) {
                    const sourcePathIdx = Math.floor(sRandom() * paths.length);
                    const sourcePathObj = paths[sourcePathIdx];
                    const sourcePoints = sourcePathObj.points;
                    
                    const minIdx = 2;
                    const maxIdx = Math.max(2, sourcePoints.length - 10);
                    const splitIdx = Math.floor(sRandom() * (maxIdx - minIdx)) + minIdx;
                    const start = sourcePoints[splitIdx];
                    
                    points = generateSinglePath(start, end, allowCrossing ? null : occupied, false);
                    attempts++;
                }
                
                if (!points) {
                     if (!allowCrossing) {
                         pathsFailed = true;
                         break;
                     } else {
                         // Fallback
                         const sourcePathObj = paths[0];
                         const start = sourcePathObj.points[Math.floor(sourcePathObj.points.length/2)];
                         points = generateSinglePath(start, end, null, false);
                     }
                }

                if (points) {
                    paths.push({
                        points: points,
                        type: 'single',
                        color: `hsl(${i * 50}, 70%, 60%)`
                    });
                    
                    if (!allowCrossing) {
                        points.forEach(p => occupied.add(`${p.x},${p.y}`));
                    }
                }
            }
        }
        
        if (!pathsFailed) {
            success = true;
        }
    }
    
    // Ultimate Fallback: if we simply cannot generate a non-crossing map, we MUST give the user something.
    // In a real game we might show an error "Map too complex", but here we fallback to crossing.
    if (!success && !allowCrossing) {
        console.warn("Strict generation failed, falling back to crossing allowed.");
        // Re-run with crossing allowed (simple recursive call or just modify and rerun)
        // But we are inside generateMap. Let's just force one pass with occupied=null.
        
        // Reset
        paths = [];
        currentSeed = initialSeedState; // Reset seed
        
        // Simplified generation without checking occupied
        for(let i=0; i<numEntrances; i++) {
            const startY = Math.floor(2 + (GRID_H - 4) * (i + 0.5) / numEntrances);
            const start = {x: 0, y: Math.min(GRID_H-2, Math.max(1, startY))};
            const end = exitPoints[i % numExits];
            const isDouble = doubleChecks[i] ? doubleChecks[i].checked : false;
            const targetEnd = isDouble ? {x: end.x - 1, y: end.y} : end;
            
            const points = generateSinglePath(start, targetEnd, null, isDouble);
            if (points) {
                paths.push({points, type: isDouble?'double':'single', color: `hsl(${i*50},70%,50%)`});
            }
        }
        // Skip branches for fallback to be safe/simple
    }
}

function generateSinglePath(start, end, occupiedSet, isDouble = false) {
    let p = [start];
    let x = start.x;
    let y = start.y;
    let lastMove = 'right'; 
    let consecutiveSameDir = 0;

    // Safety limit
    let steps = 0;
    while(x < end.x && steps < 1000) {
        steps++;
        let wRight = 0.4;
        let wUp = 0.3;
        let wDown = 0.3;

        // Target attraction
        if (y < end.y) wDown += 0.2;
        if (y > end.y) wUp += 0.2;

        // Bounds
        const maxY = isDouble ? GRID_H - 3 : GRID_H - 2;
        if (y < 2) wUp = 0;
        if (y > maxY) wDown = 0;

        // Force move right if close to exit to prevent vertical wall at end
        if (x >= end.x - 2) {
            wRight += 2.0; 
            wUp = 0;
            wDown = 0;
        }

        // Momentum
        if (lastMove === 'right') { wRight += 0.2; wUp *= 0.5; wDown *= 0.5; }
        if (lastMove === 'up') { wDown = 0; wUp += 0.3; }
        if (lastMove === 'down') { wUp = 0; wDown += 0.3; }

        // Prevent long straights
        if (consecutiveSameDir > 3) {
             if (lastMove === 'right') wRight = 0.05;
             else if (lastMove === 'up') wUp = 0.05;
             else if (lastMove === 'down') wDown = 0.05;
        }

        // Avoid Occupied (Collision for no-crossing)
        if (occupiedSet) {
            const check = (tx, ty) => {
                if (occupiedSet.has(`${tx},${ty}`)) return true;
                if (isDouble) {
                    if (occupiedSet.has(`${tx+1},${ty}`)) return true;
                    if (occupiedSet.has(`${tx},${ty+1}`)) return true;
                    if (occupiedSet.has(`${tx+1},${ty+1}`)) return true;
                }
                return false;
            };

            // Check next possible positions
            if (check(x+1, y)) wRight = 0;
            if (check(x, y-1)) wUp = 0;
            if (check(x, y+1)) wDown = 0;
            
            // If all blocked, we might get stuck
            if (wRight === 0 && wUp === 0 && wDown === 0) {
                if (occupiedSet) return null; // Strict mode: fail if blocked
                
                // Stuck! Reset weights to allow overlap to avoid crash
                wRight = 0.4; wUp = 0.3; wDown = 0.3;
            }
        }

        // Normalize
        const total = wRight + wUp + wDown;
        if (total === 0) break; // Should not happen with fallback

        const r = sRandom() * total;
        
        let nextX = x;
        let nextY = y;
        let move = '';

        if (r < wRight) {
            nextX++; move = 'right';
        } else if (r < wRight + wUp) {
            nextY--; move = 'up';
        } else {
            nextY++; move = 'down';
        }
        
        // Force bounds
        if (nextY < 1) { nextY = 1; move = 'right'; nextX = x + 1; }
        if (nextY >= GRID_H - 1) { nextY = GRID_H - 2; move = 'right'; nextX = x + 1; }
        
        x = nextX;
        y = nextY;
        
        if (move === lastMove) consecutiveSameDir++;
        else { lastMove = move; consecutiveSameDir = 1; }

        p.push({x, y});
    }
    
    // Connect to end if close
    const last = p[p.length-1];
    if (last.x !== end.x || last.y !== end.y) {
        p.push(end);
    }

    // Simplify
    const simple = [p[0]];
    for(let i=1; i<p.length-1; i++) {
        const prev = p[i-1];
        const curr = p[i];
        const next = p[i+1];
        if ((curr.x - prev.x !== next.x - curr.x) || (curr.y - prev.y !== next.y - curr.y)) {
            simple.push(curr);
        }
    }
    simple.push(p[p.length-1]);
    return simple;
}

function regeneratePreview() {
    // Temp settings for preview
    const w = parseInt(document.getElementById('map-w').value);
    const h = parseInt(document.getElementById('map-h').value);
    const oldW = GRID_W; const oldH = GRID_H;
    GRID_W = w; GRID_H = h;

    generateMap(); // Generates into 'paths'

    const pCanvas = document.getElementById('map-preview');
    const pCtx = pCanvas.getContext('2d');
    
    // Fill with solid black (for "black bars" effect)
    pCtx.fillStyle = '#000000';
    pCtx.fillRect(0, 0, pCanvas.width, pCanvas.height);
    
    // Centering Logic
    const scale = Math.min(pCanvas.width / GRID_W, pCanvas.height / GRID_H);
    const drawW = GRID_W * scale;
    const drawH = GRID_H * scale;
    const offsetX = (pCanvas.width - drawW) / 2;
    const offsetY = (pCanvas.height - drawH) / 2;
    
    pCtx.save();
    pCtx.translate(offsetX, offsetY);
    
    // Draw Grid Background (Cellular)
    pCtx.fillStyle = '#0a0a0a';
    pCtx.fillRect(0,0, drawW, drawH);

    pCtx.strokeStyle = '#222';
    pCtx.lineWidth = 1;
    
    // Draw grid lines
    pCtx.beginPath();
    // Vertical
    for(let x=0; x<=GRID_W; x++) {
        pCtx.moveTo(x*scale, 0);
        pCtx.lineTo(x*scale, drawH);
    }
    // Horizontal
    for(let y=0; y<=GRID_H; y++) {
        pCtx.moveTo(0, y*scale);
        pCtx.lineTo(drawW, y*scale);
    }
    pCtx.stroke();
    
    // Border
    pCtx.strokeStyle = '#444';
    pCtx.strokeRect(0,0, drawW, drawH);

    // Draw Paths
    pCtx.lineCap = 'round';
    pCtx.lineJoin = 'round';
    
    paths.forEach((pathObj, idx) => {
        pCtx.strokeStyle = pathObj.color;
        
        const double = pathObj.type === 'double';
        const offset = double ? scale : scale/2;
        
        // Double road visualization
        if (double) {
            // 1. Wide Glow
            pCtx.lineWidth = scale * 1.8; 
            pCtx.globalAlpha = 0.3; 
            drawPathLine(pCtx, pathObj.points, scale, offset);
            
            // 2. Solid Base
            pCtx.globalAlpha = 1.0;
            pCtx.lineWidth = scale * 0.8;
            pCtx.strokeStyle = pathObj.color;
            drawPathLine(pCtx, pathObj.points, scale, offset);
            
            // 3. Dashed Center Line (White)
            pCtx.strokeStyle = '#fff';
            pCtx.lineWidth = scale * 0.2; // Thinner dashed line
            pCtx.setLineDash([scale * 0.5, scale * 0.5]); // Dash proportional to scale
            drawPathLine(pCtx, pathObj.points, scale, offset);
            pCtx.setLineDash([]);
        } else {
            pCtx.lineWidth = scale * 0.6;
            drawPathLine(pCtx, pathObj.points, scale, offset);
        }

        // Markers
        const sx = pathObj.points[0].x * scale + offset;
        const sy = pathObj.points[0].y * scale + offset;
        const ex = pathObj.points[pathObj.points.length-1].x * scale + offset;
        const ey = pathObj.points[pathObj.points.length-1].y * scale + offset;

        pCtx.fillStyle = '#0f0';
        pCtx.beginPath(); pCtx.arc(sx, sy, scale*0.3, 0, Math.PI*2); pCtx.fill();
        
        pCtx.fillStyle = '#f00';
        pCtx.beginPath(); pCtx.arc(ex, ey, scale*0.3, 0, Math.PI*2); pCtx.fill();
    });
    
    pCtx.restore();

    // Restore globals
    GRID_W = oldW; GRID_H = oldH;
}

function drawPathLine(ctx, points, scale, offset) {
    const off = offset !== undefined ? offset : scale/2;
    ctx.beginPath();
    ctx.moveTo(points[0].x * scale + off, points[0].y * scale + off);
    for(let i=1; i<points.length; i++) {
        ctx.lineTo(points[i].x * scale + off, points[i].y * scale + off);
    }
    ctx.stroke();
}

function startGame() {
    // Get Settings
    const w = parseInt(document.getElementById('map-w').value);
    const h = parseInt(document.getElementById('map-h').value);
    const seedInput = document.getElementById('map-seed').value;
    
    GRID_W = Math.max(20, Math.min(w, 100));
    GRID_H = Math.max(15, Math.min(h, 100));
    
    let seed = seedInput ? parseInt(seedInput) : Math.floor(Math.random() * 100000);
    if (isNaN(seed)) seed = 12345;
    currentSeed = seed;
    document.getElementById('current-seed').textContent = seed;
    
    generateMap();
    
    // Center Camera
    camera.targetZoom = Math.min(canvas.width / (GRID_W*TILE_SIZE), canvas.height / (GRID_H*TILE_SIZE)) * 0.9;
    camera.zoom = camera.targetZoom;
    camera.x = (canvas.width - GRID_W*TILE_SIZE*camera.zoom) / 2;
    camera.y = (canvas.height - GRID_H*TILE_SIZE*camera.zoom) / 2;

    document.getElementById('setup-screen').classList.add('hidden');
    document.getElementById('game-ui').classList.remove('hidden');
    
    // Apply Meta Upgrades
    state.money = 150 + (meta.upgrades.economy * 50);
    state.lives = 20 + (meta.upgrades.health * 10);
    
    // Stats Multipliers
    state.damageMult = 1 + (meta.upgrades.damage * 0.1);
    state.rangeMult = 1 + (meta.upgrades.range * 0.05);
    state.cooldownMult = 1 / (1 + (meta.upgrades.rate * 0.05)); // 5% faster firing (reduced cooldown)
    state.critChance = meta.upgrades.crit * 0.02; // 2% per level

    // Patch tower types with damage multiplier
    Object.keys(TOWER_TYPES).forEach(k => {
        if (!TOWER_TYPES[k].baseDamage) TOWER_TYPES[k].baseDamage = TOWER_TYPES[k].damage; // Store base
        if (!TOWER_TYPES[k].baseRange) TOWER_TYPES[k].baseRange = TOWER_TYPES[k].range;
        if (!TOWER_TYPES[k].baseCooldown) TOWER_TYPES[k].baseCooldown = TOWER_TYPES[k].cooldown;

        TOWER_TYPES[k].damage = Math.floor(TOWER_TYPES[k].baseDamage * state.damageMult);
        TOWER_TYPES[k].range = Math.floor(TOWER_TYPES[k].baseRange * state.rangeMult);
        TOWER_TYPES[k].cooldown = Math.max(1, Math.floor(TOWER_TYPES[k].baseCooldown * state.cooldownMult));
    });

    state.wave = 1;
    state.gameOver = false;
    state.paused = false;
    state.enemies = [];
    state.towers = [];
    state.projectiles = [];
    
    updateUI();
    requestAnimationFrame(gameLoop);
}

function initShop() {
    const shop = document.getElementById('shop');
    shop.innerHTML = '';
    const tier1 = ['basic', 'rapid', 'sniper', 'ice', 'poison'];
    
    tier1.forEach(id => {
        const t = TOWER_TYPES[id];
        const btn = document.createElement('div');
        btn.className = 'tower-btn';
        btn.dataset.type = id;
        
        // Create preview canvas
        const cvs = document.createElement('canvas');
        cvs.width = 40;
        cvs.height = 40;
        cvs.className = 'tower-preview';
        const ctx = cvs.getContext('2d');
        
        // Draw tower icon
        ctx.translate(20, 20);
        ctx.scale(0.8, 0.8); // Fit in box
        
        // Draw base
        ctx.fillStyle = '#1a1a1a';
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.rect(-12, -12, 24, 24); // TILE_SIZE approximation
        ctx.fill();
        ctx.stroke();
        
        // Draw Tower Type
        const renderer = TOWER_RENDERERS[id];
        if (renderer) {
             // Mock tower object for renderers that need it (like ice)
             const mockTower = { rotationOffset: Math.PI / 4 }; 
             renderer(ctx, t.color, -Math.PI/2, mockTower);
        } else {
             ctx.fillStyle = t.color;
             ctx.fillRect(-8, -8, 16, 16);
        }
        
        btn.appendChild(cvs);
        
        const info = document.createElement('div');
        info.className = 'tower-btn-info';
        info.innerHTML = `<strong>${t.name}</strong><span class="price">$${t.price}</span>`;
        btn.appendChild(info);
        
        btn.onclick = () => selectShopTower(id, btn);
        shop.appendChild(btn);
    });
}

let shopSelection = null; // ID string

function selectShopTower(id, btnElement) {
    if (btnElement.classList.contains('disabled')) return;

    // Deselect map tower
    state.selection = null;

    // Toggle shop selection
    const btns = document.querySelectorAll('.tower-btn');
    btns.forEach(b => b.classList.remove('active'));

    if (shopSelection === id) {
        shopSelection = null;
    } else {
        shopSelection = id;
        btnElement.classList.add('active');
    }
    
    updateSelectionUI();
}

function handleTowerPlacement(x, y, isShiftHeld) {
    if (x < 0 || x >= GRID_W || y < 0 || y >= GRID_H) return false;
    
    const existingTower = state.towers.find(t => t.x === x && t.y === y);
    
    if (shopSelection) {
        if (!existingTower && !isPath(x, y)) {
            const price = TOWER_TYPES[shopSelection].price;
            if (state.money >= price) {
                state.money -= price;
                state.towers.push(new Tower(shopSelection, x, y));
                sfx.build();
                updateUI();
                
                // Auto exit if no shift OR no money
                if (!isShiftHeld || state.money < price) {
                    shopSelection = null;
                    document.querySelectorAll('.tower-btn').forEach(b => b.classList.remove('active'));
                    updateSelectionUI();
                }
            }
        }
        return true; // Handled as placement attempt
    }
    return false;
}

function onCanvasClick(e) {
    if (camera.dragging) return;
    
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    // Transform to world space
    const worldX = (mouseX - camera.x) / camera.zoom;
    const worldY = (mouseY - camera.y) / camera.zoom;
    
    const x = Math.floor(worldX / TILE_SIZE);
    const y = Math.floor(worldY / TILE_SIZE);

    if (x < 0 || x >= GRID_W || y < 0 || y >= GRID_H) return;

    // Try placement first
    if (handleTowerPlacement(x, y, e.shiftKey)) {
        return;
    }

    const existingTower = state.towers.find(t => t.x === x && t.y === y);

    // 2. Select / Combine Logic
    if (existingTower) {
        if (state.selection && state.selection !== existingTower) {
            // Try Combine
            tryCombine(state.selection, existingTower);
        } else {
            // Select
            state.selection = existingTower;
            updateSelectionUI();
        }
    } else {
        // Clicked empty space -> Deselect
        state.selection = null;
        updateSelectionUI();
    }
}

function isPath(x, y) {
    // Check all paths

    for (const pathObj of paths) {
        const points = pathObj.points;
        const double = pathObj.type === 'double';
        for (let i = 0; i < points.length - 1; i++) {
            const p1 = points[i];
            const p2 = points[i+1];
            
            // Horizontal segment
            if (p1.y === p2.y && y === p1.y) {
                if (Math.min(p1.x, p2.x) <= x && x <= Math.max(p1.x, p2.x)) return true;
            }
            // Vertical segment
            if (p1.x === p2.x && x === p1.x) {
                if (Math.min(p1.y, p2.y) <= y && y <= Math.max(p1.y, p2.y)) return true;
            }

            // Double roads check: Expand check
            if (double) {
                // If path is at y, then y+1 is also path
                if (p1.y === p2.y && (y === p1.y + 1)) {
                     if (Math.min(p1.x, p2.x) <= x && x <= Math.max(p1.x, p2.x)) return true;
                }
                if (p1.x === p2.x && (x === p1.x + 1)) {
                     if (Math.min(p1.y, p2.y) <= y && y <= Math.max(p1.y, p2.y)) return true;
                }
            }
        }
    }
    return false;
}

function tryCombine(t1, t2) {
    // Distance check? Global map combination allows combining across map for simplicity
    // Or strictly adjacency? Let's allow any combination.
    
    // Sort keys to match recipe
    const key = [t1.typeId, t2.typeId].sort().join('+');
    const resultId = RECIPES[key];

    if (resultId) {
        // Success!
        // Remove t2, Upgrade t1 to resultId
        // Or: Create new tower at t2 pos, remove t1? 
        // Logic: Drag t1 onto t2. t1 disappears. t2 becomes upgrade.
        // Since we clicked t1 then t2, we preserve t2 location.
        
        state.towers = state.towers.filter(t => t !== t1);
        t2.typeId = resultId;
        
        // Refresh stats
        const data = TOWER_TYPES[resultId];
        t2.range = data.range;
        t2.damage = data.damage;
        t2.maxCooldown = data.cooldown;
        t2.color = data.color;
        
        state.selection = null;
        updateSelectionUI();
        sfx.combine();
        state.particles.push(new Particle(t2.x * TILE_SIZE + 20, t2.y * TILE_SIZE + 20, '#fff', 30));
    } else {
        // Invalid combo
        // Just select the new one
        state.selection = t2;
        updateSelectionUI();
    }
}

function sellSelected() {
    if (state.selection) {
        const refund = Math.floor(TOWER_TYPES[state.selection.typeId].price || 50 / 2); // Default fallback
        state.money += refund;
        state.towers = state.towers.filter(t => t !== state.selection);
        state.selection = null;
        updateSelectionUI();
        updateUI();
    }
}

function updateSelectionUI() {
    const info = document.getElementById('selection-info');
    const statsContainer = document.getElementById('tower-stats');
    
    let typeData = null;
    let specificTower = null;

    if (state.selection) {
        specificTower = state.selection;
        typeData = TOWER_TYPES[specificTower.typeId];
    } else if (shopSelection) {
        typeData = TOWER_TYPES[shopSelection];
    }
    
    if (typeData) {
        info.classList.remove('hidden');
        
        document.getElementById('selected-tower-name').textContent = typeData.name;
        
        // Populate stats
        // Use specific tower stats if available (for upgrades/buffs), otherwise base type stats
        const dmg = specificTower ? specificTower.damage : typeData.damage;
        const range = specificTower ? specificTower.range : typeData.range;
        const cooldown = specificTower ? specificTower.maxCooldown : typeData.cooldown;
        
        // Calculate DPS roughly: damage * (60/cooldown)
        const dps = (dmg * (60 / cooldown)).toFixed(1);
        
        statsContainer.innerHTML = `
            <div class="stat-row"><span>Урон:</span> <span class="stat-val">${dmg}</span></div>
            <div class="stat-row"><span>Скорость:</span> <span class="stat-val">${(60/cooldown).toFixed(1)}/сек</span></div>
            <div class="stat-row"><span>Радиус:</span> <span class="stat-val">${range}</span></div>
            <div class="stat-row"><span>DPS:</span> <span class="stat-val">${dps}</span></div>
            ${typeData.effect ? `<div class="stat-row"><span>Эффект:</span> <span class="stat-val" style="color:#aaf">${typeData.effect.toUpperCase()}</span></div>` : ''}
            <div class="stat-row" style="grid-column: span 2; margin-top:5px; font-size:0.7em; color:#888;">${typeData.type.toUpperCase()}</div>
        `;
        
        // Actions
        const sellBtn = document.getElementById('sell-btn');
        if (specificTower) {
            sellBtn.classList.remove('hidden');
        } else {
            sellBtn.classList.add('hidden');
        }
        
    } else {
        info.classList.add('hidden');
        statsContainer.innerHTML = '';
    }
}

function getWaveConfig(wave) {
    let count = 5 + wave * 2;
    let hpMult = 1 + (wave - 1) * 0.5;
    
    if (wave === 10) {
        return { count: 1, hpMult: 50, isBoss: true, desc: "БОСС" };
    }
    
    let descParts = ["Обычные"];
    if (wave >= 3) descParts.push("Быстрые");
    if (wave >= 6) descParts.push("Танки");
    
    return { 
        count, 
        hpMult, 
        isBoss: false, 
        desc: descParts.join(", ")
    };
}

function startNextWave() {
    if (state.isWaveActive) return;
    if (state.wave > 10) return;

    state.isWaveActive = true;
    state.spawning = true;
    document.getElementById('start-wave-btn').disabled = true;

    // Wave Config
    const config = getWaveConfig(state.wave);
    
    // Store config for spawner
    state.waveConfig = config;
    state.enemiesToSpawn = config.count;
    state.spawnTimer = 0;
    state.spawnInterval = 60; // Frames
}

function updateUI() {
    document.getElementById('wave').textContent = state.wave;
    document.getElementById('lives').textContent = state.lives;
    document.getElementById('money').textContent = state.money;
    document.getElementById('enemies-count').textContent = state.enemies.length;
    
    // Disable shop buttons if not enough money
    const shopBtns = document.querySelectorAll('.tower-btn');
    shopBtns.forEach(btn => {
        const typeId = btn.dataset.type;
        if (typeId && TOWER_TYPES[typeId]) {
             const price = TOWER_TYPES[typeId].price;
             if (state.money < price) {
                 btn.classList.add('disabled');
             } else {
                 btn.classList.remove('disabled');
             }
        }
    });

    // Wave Info in Next Wave Button
    if (!state.isWaveActive) {
        const btn = document.getElementById('start-wave-btn');
        let config = getWaveConfig(state.wave);
        if (state.wave > 10) config = { count: 1, desc: "ФИНАЛ" }; // Fallback safety
        
        btn.innerHTML = `
            <div style="line-height:1.2">
                <span class="material-icons" style="font-size:1.2em; vertical-align:middle">play_arrow</span> 
                <span style="vertical-align:middle">ВОЛНА ${state.wave}</span>
                <div style="font-size:0.65em; color:#aaa; margin-top:2px;">
                    Врагов: ${config.count}<br>
                    <span style="color:#fff">${config.desc}</span>
                </div>
            </div>
        `;
    }
}

function endGame() {
    state.gameOver = true;
    document.getElementById('game-over-screen').classList.remove('hidden');
    document.getElementById('game-over-message').textContent = `Вы дошли до ${state.wave} волны!`;
}

function clampCamera() {
    const mapW = GRID_W * TILE_SIZE * camera.zoom;
    const mapH = GRID_H * TILE_SIZE * camera.zoom;
    const viewW = canvas.width;
    const viewH = canvas.height;
    
    // Margin in pixels
    const margin = 100 * camera.zoom; 

    // X Clamp
    if (mapW < viewW) {
        // Center if smaller
        camera.x = (viewW - mapW) / 2;
    } else {
        // Clamp edges
        // Max X: map starts at margin
        const maxX = margin;
        // Min X: map ends at viewW - margin
        const minX = viewW - margin - mapW;
        camera.x = Math.max(minX, Math.min(camera.x, maxX));
    }

    // Y Clamp
    if (mapH < viewH) {
        camera.y = (viewH - mapH) / 2;
    } else {
        const maxY = margin;
        const minY = viewH - margin - mapH;
        camera.y = Math.max(minY, Math.min(camera.y, maxY));
    }
}

// --- Main Loop ---

function gameLoop(timestamp) {
    if (state.gameOver) return;
    
    // Initial setup
    if (!state.lastTime) state.lastTime = timestamp;

    if (state.paused) {
        state.lastTime = timestamp; // Keep updating lastTime to avoid jump on resume
        requestAnimationFrame(gameLoop);
        return;
    }

    const rawDelta = timestamp - state.lastTime;
    state.lastTime = timestamp;

    // Cap delta time to avoid spiral of death (max 100ms)
    // Normalize to 60 FPS (16.667ms = 1.0 dt)
    const dt = (Math.min(rawDelta, 100) / 16.667) * state.gameSpeed;

    // Camera Smoothing
    if (Math.abs(camera.zoom - camera.targetZoom) > 0.0001) {
        camera.zoom += (camera.targetZoom - camera.zoom) * 0.1; // Smoother
        // Adjust position to keep focus point stable
        camera.x = camera.zoomFocusX - camera.zoomFocusWorldX * camera.zoom;
        camera.y = camera.zoomFocusY - camera.zoomFocusWorldY * camera.zoom;
    } else {
        camera.zoom = camera.targetZoom;
    }
    
    // Clamp and Sync
    const oldX = camera.x;
    const oldY = camera.y;
    clampCamera();
    if (camera.x !== oldX || camera.y !== oldY) {
        // If clamped, re-calculate world focus to prevent fighting
        if (camera.zoom > 0) {
             camera.zoomFocusWorldX = (camera.zoomFocusX - camera.x) / camera.zoom;
             camera.zoomFocusWorldY = (camera.zoomFocusY - camera.y) / camera.zoom;
        }
    }

    // Clear whole canvas (viewport)
    ctx.setTransform(1, 0, 0, 1, 0, 0); // Reset transform to clear
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Apply Camera Transform
    ctx.setTransform(camera.zoom, 0, 0, camera.zoom, camera.x, camera.y);

    // Draw Map Grid (Subtle)
    ctx.strokeStyle = '#1a2a3a';
    ctx.lineWidth = 1;
    // Glow effect for grid
    ctx.shadowBlur = 0;
    
    for(let i=0; i<=GRID_W; i++) {
        ctx.beginPath(); 
        ctx.moveTo(i*TILE_SIZE, 0); 
        ctx.lineTo(i*TILE_SIZE, GRID_H*TILE_SIZE); 
        ctx.stroke();
    }
    for(let i=0; i<=GRID_H; i++) {
        ctx.beginPath(); 
        ctx.moveTo(0, i*TILE_SIZE); 
        ctx.lineTo(GRID_W*TILE_SIZE, i*TILE_SIZE); 
        ctx.stroke();
    }

    // Draw Path with glow
    ctx.save();
    ctx.shadowBlur = 15;
    ctx.shadowColor = 'rgba(0, 150, 255, 0.3)';
    ctx.strokeStyle = '#0f1a25';
    
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    paths.forEach((pathObj, idx) => {
        const path = pathObj.points;
        const double = pathObj.type === 'double';
        const centerOffset = double ? TILE_SIZE : TILE_SIZE/2;
        
        ctx.lineWidth = TILE_SIZE * (double ? 1.9 : 0.7);
        
        ctx.beginPath();
        ctx.moveTo(path[0].x * TILE_SIZE + centerOffset, path[0].y * TILE_SIZE + centerOffset);
        for (let i = 1; i < path.length; i++) {
            ctx.lineTo(path[i].x * TILE_SIZE + centerOffset, path[i].y * TILE_SIZE + centerOffset);
        }
        ctx.stroke();
    });
    
    // Path Inner Line
    ctx.strokeStyle = '#1e3c50';
    paths.forEach(pathObj => {
        const path = pathObj.points;
        const double = pathObj.type === 'double';
        const centerOffset = double ? TILE_SIZE : TILE_SIZE/2;
        
        ctx.lineWidth = TILE_SIZE * (double ? 1.5 : 0.5);
        
        ctx.beginPath();
        ctx.moveTo(path[0].x * TILE_SIZE + centerOffset, path[0].y * TILE_SIZE + centerOffset);
        for (let i = 1; i < path.length; i++) {
            ctx.lineTo(path[i].x * TILE_SIZE + centerOffset, path[i].y * TILE_SIZE + centerOffset);
        }
        ctx.stroke();
    });
    
    // Entrance/Exit Markers & Arrows
    paths.forEach((pathObj, idx) => {
        const path = pathObj.points;
        const start = path[0];
        const end = path[path.length-1];
        
        const double = pathObj.type === 'double';
        const centerOffset = double ? TILE_SIZE : TILE_SIZE/2;
        
        const sx = start.x * TILE_SIZE + centerOffset;
        const sy = start.y * TILE_SIZE + centerOffset;
        const ex = end.x * TILE_SIZE + centerOffset;
        const ey = end.y * TILE_SIZE + centerOffset;

        // Entrance
        const pulse = Math.sin(state.tick * 0.05) * 2;
        ctx.fillStyle = 'rgba(0, 255, 0, 0.3)';
        ctx.beginPath(); ctx.arc(sx, sy, 12 + pulse, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = '#0f0';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(sx, sy, 8, 0, Math.PI*2); ctx.stroke();

        // Exit
        ctx.fillStyle = 'rgba(255, 0, 0, 0.3)';
        ctx.beginPath(); ctx.arc(ex, ey, 12 + pulse, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = '#f00';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(ex, ey, 8, 0, Math.PI*2); ctx.stroke();

        // Moving Arrows
        if (!state.isWaveActive) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
            const flowOffset = (state.tick * 0.5) % 60;
            
            let dist = 0;
            for(let i=0; i<path.length-1; i++) {
                const p1 = path[i];
                const p2 = path[i+1];
                const dx = p2.x - p1.x;
                const dy = p2.y - p1.y;
                const len = Math.sqrt(dx*dx + dy*dy) * TILE_SIZE;
                
                let localStart = (flowOffset - dist) % 60;
                if (localStart < 0) localStart += 60;
                
                for(let d = localStart; d < len; d += 60) {
                    const t = d / len;
                    const x = p1.x + dx * t;
                    const y = p1.y + dy * t;
                    const mx = x * TILE_SIZE + centerOffset;
                    const my = y * TILE_SIZE + centerOffset;
                    const angle = Math.atan2(dy, dx);
                    
                    ctx.save();
                    ctx.translate(mx, my);
                    ctx.rotate(angle);
                    ctx.beginPath();
                    ctx.moveTo(-5, -5);
                    ctx.lineTo(5, 0);
                    ctx.lineTo(-5, 5);
                    ctx.fill();
                    ctx.restore();
                }
                dist += len;
            }
        }
    });

    ctx.restore();

    // Logic Updates
    state.tick += dt;

    // Spawning Logic
    if (state.spawning && state.enemiesToSpawn > 0) {
        state.spawnTimer -= dt;
        if (state.spawnTimer <= 0) {
            state.spawnTimer = state.spawnInterval;
            
            const config = state.waveConfig;
            const hpMult = config.hpMult;
            const types = Object.keys(TETROMINOES);

            if (config.isBoss) {
                state.enemies.push(new Enemy('O', hpMult, true));
            } else {
                const type = types[Math.floor(Math.random() * types.length)];
                let variant = 'normal';
                const r = Math.random();
                
                if (state.wave >= 3) {
                    if (r < 0.2) variant = 'fast';
                }
                if (state.wave >= 6) {
                    if (r < 0.2) variant = 'fast';
                    else if (r < 0.4) variant = 'tank';
                }

                state.enemies.push(new Enemy(type, hpMult, false, variant));
            }
            
            state.enemiesToSpawn--;
            updateUI();
            
            if (state.enemiesToSpawn <= 0) {
                state.spawning = false;
            }
        }
    }

    state.towers.forEach(t => t.update(dt));
    state.projectiles.forEach(p => p.update(dt));
    state.enemies.forEach(e => e.update(dt));
    state.particles.forEach(p => p.update(dt));

    // Cleanup
    state.projectiles = state.projectiles.filter(p => p.active);
    state.particles = state.particles.filter(p => p.life > 0);

    // Draw Layers
    state.towers.forEach(t => t.draw());

    // --- Ghost & Radius Overlays ---
    // 1. Hover Mode - Show radius on hover
    if (state.hoverGridX >= 0 && state.hoverGridX < GRID_W && state.hoverGridY >= 0 && state.hoverGridY < GRID_H) {
        const hoveredTower = state.towers.find(t => t.x === state.hoverGridX && t.y === state.hoverGridY);
        if (hoveredTower) {
            ctx.save();
            ctx.lineWidth = 1;
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
            ctx.setLineDash([5, 5]);
            
            const cx = hoveredTower.x * TILE_SIZE + TILE_SIZE/2;
            const cy = hoveredTower.y * TILE_SIZE + TILE_SIZE/2;
            
            ctx.beginPath();
            ctx.arc(cx, cy, hoveredTower.range, 0, Math.PI * 2);
            ctx.stroke();

            // Min Range for Hover
            if (hoveredTower.minRange > 0) {
                ctx.strokeStyle = '#ff3d00'; // Orange/Red for dead zone
                ctx.beginPath();
                ctx.arc(cx, cy, hoveredTower.minRange, 0, Math.PI * 2);
                ctx.stroke();
            }

            ctx.restore();
        }
    }

    // 2. Build Mode Ghost
    if (shopSelection && state.hoverGridX >= 0 && state.hoverGridX < GRID_W && state.hoverGridY >= 0 && state.hoverGridY < GRID_H) {
        const hx = state.hoverGridX;
        const hy = state.hoverGridY;
        const typeData = TOWER_TYPES[shopSelection];
        const cx = hx * TILE_SIZE + TILE_SIZE/2;
        const cy = hy * TILE_SIZE + TILE_SIZE/2;
        
        // Check validity
        const existing = state.towers.find(t => t.x === hx && t.y === hy);
        const onPath = isPath(hx, hy);
        const valid = !existing && !onPath;
        
        ctx.save();
        // Range Circle
        ctx.beginPath();
        ctx.arc(cx, cy, typeData.range, 0, Math.PI * 2); 
        ctx.fillStyle = valid ? 'rgba(0, 255, 0, 0.1)' : 'rgba(255, 0, 0, 0.1)';
        ctx.fill();
        ctx.strokeStyle = valid ? 'rgba(0, 255, 0, 0.5)' : 'rgba(255, 0, 0, 0.5)';
        ctx.lineWidth = 1;
        ctx.stroke();
        
        // Min Range for Ghost
        if (typeData.minRange > 0) {
             ctx.beginPath();
             ctx.arc(cx, cy, typeData.minRange, 0, Math.PI * 2);
             ctx.strokeStyle = '#ff3d00';
             ctx.setLineDash([5, 5]);
             ctx.stroke();
             ctx.setLineDash([]);
        }
        
        // Ghost Body
        ctx.translate(cx, cy);
        ctx.globalAlpha = 0.5;
        
        const renderer = TOWER_RENDERERS[shopSelection];
        if (renderer) {
            renderer(ctx, valid ? typeData.color : '#ff0000', 0);
        } else {
            ctx.fillStyle = valid ? typeData.color : '#ff0000';
            ctx.fillRect(-12, -12, 24, 24);
        }
        
        ctx.restore();
    }

    state.enemies.forEach(e => e.draw());
    state.projectiles.forEach(p => p.draw());
    state.particles.forEach(p => p.draw());

    // Check Wave End
    if (state.isWaveActive && !state.spawning && state.enemies.length === 0) {
         state.isWaveActive = false;
         state.wave++;
         if (state.wave > 10) {
             // Victory
             state.gameOver = true;
             
             // Meta Reward
             const reward = state.wave * 10 + 100; // Bonus for win
             meta.credits += reward;
             saveMeta();

             document.getElementById('game-over-title').textContent = "ПОБЕДА!";
             document.getElementById('game-over-message').textContent = `Вы победили Босса! Получено ${reward} кредитов.`;
             document.getElementById('game-over-screen').classList.remove('hidden');
         } else {
            const btn = document.getElementById('start-wave-btn');
            btn.disabled = false;
            btn.innerHTML = `<span class="material-icons">play_arrow</span> ВОЛНА ${state.wave}`;
            updateUI();
         }
    }

    requestAnimationFrame(gameLoop);
}

function endGame() {
    state.gameOver = true;
    
    // Meta Reward
    const reward = (state.wave - 1) * 10;
    meta.credits += reward;
    saveMeta();

    document.getElementById('game-over-screen').classList.remove('hidden');
    document.getElementById('game-over-title').textContent = "ПОРАЖЕНИЕ";
    document.getElementById('game-over-message').textContent = `Вы дошли до ${state.wave} волны. Получено ${reward} кредитов.`;
}

// Start
initGame();
loadMeta(); // Load on start
