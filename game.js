/**
 * Dodge Game - Advanced Skillshot Training Game
 * 
 * A professional implementation of a dodge game with particle effects,
 * animations, and advanced graphics. Built with clean architecture principles.
 * 
 * @author CS Student
 * @version 2.0
 */

// ============================================================================
// CONFIGURATION CONSTANTS
// ============================================================================

/**
 * Game configuration constants
 * All game parameters are centralized here for easy adjustment
 */
const GameConfig = {
    // Canvas dimensions
    CANVAS_WIDTH: 1200,
    CANVAS_HEIGHT: 900,
    
    // Player settings
    PLAYER_SIZE: 28,
    PLAYER_SPEED: 6.5,
    PLAYER_COLOR: '#4ecdc4',
    PLAYER_TRAIL_LENGTH: 8,
    
    // Projectile settings
    PROJECTILE_SIZE: 14,
    PROJECTILE_SPEED: 4.0,
    PROJECTILE_COLORS: [
        '#ff6b6b', '#4ecdc4', '#ffe66d', '#a8e6cf', 
        '#ff8b94', '#95e1d3', '#ffa07a', '#98d8c8'
    ],
    
    // Game mechanics
    INITIAL_HEALTH: 100,
    DAMAGE_PER_HIT: 10,
    SCORE_PER_SECOND: 10,
    
    // Difficulty progression
    INITIAL_SPAWN_RATE: 2000,      // milliseconds
    MIN_SPAWN_RATE: 400,           // milliseconds
    DIFFICULTY_MULTIPLIER: 0.97,   // Lower = harder (smoother progression)
    PROJECTILE_SPEED_INCREASE: 0.002, // Speed increase per second
    MAX_PROJECTILE_SPEED: 7.0,     // Maximum projectile speed
    SPAWN_MULTIPLIER_INTERVAL: 5,  // Seconds between difficulty increases
    
    // Visual effects
    SCREEN_SHAKE_INTENSITY: 12,
    SCREEN_SHAKE_DURATION: 0.3,    // seconds
    HIT_FLASH_DURATION: 0.2,       // seconds
    
    // Particle system
    EXPLOSION_PARTICLE_COUNT: 20,
    TRAIL_PARTICLE_CHANCE: 0.3,
    HIT_EFFECT_PARTICLE_COUNT: 20
};

// ============================================================================
// ENUMS AND CONSTANTS
// ============================================================================

/**
 * Game state enumeration
 */
const GameState = {
    MENU: 'menu',
    PLAYING: 'playing',
    PAUSED: 'paused',
    GAME_OVER: 'game_over'
};

/**
 * Spawn side enumeration for projectiles
 */
const SpawnSide = {
    TOP: 0,
    RIGHT: 1,
    BOTTOM: 2,
    LEFT: 3
};

// ============================================================================
// PARTICLE SYSTEM
// ============================================================================

/**
 * Represents a single particle in the particle system
 * Handles individual particle physics and rendering
 */
class Particle {
    /**
     * Creates a new particle
     * @param {number} x - Initial x position
     * @param {number} y - Initial y position
     * @param {string} color - Particle color (hex format)
     * @param {Object} velocity - Velocity vector {x, y}
     * @param {number} life - Lifetime in frames
     * @param {number} size - Particle size in pixels
     */
    constructor(x, y, color, velocity, life, size = 3) {
        this.position = { x, y };
        this.velocity = { ...velocity };
        this.color = color;
        this.life = life;
        this.maxLife = life;
        this.size = size;
        this.alpha = 1.0;
    }

    /**
     * Updates particle position and physics
     * @returns {boolean} True if particle is still alive
     */
    update() {
        // Apply velocity
        this.position.x += this.velocity.x;
        this.position.y += this.velocity.y;
        
        // Apply friction
        this.velocity.x *= 0.98;
        this.velocity.y *= 0.98;
        
        // Update lifetime
        this.life--;
        this.alpha = Math.max(0, this.life / this.maxLife);
        
        return this.life > 0;
    }

    /**
     * Renders the particle on the canvas
     * @param {CanvasRenderingContext2D} ctx - Canvas rendering context
     */
    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        
        ctx.beginPath();
        ctx.arc(this.position.x, this.position.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    }
}

