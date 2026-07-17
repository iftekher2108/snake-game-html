// --- GAME CONSTANTS AND VARIABLES ---

const BOARD_SIZE = 20;
let snake = []; 
let food = {};
let direction = { x: 1, y: 0 };
let score = 0;
let highScore = 0;
let gameLoopIntervalId;
let currentSpeed = 150; // Initial speed (ms)

// Special fruit tracking
let fruitsEatenCount = 0;
const SPECIAL_FRUIT_TRIGGER = 5; // <<< CHANGED TO 5 >>>

// DOM Elements
const boardElement = document.getElementById('game-board');
const scoreElement = document.getElementById('score');
const highScoreElement = document.getElementById('high-score');
const startButton = document.getElementById('start-button');
const restartButton = document.getElementById('restart-button');

// --- INITIALIZATION AND SETUP ---

/** Initializes the game grid and loads high score */
function initGame() {
    // 1. Set up the CSS Grid (must be done once)
    boardElement.style.gridTemplateColumns = `repeat(${BOARD_SIZE}, 1fr)`;
    boardElement.innerHTML = ''; 

    for (let i = 0; i < BOARD_SIZE * BOARD_SIZE; i++) {
        const tile = document.createElement('div');
        tile.classList.add('tile');
        boardElement.appendChild(tile);
    }
    
    // 2. Load high score
    highScore = localStorage.getItem('snakeHighScore') || 0;
    highScoreElement.textContent = highScore;

    resetGame();
}

/** Resets variables to start a new game */
function resetGame() {
    clearInterval(gameLoopIntervalId); // Clear any existing loop
    
    // Reset all state variables
    snake = [{ x: Math.floor(BOARD_SIZE / 2), y: Math.floor(BOARD_SIZE / 2) }];
    direction = { x: 1, y: 0 };
    score = 0;
    currentSpeed = 150; 
    fruitsEatenCount = 0;
    
    scoreElement.textContent = score;

    // Reset buttons and visibility for start state
    startButton.classList.remove('hidden');
    restartButton.classList.add('hidden');

    placeFood(false); // Place first food (Normal)
    drawBoard();
}

/** Places food randomly on the board, ensuring it doesn't spawn on the snake */
function placeFood(isSpecial = false) {
    let newFoodPos;
    do {
        newFoodPos = { 
            x: Math.floor(Math.random() * BOARD_SIZE), 
            y: Math.floor(Math.random() * BOARD_SIZE) 
        };
    } while (snake.some(segment => segment.x === newFoodPos.x && segment.y === newFoodPos.y));

    food = { x: newFoodPos.x, y: newFoodPos.y, special: isSpecial };
}

// --- GAME CORE LOGIC ---

/** Main game loop function */
function moveSnake() {
    if (isGameOver()) return; // Safety check

    const newHead = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };

    // 1. Collision Detection
    if (checkWallCollision(newHead) || checkSelfCollision(newHead)) {
        gameOver();
        return;
    }

    // 2. Move the snake body
    snake.unshift(newHead); 
    let ateFood = false;

    if (newHead.x === food.x && newHead.y === food.y) {
        ateFood = true;
        handleSpecialFruitBonus(); // Check for bonus before incrementing score
        
        // If we didn't eat a special fruit, we still need to count it toward the trigger
        if (!food.special) {
            fruitsEatenCount++;
        }

        score += 10;
        scoreElement.textContent = score;

        placeFood(true); // Place next food (isSpecial=true ensures it's random until reset)
        increaseDifficulty();


    } else {
        // Standard move: remove the tail segment
        snake.pop(); 
    }

    drawBoard();
}

/** Checks if the snake hit a wall */
function checkWallCollision(head) {
    return head.x < 0 || head.x >= BOARD_SIZE || head.y < 0 || head.y >= BOARD_SIZE;
}

/** Checks if the snake collided with itself */
function checkSelfCollision(head) {
    // Exclude the last segment (the one that just moved from under the new head)
    return snake.slice(1).some(segment => segment.x === head.x && segment.y === head.y);
}

