# Dodge Game - Skillshot Training

A browser-based dodge game inspired by LoL Dodge Game, designed to help improve your mechanics and reaction time.

## Features

- **Smooth Player Movement**: Control your character with WASD or Arrow Keys
- **Dynamic Projectiles**: Colorful projectiles spawn from all sides and track your position
- **Progressive Difficulty**: Game gets harder over time as spawn rate increases
- **Score System**: Earn points based on survival time
- **Health System**: Take damage when hit by projectiles
- **Modern UI**: Beautiful gradient design with glassmorphism effects
- **Pause Functionality**: Press Spacebar or click Pause to pause/resume

## How to Play

1. Open `index.html` in your web browser
2. Click "Start Game" to begin
3. Use **WASD** or **Arrow Keys** to move your character
4. Dodge the incoming projectiles to survive as long as possible
5. Your score increases based on how long you survive
6. You have 100 health - each hit reduces it by 10
7. Press **Spacebar** to pause/resume the game

## Game Mechanics

- **Player**: Blue circular character that you control
- **Projectiles**: Colorful circles that spawn from the edges and move toward your position
- **Collision Detection**: Precise hitbox detection between player and projectiles
- **Difficulty Scaling**: Spawn rate increases over time, making the game progressively harder
- **Trail Effect**: Player leaves a visual trail for better movement feedback

## Controls

- **W / ↑**: Move Up
- **S / ↓**: Move Down
- **A / ←**: Move Left
- **D / →**: Move Right
- **Spacebar**: Pause/Resume

## Technical Details

- Built with HTML5 Canvas and vanilla JavaScript
- No external dependencies required
- Responsive design that works on desktop and mobile
- 60 FPS game loop using requestAnimationFrame

## Customization

You can easily customize the game by modifying the `CONFIG` object in `game.js`:

- `playerSpeed`: How fast the player moves
- `projectileSpeed`: How fast projectiles travel
- `spawnRate`: Initial time between projectile spawns
- `damagePerHit`: Health lost per collision
- `scorePerSecond`: Points earned per second survived

Enjoy the game and improve your dodging skills!