/**
 * Manages all particle effects in the game
 * Provides static methods for creating different particle effects
 */
class ParticleManager {
    /**
     * Creates an explosion effect at the specified position
     * @param {number} x - X coordinate
     * @param {number} y - Y coordinate
     * @param {string} color - Explosion color
     * @param {number} count - Number of particles
     * @param {Array<Particle>} particleArray - Array to add particles to
     */
    static createExplosion(x, y, color, count, particleArray) {
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
            const speed = 2 + Math.random() * 3;
            const velocity = {
                x: Math.cos(angle) * speed,
                y: Math.sin(angle) * speed
            };
            
            particleArray.push(new Particle(
                x, y, color, velocity,
                30 + Math.random() * 20,
                2 + Math.random() * 3
            ));
        }
    }

    /**
     * Creates a trail particle effect
     * @param {number} x - X coordinate
     * @param {number} y - Y coordinate
     * @param {string} color - Trail color
     * @param {Array<Particle>} particleArray - Array to add particles to
     */
    static createTrail(x, y, color, particleArray) {
        if (Math.random() > (1 - GameConfig.TRAIL_PARTICLE_CHANCE)) {
            const velocity = {
                x: (Math.random() - 0.5) * 0.5,
                y: (Math.random() - 0.5) * 0.5
            };
            
            particleArray.push(new Particle(
                x, y, color, velocity, 15, 2
            ));
        }
    }

    /**
     * Creates a hit effect when player takes damage
     * @param {number} x - X coordinate
     * @param {number} y - Y coordinate
     * @param {Array<Particle>} particleArray - Array to add particles to
     */
    static createHitEffect(x, y, particleArray) {
        for (let i = 0; i < GameConfig.HIT_EFFECT_PARTICLE_COUNT; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 1 + Math.random() * 2;
            const velocity = {
                x: Math.cos(angle) * speed,
                y: Math.sin(angle) * speed
            };
            
            particleArray.push(new Particle(
                x, y, '#ff6b6b', velocity, 20, 3
            ));
        }
    }
}

// ============================================================================
// GAME ENTITIES
// ============================================================================

/**
 * Represents the player character
 * Handles movement, rendering, and collision bounds
 */
class Player {
    /**
     * Creates a new player instance
     * @param {number} x - Initial x position
     * @param {number} y - Initial y position
     */
    constructor(x, y) {
        this.position = { x, y };
        this.size = GameConfig.PLAYER_SIZE;
        this.speed = GameConfig.PLAYER_SPEED;
        this.color = GameConfig.PLAYER_COLOR;
        this.trail = [];
        this.rotation = 0;
        this.pulsePhase = 0;
        this.shieldAlpha = 0;
    }

    /**
     * Updates player state based on input
     * @param {Object} inputState - Current input state {keys: Object, mouse: Object}
     * @param {number} canvasWidth - Canvas width for boundary checking
     * @param {number} canvasHeight - Canvas height for boundary checking
     */
    update(inputState, canvasWidth, canvasHeight) {
        // Calculate movement direction
        let dx = 0;
        let dy = 0;

        const keys = inputState.keys;
        const mouse = inputState.mouse;

        // Mouse movement takes priority if mouse is active
        if (mouse.active && mouse.x !== null && mouse.y !== null) {
            // Calculate direction to mouse
            const deltaX = mouse.x - this.position.x;
            const deltaY = mouse.y - this.position.y;
            const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
            
            // Only move if mouse is far enough away (prevents jittery movement)
            if (distance > 5) {
                // Normalize direction and apply speed
                dx = (deltaX / distance) * this.speed;
                dy = (deltaY / distance) * this.speed;
            }
        } else {
            // Keyboard movement
            if (keys['w'] || keys['ArrowUp']) dy -= this.speed;
            if (keys['s'] || keys['ArrowDown']) dy += this.speed;
            if (keys['a'] || keys['ArrowLeft']) dx -= this.speed;
            if (keys['d'] || keys['ArrowRight']) dx += this.speed;

            // Normalize diagonal movement
            if (dx !== 0 && dy !== 0) {
                dx *= 0.707; // 1/√2
                dy *= 0.707;
            }
        }

        // Update rotation based on movement
        if (dx !== 0 || dy !== 0) {
            this.rotation = Math.atan2(dy, dx);
        }

        // Update position with boundary constraints
        this.position.x = Math.max(
            this.size, 
            Math.min(canvasWidth - this.size, this.position.x + dx)
        );
        this.position.y = Math.max(
            this.size, 
            Math.min(canvasHeight - this.size, this.position.y + dy)
        );

        // Update trail
        this.trail.push({ 
            x: this.position.x, 
            y: this.position.y, 
            alpha: 1.0 
        });
        
        if (this.trail.length > GameConfig.PLAYER_TRAIL_LENGTH) {
            this.trail.shift();
        }
        
        // Fade trail points
        this.trail.forEach(point => point.alpha *= 0.9);

        // Update animations
        this.pulsePhase += 0.1;
        this.shieldAlpha = Math.sin(this.pulsePhase) * 0.3 + 0.2;
    }

