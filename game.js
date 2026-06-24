// Core Game Engine for Mario Birthday Game (HTML5 Multi-Level Edition)

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const confettiCanvas = document.getElementById('confettiCanvas');
const cCtx = confettiCanvas.getContext('2d');

// Game constants
const GRAVITY = 0.6;
const FRICTION = 0.85;
const LEVEL_WIDTH = 3600; // Total length of the side-scroller
const GROUND_Y = 420;

// Game State
let gameState = 'START_SCREEN';
let score = 0;
let lives = 5;
let invulnerableFrames = 0;
let friendName = 'Doğum Günü Kahramanı';
let customAvatarImg = null;
let currentLevel = 1;
let levelBannerTimer = 0;
let flagPoleReached = false;

// Camera
const camera = {
    x: 0,
    y: 0,
    width: canvas.width,
    height: canvas.height
};

// Controls
const keys = {
    right: false,
    left: false,
    up: false,
    shoot: false
};

// File Upload Avatar Preview Handler
const avatarInput = document.getElementById('avatar-input');
const avatarPreview = document.getElementById('avatar-preview');
const uploadStatus = document.getElementById('upload-status');

avatarInput.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(event) {
            const img = new Image();
            img.onload = function() {
                customAvatarImg = img;
                avatarPreview.src = event.target.result;
                avatarPreview.style.display = 'block';
                uploadStatus.innerText = 'Fotoğraf Yüklendi! ✅';
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    }
});

// Setup Mobile Touch Controls
const btnLeft = document.getElementById('btn-left');
const btnRight = document.getElementById('btn-right');
const btnJump = document.getElementById('btn-jump');

btnLeft.addEventListener('touchstart', (e) => { e.preventDefault(); keys.left = true; });
btnLeft.addEventListener('touchend', (e) => { e.preventDefault(); keys.left = false; });
btnLeft.addEventListener('mousedown', () => { keys.left = true; });
btnLeft.addEventListener('mouseup', () => { keys.left = false; });

btnRight.addEventListener('touchstart', (e) => { e.preventDefault(); keys.right = true; });
btnRight.addEventListener('touchend', (e) => { e.preventDefault(); keys.right = false; });
btnRight.addEventListener('mousedown', () => { keys.right = true; });
btnRight.addEventListener('mouseup', () => { keys.right = false; });

btnJump.addEventListener('touchstart', (e) => { e.preventDefault(); keys.up = true; });
btnJump.addEventListener('touchend', (e) => { e.preventDefault(); keys.up = false; });
btnJump.addEventListener('mousedown', () => { keys.up = true; });
btnJump.addEventListener('mouseup', () => { keys.up = false; });

// Keyboard Listeners
window.addEventListener('keydown', (e) => {
    if (gameState !== 'PLAYING') return;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') {
        keys.up = true;
        e.preventDefault();
    }
    if (e.key === 'z' || e.key === 'Z' || e.key === 'x' || e.key === 'X' || e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        keys.shoot = true;
    }
});

window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') keys.up = false;
    if (e.key === 'z' || e.key === 'Z' || e.key === 'x' || e.key === 'X' || e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        keys.shoot = false;
    }
});

// Resize confetti canvas
function resizeConfetti() {
    confettiCanvas.width = canvas.offsetWidth;
    confettiCanvas.height = canvas.offsetHeight;
}
window.addEventListener('resize', resizeConfetti);

// -------------------------------------------------------------
// GAME CLASSES
// -------------------------------------------------------------

class Player {
    constructor() {
        this.reset();
    }

    reset() {
        this.x = 100;
        this.y = GROUND_Y - 80;
        this.width = 36;
        this.height = 54; 
        this.vx = 0;
        this.vy = 0;
        this.grounded = false;
        this.runCycle = 0;
        this.facingRight = true;
        this.dead = false;
        this.isBig = false;
        this.shootCooldown = 0;
    }

    update() {
        if (this.dead) return;

        // Size adjustment
        this.height = this.isBig ? 68 : 54;
        this.width = this.isBig ? 40 : 32;

        // Horizontal Movement
        if (keys.right) {
            this.vx += 0.8;
            this.facingRight = true;
            this.runCycle += 0.2;
        } else if (keys.left) {
            this.vx -= 0.8;
            this.facingRight = false;
            this.runCycle += 0.2;
        } else {
            this.vx *= FRICTION;
            this.runCycle = 0;
        }

        // Jump
        if (keys.up && this.grounded) {
            this.vy = -13.5;
            this.grounded = false;
            if (window.audioManager) window.audioManager.playJump();
        }

        // Shooting
        if (this.shootCooldown > 0) this.shootCooldown--;
        if (keys.shoot && this.shootCooldown === 0) {
            this.shootCooldown = 15;
            pProjectiles.push(new PlayerProjectile(
                this.x + (this.facingRight ? this.width : 0),
                this.y + this.height / 2,
                this.facingRight ? 8 : -8
            ));
            if (window.audioManager) window.audioManager.playShoot();
        }

        // Speed Limits
        const maxSpeed = 5.5;
        if (this.vx > maxSpeed) this.vx = maxSpeed;
        if (this.vx < -maxSpeed) this.vx = -maxSpeed;

        // Gravity
        this.vy += GRAVITY;

        // Apply velocities (done in two steps for correct collisions)
        this.x += this.vx;
        this.x = Math.max(0, Math.min(LEVEL_WIDTH - this.width, this.x));
        resolveBlockCollisionsHorizontal(this);

        this.y += this.vy;
        resolveBlockCollisionsVertical(this);

        // Pit Death
        if (this.y > canvas.height + 100) {
            this.die();
        }
    }

    die() {
        this.dead = true;
        lives--;
        updateHUD();
        if (window.audioManager) window.audioManager.playHurt();

        if (lives <= 0) {
            gameOver();
        } else {
            // Respawn
            setTimeout(() => {
                this.reset();
                invulnerableFrames = 90; // 1.5 seconds flash
            }, 800);
        }
    }