/** Updates difficulty and speed */
function increaseDifficulty() {
    // Calculate new speed based on fruit count. Starts faster, gets faster up to a limit.
    const speedReduction = Math.min(100, 150 - (Math.floor(fruitsEatenCount / 3) * 8));
    if (speedReduction > currentSpeed) {
        currentSpeed = speedReduction;
        clearInterval(gameLoopIntervalId);
        gameLoopIntervalId = setInterval(moveSnake, currentSpeed);
    }

    // Special Fruit Logic Check
    if (fruitsEatenCount === SPECIAL_FRUIT_TRIGGER && !food.special) {
         placeFood(true); // Place the special fruit!
         console.log("✨ SPECIAL FRUIT ALERT!");
    }
}

/** Handles score boost and visual change when touching special fruit */
function handleSpecialFruitBonus() {
    if (food.special) {
        score += 50; // Massive bonus!
        scoreElement.textContent = score;
        // After consuming the special fruit, place a normal one for continuation
        placeFood(false); 
    } else {
        // Normal consumption handled by basic move loop
    }
}

/** Game Over handler */
function gameOver() {
    clearInterval(gameLoopIntervalId);
    
    const messageContainer = document.getElementById('game-control');
    messageContainer.innerHTML = `
        <div class="game-over-message">
            <h2>GAME OVER!</h2>
            <p>Your final score: ${score}</p>
            ${(score > parseInt(localStorage.getItem('snakeHighScore') || 0)) ? 
                `<p style="color:#4caf50; font-size:1.2em;">🌟 NEW HIGH SCORE! 🌟</p>` : ''}
        </div>
        <button id="restart-button" class="hidden">Play Again!</button>
    `;

    // Update high score regardless of win/loss (The button element will be replaced, so we must handle the logic here)
    if (score > parseInt(localStorage.getItem('snakeHighScore') || 0)) {
        highScore = score;
        localStorage.setItem('snakeHighScore', highScore);
        highScoreElement.textContent = highScore;
    }

    // Manually set the restart button's functionality and visibility after HTML replacement
    const actualRestartButton = document.getElementById('restart-button');
    actualRestartButton.classList.remove('hidden');
    actualRestartButton.onclick = startGame;
}


/** Checks if the game is over */
function isGameOver() {
    return !gameLoopIntervalId && startButton.classList.contains('hidden'); // Check for lack of running loop
}

// --- RENDERING AND INPUT ---

/** Draws all elements (snake, food) onto the visible grid tiles */
function drawBoard() {
    const tiles = boardElement.children;
    
    // 1. Clear existing classes from all tiles
    for (let i = 0; i < BOARD_SIZE * BOARD_SIZE; i++) {
        tiles[i].className = 'tile'; // Reset to default tile class
    }

    // 2. Draw the Snake segments
    snake.forEach((segment) => {
        const indexOnBoard = segment.y * BOARD_SIZE + segment.x;
        if (tiles[indexOnBoard]) {
            tiles[indexOnBoard].classList.add('snake');
        }
    });

    // 3. Draw the Food element, handling special status visually
    const foodIndexOnBoard = food.y * BOARD_SIZE + food.x;
    if (tiles[foodIndexOnBoard]) {
        tiles[foodIndexOnBoard].classList.add('food');
        if (food.special) {
             tiles[foodIndexOnBoard].classList.add('special');
        }
    }
}

/** Changes the game direction, preventing immediate reversal */
function changeDirection(newDir) {
    if ((newDir.x === -direction.x && newDir.y === -direction.y)) return;
    direction = newDir;
}


// --- INPUT HANDLING & GAME FLOW CONTROLS ---

document.addEventListener('keydown', e => {
    let newDirection;
    switch (e.key) {
        case 'ArrowUp':
            newDirection = { x: 0, y: -1 };
            break;
        case 'ArrowDown':
            newDirection = { x: 0, y: 1 };
            break;
        case 'ArrowLeft':
            newDirection = { x: -1, y: 0 };
            break;
        case 'ArrowRight':
            newDirection = { x: 1, y: 0 };
            break;
        default:
            return;
    }

    e.preventDefault(); 
    changeDirection(newDirection);
});


/** Controls the game state (Start/Restart) */
function startGame() {
    // The button click handler changes depending on if we are starting or restarting.
    resetGame(); 
    gameLoopIntervalId = setInterval(moveSnake, currentSpeed);

    startButton.classList.add('hidden');
}


// --- RUNTIME INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    initGame(); // Setup the board and high score display
});

// Set up event listeners for the control area
document.getElementById('start-button').onclick = startGame; 
// The restart button listener is handled dynamically in gameOver() to ensure it points to the correct element