    /**
     * Renders the player on the canvas
     * @param {CanvasRenderingContext2D} ctx - Canvas rendering context
     */
    draw(ctx) {
        ctx.save();

        // Draw trail with gradient effect
        this.trail.forEach((point, index) => {
            const alpha = point.alpha * 0.4;
            const size = this.size * 0.4 * (index / this.trail.length);
            
            ctx.globalAlpha = alpha;
            const gradient = ctx.createRadialGradient(
                point.x, point.y, 0, 
                point.x, point.y, size
            );
            gradient.addColorStop(0, this.color);
            gradient.addColorStop(1, 'transparent');
            ctx.fillStyle = gradient;
            
            ctx.beginPath();
            ctx.arc(point.x, point.y, size, 0, Math.PI * 2);
            ctx.fill();
        });

        ctx.globalAlpha = 1.0;

        // Draw shield effect
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 2;
        ctx.globalAlpha = this.shieldAlpha;
        ctx.beginPath();
        ctx.arc(
            this.position.x, 
            this.position.y, 
            this.size + 5, 
            0, 
            Math.PI * 2
        );
        ctx.stroke();
        ctx.globalAlpha = 1.0;

        // Draw player body with rotation
        ctx.translate(this.position.x, this.position.y);
        ctx.rotate(this.rotation);

        // Outer glow
        const glowGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, this.size * 1.5);
        glowGradient.addColorStop(0, this.color);
        glowGradient.addColorStop(0.5, this.color + '80');
        glowGradient.addColorStop(1, 'transparent');
        ctx.fillStyle = glowGradient;
        ctx.beginPath();
        ctx.arc(0, 0, this.size * 1.5, 0, Math.PI * 2);
        ctx.fill();

        // Main body with gradient
        const bodyGradient = ctx.createRadialGradient(
            -this.size * 0.3, -this.size * 0.3, 0, 
            0, 0, this.size
        );
        bodyGradient.addColorStop(0, '#fff');
        bodyGradient.addColorStop(0.5, this.color);
        bodyGradient.addColorStop(1, '#2a8a82');
        ctx.fillStyle = bodyGradient;
        ctx.beginPath();
        ctx.arc(0, 0, this.size, 0, Math.PI * 2);
        ctx.fill();

        // Pulse effect
        const pulseSize = this.size + Math.sin(this.pulsePhase) * 2;
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.arc(0, 0, pulseSize, 0, Math.PI * 2);
        ctx.stroke();

        // Inner highlight
        ctx.globalAlpha = 0.8;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(-this.size * 0.2, -this.size * 0.2, this.size * 0.3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    /**
     * Gets the collision bounds of the player
     * @returns {Object} Bounding rectangle {x, y, width, height}
     */
    getBounds() {
        return {
            x: this.position.x - this.size,
            y: this.position.y - this.size,
            width: this.size * 2,
            height: this.size * 2
        };
    }

    /**
     * Resets player to initial state
     * @param {number} x - New x position
     * @param {number} y - New y position
     */
    reset(x, y) {
        this.position = { x, y };
        this.trail = [];
        this.rotation = 0;
        this.pulsePhase = 0;
    }
}

/**
 * Represents a projectile that chases the player
 * Handles movement, rendering, and collision detection
 */
class Projectile {
    /**
     * Creates a new projectile
     * @param {number} x - Initial x position
     * @param {number} y - Initial y position
     * @param {number} targetX - Target x position
     * @param {number} targetY - Target y position
     */
    constructor(x, y, targetX, targetY) {
        this.position = { x, y };
        this.size = GameConfig.PROJECTILE_SIZE;
        this.speed = GameConfig.PROJECTILE_SPEED;
        
        // Calculate direction vector
        const dx = targetX - x;
        const dy = targetY - y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        // Normalize and scale velocity
        this.velocity = {
            x: (dx / distance) * this.speed,
            y: (dy / distance) * this.speed
        };
        
        // Random color from palette
        this.color = GameConfig.PROJECTILE_COLORS[
            Math.floor(Math.random() * GameConfig.PROJECTILE_COLORS.length)
        ];
        
        this.trail = [];
        this.rotation = Math.atan2(dy, dx);
    }