    draw() {
        if (this.dead) return;

        // Invulnerability blinking
        if (invulnerableFrames > 0) {
            if (Math.floor(invulnerableFrames / 5) % 2 === 0) return;
        }

        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        
        if (!this.facingRight) {
            ctx.scale(-1, 1);
        }

        // --- DRAW BODY (Mario Style Overalls) ---
        // Legs / Feet
        ctx.fillStyle = '#0f172a'; // Dark shoes
        const legOffset = Math.sin(this.runCycle) * 6;
        if (!this.grounded) {
            // Jumping legs
            ctx.fillRect(-15, 10, 10, 8);
            ctx.fillRect(5, 5, 10, 8);
        } else if (Math.abs(this.vx) > 0.2) {
            // Running feet animation
            ctx.fillRect(-14 + legOffset, 12, 10, 8);
            ctx.fillRect(4 - legOffset, 12, 10, 8);
        } else {
            // Idle feet
            ctx.fillRect(-14, 12, 9, 8);
            ctx.fillRect(5, 12, 9, 8);
        }

        // Body / Torso (Blue overalls over red shirt)
        ctx.fillStyle = '#c00000'; // Red sleeves/shirt
        ctx.fillRect(-12, -10, 24, 15); // Shirt base
        ctx.fillRect(-16, -10, 6, 12); // Left arm
        ctx.fillRect(10, -10, 6, 12); // Right arm
        ctx.fillStyle = '#ffffff'; // White gloves
        ctx.beginPath();
        ctx.arc(-13, 5, 4, 0, Math.PI * 2);
        ctx.arc(13, 5, 4, 0, Math.PI * 2);
        ctx.fill();

        // Overalls
        ctx.fillStyle = '#2e86de'; // Blue overalls
        ctx.fillRect(-10, -3, 20, 15);
        // Straps
        ctx.fillRect(-9, -10, 4, 7);
        ctx.fillRect(5, -10, 4, 7);
        // Yellow buttons
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(-7, -1, 2, 0, Math.PI * 2);
        ctx.arc(7, -1, 2, 0, Math.PI * 2);
        ctx.fill();

        // --- DRAW CUSTOM HEAD ---
        const headRadius = this.isBig ? 18 : 15;
        const headY = this.isBig ? -25 : -20;

        ctx.restore(); // Restore orientation scaling so head text/image is not mirrored
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);

        // Circle clipping for avatar head
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, headY, headRadius, 0, Math.PI * 2);
        ctx.clip();

        if (customAvatarImg) {
            // Draw uploaded image scaled to circle
            ctx.drawImage(customAvatarImg, -headRadius, headY - headRadius, headRadius * 2, headRadius * 2);
        } else {
            // Default Cute green Hijab and Cap sprite
            ctx.fillStyle = '#2e7559'; // Green Hijab color
            ctx.beginPath();
            ctx.arc(0, headY, headRadius + 1, 0, Math.PI * 2);
            ctx.fill();
            
            // Neck/Chest hijab cover
            ctx.fillRect(-12, headY + 5, 24, 15);

            // Face oval inside hijab
            ctx.fillStyle = '#ffd2ad'; // Skin tone
            ctx.beginPath();
            ctx.ellipse(0, headY + 1, headRadius - 4, headRadius - 3, 0, 0, Math.PI * 2);
            ctx.fill();

            // Eyes
            ctx.fillStyle = '#4b321a';
            const eyeX = this.facingRight ? 2 : -2;
            ctx.beginPath();
            ctx.arc(-3 + eyeX, headY - 1, 2, 0, Math.PI * 2);
            ctx.arc(3 + eyeX, headY - 1, 2, 0, Math.PI * 2);
            ctx.fill();

            // Smile
            ctx.strokeStyle = '#d63031';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(eyeX, headY + 3, 4, 0, Math.PI);
            ctx.stroke();

            // Red Cap
            ctx.fillStyle = '#d63031';
            ctx.beginPath();
            ctx.arc(0, headY - 5, headRadius - 1, Math.PI, 0);
            ctx.fill();
            // Cap brim
            ctx.fillRect(this.facingRight ? -4 : -headRadius, headY - 7, headRadius * 1.4, 3);
            
            // White logo circle
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(0, headY - 8, 4, 0, Math.PI * 2);
            ctx.fill();
            
            // M letter
            ctx.fillStyle = '#d63031';
            ctx.font = 'bold 6px monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('M', 0, headY - 8);
        }
        ctx.restore(); // remove circle clipping

        // Outer border for head circle
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, headY, headRadius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
    }
}

// -------------------------------------------------------------
// BLOCK, COIN, MUSHROOM, PROJECTILE CLASSES
// -------------------------------------------------------------

class Block {
    constructor(x, y, width, height, type = 'normal') {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.type = type; // 'normal', 'brick', 'question', 'pipe'
        this.hasItem = type === 'question';
        this.bumpY = 0;
        this.bumpTimer = 0;
    }

    bump() {
        if (this.bumpTimer === 0) {
            this.bumpTimer = 10;
            if (this.type === 'question' && this.hasItem) {
                this.hasItem = false;
                score += 200;
                updateHUD();
                
                // 40% chance of spawning mushroom, 60% gold coin
                if (Math.random() < 0.4) {
                    mushrooms.push(new SuperMushroom(this.x + this.width / 2, this.y));
                    if (window.audioManager) window.audioManager.playGrow();
                } else {
                    if (window.audioManager) window.audioManager.playCoin();
                    particles.push(new CoinParticle(this.x + this.width / 2, this.y));
                }
            }
        }
    }

    update() {
        if (this.bumpTimer > 0) {
            this.bumpY = -Math.sin((this.bumpTimer / 10) * Math.PI) * 8;
            this.bumpTimer--;
        } else {
            this.bumpY = 0;
        }
    }

    draw() {
        ctx.save();
        ctx.translate(0, this.bumpY);

        if (this.type === 'brick') {
            // Neon red style brick
            ctx.fillStyle = '#b33939';
            ctx.fillRect(this.x, this.y, this.width, this.height);
            ctx.strokeStyle = '#ff5252';
            ctx.lineWidth = 2;
            ctx.strokeRect(this.x, this.y, this.width, this.height);
            
            // Lines
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
            ctx.beginPath();
            ctx.moveTo(this.x, this.y + this.height/2); ctx.lineTo(this.x + this.width, this.y + this.height/2);
            ctx.moveTo(this.x + this.width/3, this.y); ctx.lineTo(this.x + this.width/3, this.y + this.height/2);
            ctx.moveTo(this.x + 2*this.width/3, this.y + this.height/2); ctx.lineTo(this.x + 2*this.width/3, this.y + this.height);
            ctx.stroke();

        } else if (this.type === 'question') {
            // Glowing golden block
            ctx.fillStyle = this.hasItem ? '#f1c40f' : '#7f8c8d';
            ctx.fillRect(this.x, this.y, this.width, this.height);
            ctx.strokeStyle = this.hasItem ? '#f39c12' : '#7f8c8d';
            ctx.lineWidth = 3;
            ctx.strokeRect(this.x, this.y, this.width, this.height);

            ctx.fillStyle = 'white';
            ctx.font = '20px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(this.hasItem ? '?' : '•', this.x + this.width/2, this.y + this.height/2);

        } else if (this.type === 'pipe') {
            ctx.fillStyle = '#2ecc71';
            ctx.fillRect(this.x, this.y, this.width, this.height);
            ctx.strokeStyle = '#27ae60';
            ctx.lineWidth = 3;
            ctx.strokeRect(this.x, this.y, this.width, this.height);
            // Pipe lip
            ctx.fillRect(this.x - 4, this.y, this.width + 8, 20);
            ctx.strokeRect(this.x - 4, this.y, this.width + 8, 20);
            
        } else {
            // Ground tiles
            ctx.fillStyle = '#2d1a47';
            ctx.fillRect(this.x, this.y, this.width, this.height);
            ctx.fillStyle = '#5c2d91';
            ctx.fillRect(this.x, this.y, this.width, 8);
            ctx.strokeStyle = '#41226e';
            ctx.lineWidth = 1;
            ctx.strokeRect(this.x, this.y, this.width, this.height);
        }

        ctx.restore();
    }
}