    /**
     * Updates projectile position and creates trail particles
     * @param {Array<Particle>} particleArray - Array to add trail particles to
     */
    update(particleArray) {
        this.position.x += this.velocity.x;
        this.position.y += this.velocity.y;

        // Update trail
        this.trail.push({ 
            x: this.position.x, 
            y: this.position.y 
        });
        
        if (this.trail.length > 5) {
            this.trail.shift();
        }

        // Create trail particles
        ParticleManager.createTrail(
            this.position.x, 
            this.position.y, 
            this.color, 
            particleArray
        );
    }

    /**
     * Renders the projectile on the canvas
     * @param {CanvasRenderingContext2D} ctx - Canvas rendering context
     */
    draw(ctx) {
        // Draw trail
        if (this.trail.length > 1) {
            ctx.strokeStyle = this.color;
            ctx.lineWidth = 3;
            ctx.globalAlpha = 0.3;
            ctx.beginPath();
            ctx.moveTo(this.trail[0].x, this.trail[0].y);
            
            for (let i = 1; i < this.trail.length; i++) {
                ctx.lineTo(this.trail[i].x, this.trail[i].y);
            }
            ctx.stroke();
        }

        ctx.globalAlpha = 1.0;

        // Draw glow effect
        const glowGradient = ctx.createRadialGradient(
            this.position.x, this.position.y, 0,
            this.position.x, this.position.y, this.size * 2
        );
        glowGradient.addColorStop(0, this.color);
        glowGradient.addColorStop(0.5, this.color + '80');
        glowGradient.addColorStop(1, 'transparent');
        ctx.fillStyle = glowGradient;
        ctx.beginPath();
        ctx.arc(this.position.x, this.position.y, this.size * 2, 0, Math.PI * 2);
        ctx.fill();

        // Draw projectile body
        ctx.save();
        ctx.translate(this.position.x, this.position.y);
        ctx.rotate(this.rotation);

        const bodyGradient = ctx.createRadialGradient(
            -this.size * 0.3, -this.size * 0.3, 0,
            0, 0, this.size
        );
        bodyGradient.addColorStop(0, '#fff');
        bodyGradient.addColorStop(0.5, this.color);
        bodyGradient.addColorStop(1, this.color + 'CC');
        ctx.fillStyle = bodyGradient;
        ctx.beginPath();
        ctx.arc(0, 0, this.size, 0, Math.PI * 2);
        ctx.fill();

        // Inner highlight
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(-this.size * 0.2, -this.size * 0.2, this.size * 0.3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    /**
     * Checks if projectile is off screen
     * @param {number} canvasWidth - Canvas width
     * @param {number} canvasHeight - Canvas height
     * @returns {boolean} True if off screen
     */
    isOffScreen(canvasWidth, canvasHeight) {
        const margin = this.size * 2;
        return this.position.x < -margin || 
               this.position.x > canvasWidth + margin ||
               this.position.y < -margin || 
               this.position.y > canvasHeight + margin;
    }

    /**
     * Gets the collision bounds of the projectile
     * @returns {Object} Bounding rectangle {x, y, width, height}
     */
    getBounds() {
        return {
            x: this.position.x - this.size,
            y: this.position.y - this.size,
            width: this.size * 2,
            height: this.size * 2
        };
    }
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Checks collision between two rectangular bounds
 * @param {Object} rect1 - First rectangle {x, y, width, height}
 * @param {Object} rect2 - Second rectangle {x, y, width, height}
 * @returns {boolean} True if colliding
 */
function checkCollision(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

// ============================================================================
// GAME ENGINE
// ============================================================================

/**
 * Main game engine class
 * Manages game state, entities, rendering, and game loop
 */
class GameEngine {
    /**
     * Creates a new game engine instance
     * @param {HTMLCanvasElement} canvas - Canvas element
     */
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.canvas.width = GameConfig.CANVAS_WIDTH;
        this.canvas.height = GameConfig.CANVAS_HEIGHT;
        
        // Game state
        this.state = GameState.MENU;
        this.score = 0;
        this.health = GameConfig.INITIAL_HEALTH;
        this.time = 0;
        
        // Entity management
        this.player = new Player(
            GameConfig.CANVAS_WIDTH / 2,
            GameConfig.CANVAS_HEIGHT / 2
        );
        this.projectiles = [];
        this.particles = [];
        
        // Spawn management
        this.lastSpawnTime = 0;
        this.currentSpawnRate = GameConfig.INITIAL_SPAWN_RATE;
        this.currentProjectileSpeed = GameConfig.PROJECTILE_SPEED;
        this.difficultyLevel = 0;
        
        // Input state
        this.inputState = { 
            keys: {},
            mouse: {
                x: null,
                y: null,
                active: false
            }
        };
        
        // Visual effects
        this.screenShake = {
            x: 0,
            y: 0,
            duration: 0,
            intensity: 0
        };
        this.hitFlash = 0;
        
        // Animation frame tracking
        this.lastFrameTime = 0;
        this.deltaTime = 0;
        
        this.initializeEventListeners();
    }

    /**
     * Initializes keyboard and mouse event listeners
     */
    initializeEventListeners() {
        // Keyboard event listeners
        document.addEventListener('keydown', (e) => {
            const key = e.key.toLowerCase();
            
            // Movement keys
            if (['w', 'a', 's', 'd', 
                 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
                this.inputState.keys[key] = true;
                e.preventDefault();
            }
            
            // Pause key
            if (key === ' ') {
                e.preventDefault();
                this.togglePause();
            }
        });

        document.addEventListener('keyup', (e) => {
            const key = e.key.toLowerCase();
            if (['w', 'a', 's', 'd', 
                 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
                this.inputState.keys[key] = false;
            }
        });

        // Mouse event listeners
        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.inputState.mouse.x = e.clientX - rect.left;
            this.inputState.mouse.y = e.clientY - rect.top;
            this.inputState.mouse.active = true;
        });

        this.canvas.addEventListener('mouseenter', () => {
            this.inputState.mouse.active = true;
        });

        this.canvas.addEventListener('mouseleave', () => {
            this.inputState.mouse.active = false;
            this.inputState.mouse.x = null;
            this.inputState.mouse.y = null;
        });

        // Also track mouse movement outside canvas for better control
        document.addEventListener('mousemove', (e) => {
            if (this.state === GameState.PLAYING) {
                const rect = this.canvas.getBoundingClientRect();
                const mouseX = e.clientX - rect.left;
                const mouseY = e.clientY - rect.top;
                
                // Only update if mouse is within canvas bounds or close to it
                if (mouseX >= -50 && mouseX <= rect.width + 50 &&
                    mouseY >= -50 && mouseY <= rect.height + 50) {
                    this.inputState.mouse.x = Math.max(0, Math.min(rect.width, mouseX));
                    this.inputState.mouse.y = Math.max(0, Math.min(rect.height, mouseY));
                    this.inputState.mouse.active = true;
                }
            }
        });
    }

    /**
     * Spawns a new projectile from a random edge
     */
    spawnProjectile() {
        const side = Math.floor(Math.random() * 4);
        let x, y;
        
        // Add slight prediction offset for more challenging gameplay
        const predictionOffset = 50;
        const targetX = this.player.position.x + (Math.random() - 0.5) * predictionOffset;
        const targetY = this.player.position.y + (Math.random() - 0.5) * predictionOffset;

        // Determine spawn position based on side
        switch (side) {
            case SpawnSide.TOP:
                x = Math.random() * GameConfig.CANVAS_WIDTH;
                y = -GameConfig.PROJECTILE_SIZE;
                break;
            case SpawnSide.RIGHT:
                x = GameConfig.CANVAS_WIDTH + GameConfig.PROJECTILE_SIZE;
                y = Math.random() * GameConfig.CANVAS_HEIGHT;
                break;
            case SpawnSide.BOTTOM:
                x = Math.random() * GameConfig.CANVAS_WIDTH;
                y = GameConfig.CANVAS_HEIGHT + GameConfig.PROJECTILE_SIZE;
                break;
            case SpawnSide.LEFT:
                x = -GameConfig.PROJECTILE_SIZE;
                y = Math.random() * GameConfig.CANVAS_HEIGHT;
                break;
        }

        // Create projectile with current difficulty speed
        const projectile = new Projectile(x, y, targetX, targetY);
        projectile.speed = this.currentProjectileSpeed;
        // Recalculate velocity with new speed
        const dx = targetX - x;
        const dy = targetY - y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        projectile.velocity = {
            x: (dx / distance) * this.currentProjectileSpeed,
            y: (dy / distance) * this.currentProjectileSpeed
        };
        
        this.projectiles.push(projectile);
    }

    /**
     * Applies screen shake effect
     * @param {number} intensity - Shake intensity
     * @param {number} duration - Shake duration in seconds
     */
    applyScreenShake(intensity, duration) {
        this.screenShake.intensity = intensity;
        this.screenShake.duration = duration;
    }

    /**
     * Updates screen shake effect
     */
    updateScreenShake() {
        if (this.screenShake.duration > 0) {
            this.screenShake.x = (Math.random() - 0.5) * this.screenShake.intensity;
            this.screenShake.y = (Math.random() - 0.5) * this.screenShake.intensity;
            this.screenShake.duration -= this.deltaTime;
            this.screenShake.intensity *= 0.95;
        } else {
            this.screenShake.x = 0;
            this.screenShake.y = 0;
        }
    }

    /**
     * Updates all game entities and systems
     */
    update() {
        if (this.state !== GameState.PLAYING) return;

        // Update delta time
        const currentTime = performance.now();
        this.deltaTime = (currentTime - this.lastFrameTime) / 1000;
        this.lastFrameTime = currentTime;

        // Update screen shake
        this.updateScreenShake();
        
        // Update hit flash
        if (this.hitFlash > 0) {
            this.hitFlash -= this.deltaTime;
        }

        // Update player
        this.player.update(
            this.inputState,
            GameConfig.CANVAS_WIDTH,
            GameConfig.CANVAS_HEIGHT
        );

        // Progressive difficulty scaling
        // Increase projectile speed over time
        this.currentProjectileSpeed = Math.min(
            GameConfig.MAX_PROJECTILE_SPEED,
            GameConfig.PROJECTILE_SPEED + (this.time * GameConfig.PROJECTILE_SPEED_INCREASE)
        );
        
        // Increase spawn rate (make it faster) based on time intervals
        const difficultyLevel = Math.floor(this.time / GameConfig.SPAWN_MULTIPLIER_INTERVAL);
        if (difficultyLevel > this.difficultyLevel) {
            this.difficultyLevel = difficultyLevel;
            // Make spawns faster (reduce spawn rate)
            this.currentSpawnRate = Math.max(
                GameConfig.MIN_SPAWN_RATE,
                this.currentSpawnRate * GameConfig.DIFFICULTY_MULTIPLIER
            );
        }
        
        // Spawn projectiles
        const now = Date.now();
        if (now - this.lastSpawnTime > this.currentSpawnRate) {
            this.spawnProjectile();
            this.lastSpawnTime = now;
        }

        // Update projectiles and check collisions
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const projectile = this.projectiles[i];
            projectile.update(this.particles);

            // Check collision with player
            if (checkCollision(this.player.getBounds(), projectile.getBounds())) {
                // Create explosion effect
                ParticleManager.createExplosion(
                    projectile.position.x,
                    projectile.position.y,
                    projectile.color,
                    GameConfig.EXPLOSION_PARTICLE_COUNT,
                    this.particles
                );
                
                ParticleManager.createHitEffect(
                    this.player.position.x,
                    this.player.position.y,
                    this.particles
                );
                
                // Apply damage
                this.health -= GameConfig.DAMAGE_PER_HIT;
                this.projectiles.splice(i, 1);
                
                // Visual feedback
                this.applyScreenShake(
                    GameConfig.SCREEN_SHAKE_INTENSITY,
                    GameConfig.SCREEN_SHAKE_DURATION
                );
                this.hitFlash = GameConfig.HIT_FLASH_DURATION;
                
                // Update UI
                this.updateUI();
                this.animateHealthBar();
                
                // Check game over
                if (this.health <= 0) {
                    this.endGame();
                    return;
                }
            }
            // Remove off-screen projectiles
            else if (projectile.isOffScreen(
                GameConfig.CANVAS_WIDTH,
                GameConfig.CANVAS_HEIGHT
            )) {
                this.projectiles.splice(i, 1);
            }
        }

        // Update particles
        this.particles = this.particles.filter(particle => particle.update());

        // Update game stats
        this.time += this.deltaTime;
        this.score = Math.floor(this.time * GameConfig.SCORE_PER_SECOND);
        this.updateUI();
    }

    /**
     * Renders all game entities and effects
     */
    draw() {
        this.ctx.save();
        
        // Apply screen shake
        this.ctx.translate(this.screenShake.x, this.screenShake.y);

        // Draw hit flash effect
        if (this.hitFlash > 0) {
            this.ctx.fillStyle = `rgba(255, 107, 107, ${this.hitFlash * 0.3})`;
            this.ctx.fillRect(0, 0, GameConfig.CANVAS_WIDTH, GameConfig.CANVAS_HEIGHT);
        }

        // Draw animated background
        this.drawBackground();

        // Draw particles
        this.particles.forEach(particle => particle.draw(this.ctx));

        // Draw projectiles
        this.projectiles.forEach(projectile => projectile.draw(this.ctx));

        // Draw player
        this.player.draw(this.ctx);

        this.ctx.restore();

        // Draw pause overlay
        if (this.state === GameState.PAUSED) {
            this.drawPauseOverlay();
        }
    }

    /**
     * Draws the animated background with grid
     */
    drawBackground() {
        const time = Date.now() * 0.001;
        
        // Background gradient
        const bgGradient = this.ctx.createLinearGradient(
            0, 0,
            GameConfig.CANVAS_WIDTH,
            GameConfig.CANVAS_HEIGHT
        );
        bgGradient.addColorStop(0, '#1a1a2e');
        bgGradient.addColorStop(0.5, '#16213e');
        bgGradient.addColorStop(1, '#0f3460');
        this.ctx.fillStyle = bgGradient;
        this.ctx.fillRect(0, 0, GameConfig.CANVAS_WIDTH, GameConfig.CANVAS_HEIGHT);

        // Animated grid
        this.ctx.strokeStyle = `rgba(255, 255, 255, ${0.05 + Math.sin(time) * 0.02})`;
        this.ctx.lineWidth = 1;
        const gridOffset = (time * 20) % 50;
        
        // Vertical lines
        for (let i = -50; i < GameConfig.CANVAS_WIDTH + 50; i += 50) {
            this.ctx.beginPath();
            this.ctx.moveTo(i + gridOffset, 0);
            this.ctx.lineTo(i + gridOffset, GameConfig.CANVAS_HEIGHT);
            this.ctx.stroke();
        }
        
        // Horizontal lines
        for (let i = -50; i < GameConfig.CANVAS_HEIGHT + 50; i += 50) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, i + gridOffset);
            this.ctx.lineTo(GameConfig.CANVAS_WIDTH, i + gridOffset);
            this.ctx.stroke();
        }
    }