class SuperMushroom {
    constructor(x, y) {
        this.x = x - 16;
        this.y = y - 32;
        this.width = 32;
        this.height = 32;
        this.vx = 2.0;
        this.vy = 0;
        this.active = true;
    }

    update() {
        if (!this.active) return;
        this.vy += GRAVITY;
        this.x += this.vx;

        // Horizonal blocks collision
        for (let b of blocks) {
            if (this.x < b.x + b.width && this.x + this.width > b.x &&
                this.y < b.y + b.height && this.y + this.height > b.y) {
                if (this.vx > 0) {
                    this.x = b.x - this.width;
                } else {
                    this.x = b.x + b.width;
                }
                this.vx = -this.vx;
            }
        }

        this.y += this.vy;

        // Vertical blocks collision
        for (let b of blocks) {
            if (this.x < b.x + b.width && this.x + this.width > b.x &&
                this.y < b.y + b.height && this.y + this.height > b.y) {
                if (this.vy > 0) {
                    this.y = b.y - this.height;
                    this.vy = 0;
                }
            }
        }

        // Ground check
        if (this.y + this.height > GROUND_Y) {
            this.y = GROUND_Y - this.height;
            this.vy = 0;
        }
    }

    draw() {
        if (!this.active) return;
        ctx.save();
        // Red cap with white spots
        ctx.fillStyle = '#ff4757';
        ctx.beginPath();
        ctx.ellipse(this.x + 16, this.y + 10, 16, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(this.x + 8, this.y + 6, 2.5, 0, Math.PI * 2);
        ctx.arc(this.x + 24, this.y + 6, 2.5, 0, Math.PI * 2);
        ctx.arc(this.x + 16, this.y + 12, 3, 0, Math.PI * 2);
        ctx.fill();

        // Beige stem
        ctx.fillStyle = '#ffeaa7';
        ctx.fillRect(this.x + 8, this.y + 18, 16, 14);
        ctx.restore();
    }
}

class Coin {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 24;
        this.height = 24;
        this.bobOffset = Math.random() * Math.PI * 2;
        this.collected = false;
    }

    draw() {
        if (this.collected) return;
        const bob = Math.sin(Date.now() / 150 + this.bobOffset) * 4;

        ctx.save();
        ctx.translate(this.x + this.width/2, this.y + this.height/2 + bob);
        ctx.fillStyle = '#f1c40f';
        ctx.beginPath();
        ctx.ellipse(0, 0, 8, 11, 0, 0, Math.PI*2);
        ctx.fill();
        ctx.fillStyle = '#f39c12';
        ctx.beginPath();
        ctx.ellipse(0, 0, 5, 8, 0, 0, Math.PI*2);
        ctx.fill();
        ctx.restore();
    }

    collect() {
        this.collected = true;
        score += 100;
        updateHUD();
        if (window.audioManager) window.audioManager.playCoin();
        for(let i=0; i<6; i++) {
            particles.push(new ShinyParticle(this.x + this.width/2, this.y + this.height/2));
        }
    }
}

class PlayerProjectile {
    constructor(x, y, vx) {
        this.x = x;
        this.y = y;
        this.width = 12;
        this.height = 12;
        this.vx = vx;
        this.life = 60;
    }

    update() {
        this.x += this.vx;
        this.life--;
    }

    draw() {
        ctx.save();
        ctx.fillStyle = '#f1c40f'; // Golden coin projectile
        ctx.beginPath();
        ctx.arc(this.x, this.y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

class GraduationCap {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 18;
        this.height = 14;
        this.vx = -3.5;
        this.life = 200;
    }

    update() {
        this.x += this.vx;
        this.life--;
    }

    draw() {
        ctx.save();
        ctx.translate(this.x + this.width/2, this.y + this.height/2);
        
        // Mortarboard cap shape
        ctx.fillStyle = '#1e272e';
        ctx.beginPath();
        ctx.moveTo(-9, 0);
        ctx.lineTo(0, -5);
        ctx.lineTo(9, 0);
        ctx.lineTo(0, 5);
        ctx.closePath();
        ctx.fill();
        
        // Base
        ctx.fillRect(-4, 0, 8, 4);
        
        // Gold tassel
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(6, 6);
        ctx.stroke();
        
        ctx.restore();
    }
}

// -------------------------------------------------------------
// ENEMY CLASSES
// -------------------------------------------------------------

class Enemy {
    constructor(x, y, width, height, hp) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.hp = hp;
        this.maxHp = hp;
        this.vx = -1.5;
        this.vy = 0;
        this.dead = false;
        this.deathTimer = 0;
        this.timer = 0;
    }

    update() {
        if (this.dead) {
            this.deathTimer--;
            return;
        }

        this.timer++;
        this.vy += GRAVITY;
        this.x += this.vx;
        this.y += this.vy;

        if (this.y + this.height > GROUND_Y) {
            this.y = GROUND_Y - this.height;
            this.vy = 0;
        }
    }

    draw() {
        // HP Bar rendering under feet (relocated to prevent overlaps)
        if (this.dead) return;
        ctx.save();
        ctx.fillStyle = '#57606f';
        ctx.fillRect(this.x - 4, this.y + this.height + 6, this.width + 8, 4);
        ctx.fillStyle = this.color || '#ff4757';
        const fillW = (this.hp / this.maxHp) * (this.width + 8);
        ctx.fillRect(this.x - 4, this.y + this.height + 6, fillW, 4);
        ctx.restore();
    }

    stomp() {
        this.dead = true;
        this.deathTimer = 25;
        this.vx = 0;
        score += 300;
        updateHUD();
        if (window.audioManager) window.audioManager.playStomp();
        for(let i=0; i<8; i++) {
            particles.push(new ShinyParticle(this.x + this.width/2, this.y + this.height));
        }
    }
}

class Cinpop extends Enemy {
    constructor(x, y) {
        super(x, y, 36, 40, 2);
        this.color = '#ff4757';
    }