    /**
     * Draws the pause overlay
     */
    drawPauseOverlay() {
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(0, 0, GameConfig.CANVAS_WIDTH, GameConfig.CANVAS_HEIGHT);
        
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 48px Orbitron';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.shadowBlur = 20;
        this.ctx.shadowColor = '#4ecdc4';
        this.ctx.fillText(
            'PAUSED',
            GameConfig.CANVAS_WIDTH / 2,
            GameConfig.CANVAS_HEIGHT / 2
        );
        this.ctx.shadowBlur = 0;
    }

    /**
     * Main game loop
     * @param {number} currentTime - Current timestamp
     */
    gameLoop(currentTime) {
        this.update();
        this.draw();
        requestAnimationFrame((time) => this.gameLoop(time));
    }

    /**
     * Starts the game
     */
    start() {
        this.state = GameState.PLAYING;
        this.score = 0;
        this.health = GameConfig.INITIAL_HEALTH;
        this.time = 0;
        this.projectiles = [];
        this.particles = [];
        this.lastSpawnTime = Date.now();
        this.currentSpawnRate = GameConfig.INITIAL_SPAWN_RATE;
        this.currentProjectileSpeed = GameConfig.PROJECTILE_SPEED;
        this.difficultyLevel = 0;
        this.screenShake = { x: 0, y: 0, duration: 0, intensity: 0 };
        this.hitFlash = 0;
        
        // Reset input state
        this.inputState.keys = {};
        this.inputState.mouse = {
            x: null,
            y: null,
            active: false
        };
        
        this.player.reset(
            GameConfig.CANVAS_WIDTH / 2,
            GameConfig.CANVAS_HEIGHT / 2
        );
        
        this.updateUI();
        this.lastFrameTime = performance.now();
    }