    update() {
        super.update();
        if (this.dead) return;

        // Bounce periodically
        if (this.y >= GROUND_Y - this.height && this.timer % 80 === 0) {
            this.vy = -7.5;
        }
    }

    draw() {
        if (this.dead && this.deathTimer <= 0) return;
        super.draw();

        ctx.save();
        ctx.translate(this.x + this.width/2, this.y + this.height/2);
        if (this.dead) ctx.scale(1.3, 0.2);

        // Striped popcorn cup
        ctx.fillStyle = '#ff4757';
        ctx.fillRect(-15, -20, 30, 40);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-9, -20, 6, 40);
        ctx.fillRect(3, -20, 6, 40);

        // Yellow popped corn overflowing
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(-10, -20, 8, 0, Math.PI*2);
        ctx.arc(0, -22, 10, 0, Math.PI*2);
        ctx.arc(10, -20, 8, 0, Math.PI*2);
        ctx.fill();

        // Eyes
        ctx.fillStyle = '#000';
        ctx.fillRect(-7, -4, 3, 6);
        ctx.fillRect(4, -4, 3, 6);
        ctx.restore();
    }
}

class Gulsimalades extends Enemy {
    constructor(x, y) {
        super(x, y, 40, 36, 3);
        this.color = '#9b59b6';
    }

    draw() {
        if (this.dead && this.deathTimer <= 0) return;
        super.draw();

        ctx.save();
        ctx.translate(this.x + this.width/2, this.y + this.height/2);
        if (this.dead) ctx.scale(1.4, 0.15);

        ctx.rotate(Math.sin(this.timer * 0.15) * 0.1);

        // Purple round body
        ctx.fillStyle = '#9b59b6';
        ctx.beginPath();
        ctx.ellipse(0, 4, 18, 13, 0, 0, Math.PI*2);
        ctx.fill();

        // Wishbone horns
        ctx.strokeStyle = '#a8e6cf';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-10, 4);
        ctx.quadraticCurveTo(-18, -12, -8, -18);
        ctx.moveTo(10, 4);
        ctx.quadraticCurveTo(18, -12, 8, -18);
        ctx.stroke();

        // Face
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(-6, -2, 5, 0, Math.PI*2);
        ctx.arc(6, -2, 5, 0, Math.PI*2);
        ctx.fill();
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(-6, -2, 2.5, 0, Math.PI*2);
        ctx.arc(6, -2, 2.5, 0, Math.PI*2);
        ctx.fill();

        ctx.restore();
    }
}

class AliHoca extends Enemy {
    constructor(x, y) {
        super(x, y, 44, 70, 4);
        this.color = '#2ecc71';
        this.vx = -0.5;
        this.shootCooldown = 120;
    }

    update() {
        super.update();
        if (this.dead) return;

        // Shoot graduation cap
        this.shootCooldown--;
        if (this.shootCooldown <= 0) {
            this.shootCooldown = 150 + Math.random() * 60;
            projectiles.push(new GraduationCap(this.x - 10, this.y + 15));
        }
    }

    draw() {
        if (this.dead && this.deathTimer <= 0) return;
        super.draw();

        // Render speech bubble above head
        if (!this.dead) {
            ctx.save();
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#2ecc71';
            ctx.lineWidth = 2;
            
            const bX = this.x + this.width / 2 - 70;
            const bY = this.y - 35;
            
            // Draw rectangle bubble
            ctx.beginPath();
            ctx.rect(bX, bY, 140, 20);
            ctx.fill();
            ctx.stroke();
            
            // Pointer pointing down
            ctx.beginPath();
            ctx.moveTo(this.x + this.width / 2 - 6, bY + 20);
            ctx.lineTo(this.x + this.width / 2 + 6, bY + 20);
            ctx.lineTo(this.x + this.width / 2, bY + 26);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            
            // Text inside bubble
            ctx.fillStyle = '#000';
            ctx.font = 'bold 8px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('ybs mi bilgisayar mühendisliği mi', this.x + this.width / 2, bY + 12);
            ctx.restore();
        }

        ctx.save();
        ctx.translate(this.x + this.width/2, this.y + this.height/2);
        if (this.dead) ctx.scale(1.3, 0.1);

        // Body / suit
        ctx.fillStyle = '#2ecc71';
        ctx.fillRect(-16, 0, 32, 35);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(-10, 0); ctx.lineTo(0, 10); ctx.lineTo(10, 0);
        ctx.fill();

        // Ties
        ctx.fillStyle = '#e74c3c';
        ctx.fillRect(-2, 5, 4, 15);

        // Head
        ctx.fillStyle = '#ffd2ad';
        ctx.beginPath();
        ctx.arc(0, -18, 15, 0, Math.PI*2);
        ctx.fill();

        // Glasses
        ctx.strokeStyle = '#7f8c8d';
        ctx.lineWidth = 2;
        ctx.strokeRect(-10, -22, 8, 8);
        ctx.strokeRect(2, -22, 8, 8);
        ctx.beginPath();
        ctx.moveTo(-2, -18); ctx.lineTo(2, -18);
        ctx.stroke();

        // Eyes
        ctx.fillStyle = '#000';
        ctx.fillRect(-7, -19, 2, 2);
        ctx.fillRect(5, -19, 2, 2);

        // Mustache
        ctx.fillStyle = '#95a5a6';
        ctx.fillRect(-8, -10, 16, 3);

        // Cap
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.moveTo(-12, -33); ctx.lineTo(0, -38); ctx.lineTo(12, -33); ctx.lineTo(0, -28);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
    }
}

// -------------------------------------------------------------
// SHINY PARTICLES
// -------------------------------------------------------------

class ShinyParticle {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 6;
        this.vy = (Math.random() - 0.5) * 6 - 2;
        this.size = Math.random() * 4 + 2;
        this.color = `hsl(${Math.random() * 360}, 100%, 75%)`;
        this.alpha = 1.0;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += 0.1;
        this.alpha -= 0.02;
    }

    draw() {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

class CoinParticle {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.vy = -6;
        this.alpha = 1.0;
    }

    update() {
        this.y += this.vy;
        this.vy += 0.3;
        if (this.vy > 0) this.alpha -= 0.05;
    }

    draw() {
        if (this.alpha <= 0) return;
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.ellipse(this.x, this.y, 8, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

// -------------------------------------------------------------
// GAME STATE MANAGEMENT
// -------------------------------------------------------------

let player;
let blocks = [];
let coins = [];
let enemies = [];
let projectiles = [];
let pProjectiles = []; // Player projectiles
let mushrooms = [];
let particles = [];

function buildLevel(levelNum) {
    blocks = [];
    coins = [];
    enemies = [];
    projectiles = [];
    pProjectiles = [];
    mushrooms = [];
    particles = [];
    flagPoleReached = false;

    // Ground blocks
    let x = 0;
    while (x < LEVEL_WIDTH) {
        // Pits at 600-750, 1600-1750, 2600-2750
        if ((x >= 600 && x < 720) || (x >= 1600 && x < 1720) || (x >= 2600 && x < 2720)) {
            x += 120;
            continue;
        }
        blocks.push(new Block(x, GROUND_Y, 120, canvas.height - GROUND_Y, 'ground'));
        x += 120;
    }

    // Platforms
    const designBlocks = [
        { x: 250, y: GROUND_Y - 140, type: 'brick' },
        { x: 290, y: GROUND_Y - 140, type: 'question' },
        { x: 330, y: GROUND_Y - 140, type: 'brick' },
        { x: 500, y: GROUND_Y - 160, type: 'question' },
        { x: 540, y: GROUND_Y - 160, type: 'question' },

        // Pit 1 Bridge
        { x: 580, y: GROUND_Y - 100, type: 'brick' },
        { x: 640, y: GROUND_Y - 100, type: 'brick' },
        { x: 720, y: GROUND_Y - 100, type: 'brick' },

        { x: 900, y: GROUND_Y - 140, type: 'brick' },
        { x: 940, y: GROUND_Y - 220, type: 'question' },
        { x: 980, y: GROUND_Y - 140, type: 'brick' },

        // Pit 2 Bridge
        { x: 1550, y: GROUND_Y - 90, type: 'brick' },
        { x: 1640, y: GROUND_Y - 150, type: 'brick' },
        { x: 1730, y: GROUND_Y - 150, type: 'brick' },
        { x: 1820, y: GROUND_Y - 90, type: 'brick' },

        { x: 2100, y: GROUND_Y - 160, type: 'question' },
        { x: 2140, y: GROUND_Y - 160, type: 'brick' },
        { x: 2180, y: GROUND_Y - 160, type: 'question' },

        // Pit 3 Bridge
        { x: 2550, y: GROUND_Y - 100, type: 'brick' },
        { x: 2640, y: GROUND_Y - 180, type: 'question' },
        { x: 2730, y: GROUND_Y - 100, type: 'brick' },

        { x: 3000, y: GROUND_Y - 150, type: 'brick' },
        { x: 3040, y: GROUND_Y - 150, type: 'question' },
        { x: 3080, y: GROUND_Y - 150, type: 'brick' }
    ];

    designBlocks.forEach(b => {
        blocks.push(new Block(b.x, b.y, 40, 40, b.type));
    });

    // Coins
    const designCoins = [
        { x: 298, y: GROUND_Y - 180 },
        { x: 508, y: GROUND_Y - 200 },
        { x: 548, y: GROUND_Y - 200 },
        { x: 948, y: GROUND_Y - 260 },
        { x: 2108, y: GROUND_Y - 200 },
        { x: 2188, y: GROUND_Y - 200 },
        { x: 2648, y: GROUND_Y - 220 },
        { x: 3048, y: GROUND_Y - 190 }
    ];

    designCoins.forEach(c => {
        coins.push(new Coin(c.x, c.y));
    });

    // Spawn level-specific enemies
    if (levelNum === 1) {
        enemies.push(new Cinpop(800, GROUND_Y - 40));
        enemies.push(new Cinpop(1800, GROUND_Y - 40));
    } else if (levelNum === 2) {
        enemies.push(new AliHoca(800, GROUND_Y - 70));
        enemies.push(new AliHoca(1800, GROUND_Y - 70));
    } else if (levelNum === 3) {
        enemies.push(new Gulsimalades(800, GROUND_Y - 36));
        enemies.push(new Gulsimalades(1800, GROUND_Y - 36));
    }
}

function loadLevel(levelNum) {
    currentLevel = levelNum;
    levelBannerTimer = 90; // Show banner for 1.5 seconds

    player.reset();
    buildLevel(levelNum);
    updateHUD();
}

function startGame() {
    const inputName = document.getElementById('player-name').value;
    if (inputName.trim()) {
        friendName = inputName;
    }
    
    document.getElementById('start-screen').classList.add('hidden');
    document.getElementById('gameover-screen').classList.add('hidden');
    document.getElementById('win-screen').classList.add('hidden');
    
    score = 0;
    lives = 5;
    player = new Player();
    loadLevel(1);

    gameState = 'PLAYING';

    if (window.audioManager) {
        window.audioManager.stopBGM();
        window.audioManager.startBGM();
    }

    requestAnimationFrame(gameLoop);
}

function restartGame() {
    startGame();
}

function gameOver() {
    gameState = 'GAME_OVER';
    if (window.audioManager) window.audioManager.stopBGM();
    document.getElementById('gameover-score').innerText = score;
    document.getElementById('gameover-screen').classList.remove('hidden');
}

function triggerWin() {
    gameState = 'WIN';
    if (window.audioManager) {
        window.audioManager.stopBGM();
        window.audioManager.playWin();
    }
    document.getElementById('win-friend-name').innerText = friendName;
    document.getElementById('win-score').innerText = score;
    document.getElementById('win-screen').classList.remove('hidden');

    resizeConfetti();
    initConfetti();
    confettiLoop();
}

function updateHUD() {
    document.getElementById('hud-score').innerText = String(score).padStart(5, '0');
    let heartIcons = '';
    for(let i=0; i<lives; i++) heartIcons += '❤️';
    document.getElementById('hud-lives').innerText = heartIcons || '💀';
    
    const targetName = currentLevel === 1 ? 'Yazaki Kulesi' : (currentLevel === 2 ? 'Mısır Kulesi' : 'Nanoclouds Kalesi');
    document.getElementById('hud-target').innerText = `BÖLÜM ${currentLevel}/3 - Hedef: ${targetName}`;
}

// -------------------------------------------------------------
// PHYSICS COLLISION LOGIC
// -------------------------------------------------------------

function resolveBlockCollisionsHorizontal(entity) {
    for (let block of blocks) {
        const dx = (entity.x + entity.width/2) - (block.x + block.width/2);
        const dy = (entity.y + entity.height/2) - (block.y + block.height/2);
        const widthHalfSum = (entity.width + block.width) / 2;
        const heightHalfSum = (entity.height + block.height) / 2;

        if (Math.abs(dx) < widthHalfSum && Math.abs(dy) < heightHalfSum) {
            const overlapX = widthHalfSum - Math.abs(dx);
            if (dx > 0) {
                entity.x += overlapX;
            } else {
                entity.x -= overlapX;
            }
            entity.vx = 0;
            if (entity !== player) {
                entity.vx = -entity.vx;
            }
        }
    }
}

function resolveBlockCollisionsVertical(entity) {
    entity.grounded = false;

    for (let block of blocks) {
        const dx = (entity.x + entity.width/2) - (block.x + block.width/2);
        const dy = (entity.y + entity.height/2) - (block.y + block.height/2);
        const widthHalfSum = (entity.width + block.width) / 2;
        const heightHalfSum = (entity.height + block.height) / 2;

        if (Math.abs(dx) < widthHalfSum && Math.abs(dy) < heightHalfSum) {
            const overlapY = heightHalfSum - Math.abs(dy);
            if (dy > 0) {
                // ceiling collision (head bump)
                entity.y += overlapY;
                entity.vy = 0;
                if (entity === player) {
                    block.bump();
                }
            } else {
                // landing collision
                entity.y -= overlapY;
                entity.vy = 0;
                entity.grounded = true;
            }
        }
    }
}

// -------------------------------------------------------------
// MAIN GAME LOOP
// -------------------------------------------------------------

function gameLoop() {
    if (gameState !== 'PLAYING') return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Update camera to follow player
    camera.x = player.x - canvas.width / 3;
    if (camera.x < 0) camera.x = 0;
    if (camera.x > LEVEL_WIDTH - canvas.width) camera.x = LEVEL_WIDTH - canvas.width;

    // 1. Draw Parallax Background (Stars, silhouetted towers)
    drawParallaxBackground();

    // 2. Draw Level Banner Overlay if loading level
    if (levelBannerTimer > 0) {
        ctx.fillStyle = 'rgba(15, 10, 30, 0.85)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.fillStyle = '#ffd166';
        ctx.font = '24px "Press Start 2P"';
        ctx.textAlign = 'center';
        ctx.fillText(`BÖLÜM ${currentLevel}`, canvas.width/2, canvas.height/2 - 20);
        
        ctx.fillStyle = '#ffffff';
        ctx.font = '12px "Press Start 2P"';
        const target = currentLevel === 1 ? 'Yazaki Kulesi' : (currentLevel === 2 ? 'Mısır Kulesi' : 'Nanoclouds Kalesi');
        ctx.fillText(`HEDEF: ${target}`, canvas.width/2, canvas.height/2 + 30);
        
        levelBannerTimer--;
        requestAnimationFrame(gameLoop);
        return;
    }

    // 3. Update player and game entities
    player.update();
    if (invulnerableFrames > 0) invulnerableFrames--;

    blocks.forEach(b => b.update());

    // Update mushrooms
    mushrooms.forEach((m, mIdx) => {
        m.update();
        // Check player collision
        if (m.active && player.x < m.x + m.width && player.x + player.width > m.x &&
            player.y < m.y + m.height && player.y + player.height > m.y) {
            m.active = false;
            mushrooms.splice(mIdx, 1);
            if (!player.isBig) {
                player.isBig = true;
                player.y -= 14;
            }
            score += 500;
            updateHUD();
            if (window.audioManager) window.audioManager.playGrow();
        }
    });

    // Check coins
    coins.forEach(coin => {
        if (!coin.collected) {
            const dist = Math.hypot((player.x + player.width/2) - (coin.x + 12), (player.y + player.height/2) - (coin.y + 12));
            if (dist < (player.width/2 + 12)) {
                coin.collect();
            }
        }
    });

    // Update player projectiles
    pProjectiles.forEach((pp, pIdx) => {
        pp.update();
        if (pp.life <= 0 || pp.x < camera.x || pp.x > camera.x + canvas.width) {
            pProjectiles.splice(pIdx, 1);
            return;
        }
        
        // Collide with enemies
        enemies.forEach((enemy) => {
            if (!enemy.dead && pp.x < enemy.x + enemy.width && pp.x + pp.width > enemy.x &&
                pp.y < enemy.y + enemy.height && pp.y + pp.height > enemy.y) {
                pProjectiles.splice(pIdx, 1);
                enemy.hp--;
                if (window.audioManager) window.audioManager.playStomp();
                if (enemy.hp <= 0) {
                    enemy.stomp();
                }
            }
        });
    });

    // Update enemy projectiles
    projectiles.forEach((proj, idx) => {
        proj.update();
        if (proj.life <= 0 || proj.x < camera.x - 100) {
            projectiles.splice(idx, 1);
            return;
        }

        // Hit player
        if (invulnerableFrames === 0 && !player.dead) {
            if (proj.x < player.x + player.width &&
                proj.x + proj.width > player.x &&
                proj.y < player.y + player.height &&
                proj.y + proj.height > player.y) {
                projectiles.splice(idx, 1);
                
                // Damage player
                if (player.isBig) {
                    player.isBig = false;
                    invulnerableFrames = 90;
                    if (window.audioManager) window.audioManager.playHurt();
                } else {
                    player.die();
                }
            }
        }
    });

    // Update enemies
    enemies.forEach((enemy) => {
        enemy.update();
        if (enemy.dead) return;

        resolveBlockCollisionsHorizontal(enemy);
        if (enemy.grounded && (enemy.x <= 0 || enemy.x + enemy.width >= LEVEL_WIDTH)) {
            enemy.vx = -enemy.vx;
        }

        // Enemy vs Player collision
        if (!player.dead && invulnerableFrames === 0) {
            if (player.x < enemy.x + enemy.width &&
                player.x + player.width > enemy.x &&
                player.y < enemy.y + enemy.height &&
                player.y + player.height > enemy.y) {
                
                const isStomping = (player.vy > 0 && player.y + player.height - player.vy <= enemy.y + 18);
                if (isStomping) {
                    enemy.hp--;
                    player.vy = -10;
                    if (window.audioManager) window.audioManager.playStomp();
                    if (enemy.hp <= 0) {
                        enemy.stomp();
                    } else {
                        invulnerableFrames = 30; // brief stomp invulnerability
                    }
                } else {
                    if (player.isBig) {
                        player.isBig = false;
                        invulnerableFrames = 90;
                        player.y += 14;
                        if (window.audioManager) window.audioManager.playHurt();
                    } else {
                        player.die();
                    }
                }
            }
        }
    });

    // Particles
    particles.forEach((part, idx) => {
        part.update();
        if (part.alpha <= 0 || part.y > canvas.height + 50) {
            particles.splice(idx, 1);
        }
    });

    // 4. Render Game Objects in Camera view
    ctx.save();
    ctx.translate(-camera.x, -camera.y);

    blocks.forEach(b => b.draw());
    coins.forEach(c => c.draw());
    mushrooms.forEach(m => m.draw());
    pProjectiles.forEach(pp => pp.draw());
    projectiles.forEach(p => p.draw());
    enemies.forEach(e => e.draw());
    particles.forEach(p => p.draw());

    // Draw End Goals based on current level
    if (currentLevel === 1) {
        drawYazakiTower(3200, GROUND_Y);
    } else if (currentLevel === 2) {
        drawEgyptTower(3200, GROUND_Y);
    } else if (currentLevel === 3) {
        drawGoalPortal();
    }

    player.draw();
    ctx.restore();

    // Check level progression / win portal hit
    if (!flagPoleReached && player.x >= 3320) {
        flagPoleReached = true;
        player.vx = 0;
        player.vy = 0;
        
        if (currentLevel === 1) {
            if (window.audioManager) window.audioManager.playCoin();
            loadLevel(2);
        } else if (currentLevel === 2) {
            if (window.audioManager) window.audioManager.playCoin();
            loadLevel(3);
        } else if (currentLevel === 3) {
            triggerWin();
        }
    }

    requestAnimationFrame(gameLoop);
}

// -------------------------------------------------------------
// PARALLAX BACKGROUND AND END GOALS DRAWING
// -------------------------------------------------------------

function drawParallaxBackground() {
    const time = Date.now() / 1000;

    // Dark Sky
    ctx.fillStyle = '#0f0a24';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Parallax stars
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    for (let i = 0; i < 40; i++) {
        const starX = ((i * 113) - camera.x * 0.1) % canvas.width;
        const finalStarX = starX < 0 ? starX + canvas.width : starX;
        const starY = (i * 37) % 250;
        ctx.fillRect(finalStarX, starY, (i % 3 === 0) ? 3 : 1.5, (i % 3 === 0) ? 3 : 1.5);
    }

    // Glowing Retro Birthday Cake sun
    const sunX = 500 - camera.x * 0.08;
    const sunY = 160;
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 70);
    sunGlow.addColorStop(0, '#ff477e');
    sunGlow.addColorStop(0.5, '#ffd166');
    sunGlow.addColorStop(1, 'transparent');
    ctx.fillStyle = sunGlow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 70, 0, Math.PI * 2);
    ctx.fill();

    // City silhouettes
    ctx.fillStyle = 'rgba(28, 15, 48, 0.5)';
    for (let i = 0; i < 15; i++) {
        const width = 120 + ((i * 17) % 60);
        const height = 150 + ((i * 29) % 120);
        const cityX = (i * 240) - camera.x * 0.35;
        const cityY = GROUND_Y - height;

        if (cityX + width > 0 && cityX < canvas.width) {
            ctx.fillRect(cityX, cityY, width, height);

            ctx.fillStyle = 'rgba(255, 209, 102, 0.1)';
            for(let w = 10; w < width - 15; w += 25) {
                for(let h = 15; h < height - 20; h += 30) {
                    ctx.fillRect(cityX + w, cityY + h, 8, 12);
                }
            }
            ctx.fillStyle = 'rgba(28, 15, 48, 0.5)';
        }
    }

    // Clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    for(let i=0; i<8; i++) {
        const cloudX = ((i * 450) + Math.sin(time + i) * 20 - camera.x * 0.2) % (canvas.width + 150) - 100;
        const cloudY = 50 + (i * 20) % 80;
        ctx.beginPath();
        ctx.arc(cloudX, cloudY, 20, 0, Math.PI * 2);
        ctx.arc(cloudX + 15, cloudY - 10, 25, 0, Math.PI * 2);
        ctx.arc(cloudX + 35, cloudY, 20, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawYazakiTower(x, y) {
    ctx.save();
    // Office Tower
    ctx.fillStyle = '#b2bec3';
    ctx.fillRect(x, y - 180, 80, 180);
    ctx.strokeStyle = '#636e72';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y - 180, 80, 180);
    
    // Windows
    ctx.fillStyle = '#0984e3';
    for (let wx = x + 10; wx < x + 70; wx += 20) {
        for (let wy = y - 170; wy < y - 10; wy += 30) {
            ctx.fillRect(wx, wy, 12, 20);
        }
    }
    
    // Logo sign
    ctx.fillStyle = '#ff7675';
    ctx.fillRect(x - 10, y - 210, 100, 30);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 10, y - 210, 100, 30);
    
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('YAZAKI', x + 40, y - 192);
    ctx.restore();
}

function drawEgyptTower(x, y) {
    ctx.save();
    // Base platform
    ctx.fillStyle = '#ffeaa7';
    ctx.fillRect(x - 20, y - 20, 80, 20);
    ctx.strokeRect(x - 20, y - 20, 80, 20);
    
    // Tower shaft
    ctx.fillStyle = '#ffec8b';
    ctx.fillRect(x, y - 200, 40, 180);
    ctx.strokeStyle = '#aaa';
    ctx.strokeRect(x, y - 200, 40, 180);
    
    // Lattice criss-cross
    ctx.strokeStyle = '#d35400';
    ctx.lineWidth = 1;
    for (let ly = y - 200; ly < y - 20; ly += 20) {
        ctx.beginPath();
        ctx.moveTo(x, ly); ctx.lineTo(x + 40, ly + 20);
        ctx.moveTo(x + 40, ly); ctx.lineTo(x, ly + 20);
        ctx.stroke();
    }
    
    // Top observation deck
    ctx.fillStyle = '#e67e22';
    ctx.beginPath();
    ctx.ellipse(x + 20, y - 205, 30, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    ctx.fillStyle = '#2f3542';
    ctx.fillRect(x - 5, y - 210, 50, 6);
    
    // Antenna
    ctx.strokeStyle = '#333';
    ctx.beginPath();
    ctx.moveTo(x + 20, y - 215);
    ctx.lineTo(x + 20, y - 240);
    ctx.stroke();
    
    ctx.fillStyle = '#ff5252';
    ctx.beginPath();
    ctx.arc(x + 20, y - 240, 4, 0, Math.PI * 2);
    ctx.fill();
    
    // Text label
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('MISIR', x + 20, y - 10);
    ctx.restore();
}

function drawGoalPortal() {
    const portalX = 3200;
    const portalY = GROUND_Y - 120;
    const time = Date.now() / 200;

    // Draw Nanoclouds Castle
    ctx.save();
    ctx.fillStyle = '#7f8c8d';
    ctx.fillRect(portalX, GROUND_Y - 120, 180, 120);
    
    // Bricks lines
    ctx.strokeStyle = '#5f6f81';
    ctx.lineWidth = 1.5;
    for (let cy = GROUND_Y - 120; cy < GROUND_Y; cy += 20) {
        ctx.beginPath();
        ctx.moveTo(portalX, cy); ctx.lineTo(portalX + 180, cy);
        ctx.stroke();
    }
    // battlements
    for (let cx = portalX; cx < portalX + 180; cx += 36) {
        ctx.fillStyle = '#7f8c8d';
        ctx.fillRect(cx, GROUND_Y - 135, 18, 15);
        ctx.strokeRect(cx, GROUND_Y - 135, 18, 15);
    }
    
    // Left Tower
    ctx.fillStyle = '#636e72';
    ctx.fillRect(portalX - 25, GROUND_Y - 160, 35, 160);
    ctx.fillStyle = '#ff7675'; // Roof
    ctx.beginPath();
    ctx.moveTo(portalX - 30, GROUND_Y - 160);
    ctx.lineTo(portalX - 7, GROUND_Y - 200);
    ctx.lineTo(portalX + 15, GROUND_Y - 160);
    ctx.closePath();
    ctx.fill();
    
    // Right Tower
    ctx.fillStyle = '#636e72';
    ctx.fillRect(portalX + 170, GROUND_Y - 160, 35, 160);
    ctx.fillStyle = '#ff7675'; // Roof
    ctx.beginPath();
    ctx.moveTo(portalX + 165, GROUND_Y - 160);
    ctx.lineTo(portalX + 187, GROUND_Y - 200);
    ctx.lineTo(portalX + 210, GROUND_Y - 160);
    ctx.closePath();
    ctx.fill();
    
    // Arched Gate
    ctx.fillStyle = '#2f3542';
    ctx.fillRect(portalX + 60, GROUND_Y - 70, 60, 70);
    
    // Banner: "NANOCLOUDS"
    ctx.fillStyle = '#2980b9';
    ctx.fillRect(portalX + 20, GROUND_Y - 110, 140, 25);
    ctx.strokeStyle = '#ffffff';
    ctx.strokeRect(portalX + 20, GROUND_Y - 110, 140, 25);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('NANOCLOUDS', portalX + 90, GROUND_Y - 94);
    ctx.restore();

    // Draw Princess Gülşimal standing in front of gate
    const gX = portalX + 130;
    const gY = GROUND_Y - 56;

    ctx.save();
    // Dress (Blue overalls/dress)
    ctx.fillStyle = '#2980b9';
    ctx.beginPath();
    ctx.moveTo(gX + 18, gY + 18);
    ctx.lineTo(gX + 6, gY + 56);
    ctx.lineTo(gX + 30, gY + 56);
    ctx.closePath();
    ctx.fill();

    // Belt
    ctx.strokeStyle = '#f1c40f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gX + 10, gY + 36);
    ctx.lineTo(gX + 26, gY + 36);
    ctx.stroke();

    // Green Hijab
    ctx.fillStyle = '#2e7559';
    ctx.beginPath();
    ctx.ellipse(gX + 18, gY + 14, 12, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(gX + 8, gY + 18, 20, 8); // Neck part

    // Face
    ctx.fillStyle = '#ffd2ad';
    ctx.beginPath();
    ctx.ellipse(gX + 18, gY + 13, 8, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(gX + 14, gY + 12, 1.5, 0, Math.PI * 2);
    ctx.arc(gX + 22, gY + 12, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Tiara
    ctx.fillStyle = '#f1c40f';
    ctx.beginPath();
    ctx.moveTo(gX + 12, gY + 4);
    ctx.lineTo(gX + 14, gY + 0);
    ctx.lineTo(gX + 18, gY + 3);
    ctx.lineTo(gX + 22, gY + 0);
    ctx.lineTo(gX + 24, gY + 4);
    ctx.closePath();
    ctx.fill();

    // Birthday Cake
    ctx.strokeStyle = '#dcdde1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(gX + 4, gY + 38);
    ctx.lineTo(gX + 32, gY + 38);
    ctx.stroke();
    
    ctx.fillStyle = '#ff79cd'; // Pink icing
    ctx.fillRect(gX + 8, gY + 28, 20, 10);
    ctx.strokeStyle = '#c23616';
    ctx.strokeRect(gX + 8, gY + 28, 20, 10);
    
    // Candle & Flickering Flame
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gX + 18, gY + 28);
    ctx.lineTo(gX + 18, gY + 24);
    ctx.stroke();
    
    const flameOffset = Math.sin(time) * 2;
    ctx.fillStyle = `rgb(255, ${150 + flameOffset * 30}, 0)`;
    ctx.beginPath();
    ctx.arc(gX + 18, gY + 22, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

// -------------------------------------------------------------
// CONFETTI SYSTEM (FOR WIN SCREEN)
// -------------------------------------------------------------

let confettis = [];

function initConfetti() {
    confettis = [];
    for (let i = 0; i < 150; i++) {
        confettis.push({
            x: Math.random() * confettiCanvas.width,
            y: Math.random() * confettiCanvas.height - confettiCanvas.height,
            r: Math.random() * 6 + 4,
            d: Math.random() * confettiCanvas.height,
            color: `hsl(${Math.random() * 360}, 100%, 60%)`,
            tilt: Math.random() * 10 - 5,
            tiltAngleIncremental: Math.random() * 0.07 + 0.02,
            tiltAngle: 0
        });
    }
}

function confettiLoop() {
    if (gameState !== 'WIN') return;

    cCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);

    confettis.forEach(c => {
        c.tiltAngle += c.tiltAngleIncremental;
        c.y += (Math.cos(c.d) + 3 + c.r / 2) / 2;
        c.x += Math.sin(c.tiltAngle);
        c.tilt = Math.sin(c.tiltAngle - c.r / 2) * 15;

        if (c.y > confettiCanvas.height) {
            c.x = Math.random() * confettiCanvas.width;
            c.y = -20;
            c.tilt = Math.random() * 10 - 5;
        }

        cCtx.save();
        cCtx.strokeStyle = c.color;
        cCtx.lineWidth = c.r;
        cCtx.beginPath();
        cCtx.moveTo(c.x + c.tilt + c.r / 2, c.y);
        cCtx.lineTo(c.x + c.tilt, c.y + c.tilt + c.r / 2);
        cCtx.stroke();
        cCtx.restore();
    });

    requestAnimationFrame(confettiLoop);
}