    /**
     * Toggles pause state
     */
    togglePause() {
        if (this.state === GameState.PLAYING) {
            this.state = GameState.PAUSED;
        } else if (this.state === GameState.PAUSED) {
            this.state = GameState.PLAYING;
        }
    }

    /**
     * Ends the game
     */
    endGame() {
        this.state = GameState.GAME_OVER;
    }

    /**
     * Updates UI elements
     */
    updateUI() {
        const scoreEl = document.getElementById('score');
        const healthEl = document.getElementById('health');
        const timeEl = document.getElementById('time');
        
        if (scoreEl) this.animateValue(scoreEl, this.score);
        if (healthEl) this.animateValue(healthEl, Math.max(0, this.health));
        if (timeEl) timeEl.textContent = Math.floor(this.time);
    }

    /**
     * Animates a numeric value smoothly
     * @param {HTMLElement} element - Element to animate
     * @param {number} targetValue - Target value
     */
    animateValue(element, targetValue) {
        const current = parseInt(element.textContent) || 0;
        if (current !== targetValue) {
            const diff = targetValue - current;
            element.textContent = current + Math.sign(diff) * Math.ceil(Math.abs(diff) / 5);
            requestAnimationFrame(() => this.animateValue(element, targetValue));
        }
    }

    /**
     * Animates health bar on damage
     */
    animateHealthBar() {
        const healthEl = document.getElementById('health');
        if (healthEl) {
            healthEl.style.transform = 'scale(1.2)';
            healthEl.style.color = '#ff6b6b';
            setTimeout(() => {
                healthEl.style.transform = 'scale(1)';
                healthEl.style.color = '';
            }, 200);
        }
    }
}

// ============================================================================
// INITIALIZATION
// ============================================================================

// Initialize game engine
const canvas = document.getElementById('gameCanvas');
const gameEngine = new GameEngine(canvas);

// UI Event Listeners
document.getElementById('startBtn').addEventListener('click', () => {
    gameEngine.start();
    document.getElementById('startBtn').disabled = true;
    document.getElementById('pauseBtn').disabled = false;
    document.getElementById('gameOverScreen').classList.add('hidden');
});

document.getElementById('pauseBtn').addEventListener('click', () => {
    gameEngine.togglePause();
    const pauseBtn = document.getElementById('pauseBtn');
    pauseBtn.textContent = gameEngine.state === GameState.PAUSED ? 'Resume' : 'Pause';
});

document.getElementById('restartBtn').addEventListener('click', () => {
    gameEngine.start();
    document.getElementById('startBtn').disabled = true;
    document.getElementById('pauseBtn').disabled = false;
    document.getElementById('gameOverScreen').classList.add('hidden');
});

// Update game over screen when game ends
const originalEndGame = gameEngine.endGame.bind(gameEngine);
gameEngine.endGame = function() {
    originalEndGame();
    document.getElementById('startBtn').disabled = false;
    document.getElementById('pauseBtn').disabled = true;
    document.getElementById('pauseBtn').textContent = 'Pause';
    document.getElementById('finalScore').textContent = gameEngine.score;
    document.getElementById('finalTime').textContent = Math.floor(gameEngine.time);
    document.getElementById('gameOverScreen').classList.remove('hidden');
};

// Start game loop
gameEngine.gameLoop(performance.now());
