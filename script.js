// Game State
let timerInterval = null;
let seconds = 0;
let isRunning = false;
let stepCount = 0;

// Game board state - represents positions 1-12 (0-indexed)
// Each element contains: { number: 1-12, isBlack: boolean }
let boardState = [];

// DOM Elements
const startBtn = document.getElementById('startBtn');
const timerDisplay = document.getElementById('timer');
const historyTable = document.getElementById('historyTable');
const winMessage = document.getElementById('winMessage');

// Initialize game - show correct layout without shuffle on first load
function initGame() {
    // Initialize board state with numbers 1-12 in order: 1234 / 5678 / 9101112
    boardState = [];
    for (let i = 1; i <= 12; i++) {
        boardState.push({
            number: i,
            isBlack: i === 12
        });
    }
    
    // Don't shuffle on first load - just render the correct order
    renderBoard();
    
    // Reset counters
    stepCount = 0;
    seconds = 0;
    timerDisplay.textContent = '00:00';
    
    // Clear history display on first load
    historyTable.innerHTML = '<tr><td colspan="3" class="text-center py-2">Chưa có lịch sử</td></tr>';
    
    // Hide win message
    if (winMessage) winMessage.classList.add('hidden');
}

// Shuffle board - ensure solvable
function shuffleBoard() {
    // Simple shuffle
    for (let i = boardState.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [boardState[i], boardState[j]] = [boardState[j], boardState[i]];
    }
    
    // Ensure Black is not already in correct position after shuffle
    if (boardState[11].isBlack) {
        shuffleBoard();
    }
}

// Render the board to HTML
function renderBoard() {
    const grid = document.querySelector('.grid.grid-cols-4.gap-4');
    if (!grid) return;
    
    const tiles = grid.children;
    for (let i = 0; i < 12; i++) {
        const tile = tiles[i];
        const state = boardState[i];
        
        if (state.isBlack) {
            tile.className = 'w-40 h-40 bg-black text-black rounded-lg flex items-center justify-center font-bold text-3xl';
            tile.textContent = '';
            tile.innerHTML = '<i class="bx bx-move"></i>';
        } else {
            // Get the color based on number
            const colors = [
                'bg-green-100 text-green-500',
                'bg-red-100 text-red-500',
                'bg-blue-100 text-blue-500',
                'bg-purple-100 text-purple-500',
                'bg-pink-100 text-pink-500',
                'bg-yellow-100 text-yellow-500',
                'bg-indigo-100 text-indigo-500',
                'bg-gray-100 text-gray-500',
                'bg-emerald-100 text-emerald-500',
                'bg-amber-100 text-amber-500',
                'bg-lime-100 text-lime-500',
                'bg-black text-white'
            ];
            tile.className = `w-40 h-40 ${colors[state.number - 1]} rounded-lg flex items-center justify-center font-bold text-3xl`;
            tile.textContent = state.number;
        }
        
        // Add data attributes
        tile.dataset.position = i;
        tile.dataset.number = state.number;
    }
}

// Get Black's position
function getBlackPosition() {
    return boardState.findIndex(tile => tile.isBlack);
}

// Move Black in direction
function moveBlack(direction) {
    if (!isRunning) return;
    
    const blackPos = getBlackPosition();
    const row = Math.floor(blackPos / 4);
    const col = blackPos % 4;
    
    let targetPos = -1;
    
    switch(direction) {
        case 'up':
            if (row > 0) targetPos = blackPos - 4;
            break;
        case 'down':
            if (row < 2) targetPos = blackPos + 4;
            break;
        case 'left':
            if (col > 0) targetPos = blackPos - 1;
            break;
        case 'right':
            if (col < 3) targetPos = blackPos + 1;
            break;
    }
    
    if (targetPos >= 0 && targetPos < 12) {
        // Swap Black with target position
        const temp = boardState[targetPos];
        boardState[targetPos] = boardState[blackPos];
        boardState[blackPos] = temp;
        
        stepCount++;
        renderBoard();
        
        // Check win condition
        if (checkWin()) {
            endGame(true);
        }
    }
}

// Check win condition - numbers 1-12 in order
function checkWin() {
    for (let i = 0; i < 12; i++) {
        if (boardState[i].number !== i + 1) {
            return false;
        }
    }
    return true;
}

// End game
function endGame(isWin) {
    isRunning = false;
    clearInterval(timerInterval);
    timerInterval = null;
    
    startBtn.textContent = 'Bắt đầu';
    startBtn.classList.remove('bg-red-500', 'hover:bg-red-600');
    startBtn.classList.add('bg-green-500', 'hover:bg-green-600');
    
    if (isWin) {
        // Only save and show record when player wins
        saveResult(stepCount, seconds, isWin);
        renderHistory();
        
        // Show YOU WIN message
        showWinMessage();
    }
}

// Show win message
function showWinMessage() {
    if (winMessage) {
        winMessage.classList.remove('hidden');
    }
}

// Save result to localStorage
function saveResult(steps, time, isWin) {
    const results = JSON.parse(localStorage.getItem('puzzleResults') || '[]');
    
    results.push({
        steps: steps,
        time: time,
        date: new Date().toISOString(),
        isWin: isWin
    });
    
    // Sort by steps (ascending) - fewer steps is better
    results.sort((a, b) => a.steps - b.steps);
    
    // Keep top 10
    const topResults = results.slice(0, 10);
    
    localStorage.setItem('puzzleResults', JSON.stringify(topResults));
}

// Render history table
function renderHistory() {
    const results = JSON.parse(localStorage.getItem('puzzleResults') || '[]');
    
    historyTable.innerHTML = '';
    
    if (results.length === 0) {
        historyTable.innerHTML = '<tr><td colspan="3" class="text-center py-2">Chưa có lịch sử</td></tr>';
        return;
    }
    
    results.forEach((result, index) => {
        const row = document.createElement('tr');
        row.className = 'border-b';
        row.innerHTML = `
            <td class="py-1 text-center">${index + 1}</td>
            <td class="py-1 text-center">${result.steps}</td>
            <td class="py-1 text-center">${formatTime(result.time)}</td>
        `;
        historyTable.appendChild(row);
    });
}

// Format time
function formatTime(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return (minutes < 10 ? '0' : '') + minutes + ':' + (secs < 10 ? '0' : '') + secs;
}

// Keyboard event handler
document.addEventListener('keydown', function(e) {
    if (!isRunning) return;
    
    switch(e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
            e.preventDefault();
            moveBlack('up');
            break;
        case 'ArrowDown':
        case 's':
        case 'S':
            e.preventDefault();
            moveBlack('down');
            break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
            e.preventDefault();
            moveBlack('left');
            break;
        case 'ArrowRight':
        case 'd':
        case 'D':
            e.preventDefault();
            moveBlack('right');
            break;
    }
});

// Start button handler
startBtn.addEventListener('click', function() {
    if (!isRunning) {
        // Start the game - shuffle the board
        isRunning = true;
        startBtn.textContent = 'Kết thúc';
        startBtn.classList.remove('bg-green-500', 'hover:bg-green-600');
        startBtn.classList.add('bg-red-500', 'hover:bg-red-600');
        
        // Reset and shuffle board for new game
        boardState = [];
        for (let i = 1; i <= 12; i++) {
            boardState.push({
                number: i,
                isBlack: i === 12
            });
        }
        shuffleBoard();
        renderBoard();
        
        // Reset counters
        stepCount = 0;
        seconds = 0;
        timerDisplay.textContent = '00:00';
        
        // Load history from localStorage
        renderHistory();
        
        timerInterval = setInterval(function() {
            seconds++;
            timerDisplay.textContent = formatTime(seconds);
        }, 1000);
    } else {
        // End the game (clicked Kết thúc) - don't save, just reset
        isRunning = false;
        clearInterval(timerInterval);
        timerInterval = null;
        
        startBtn.textContent = 'Bắt đầu';
        startBtn.classList.remove('bg-red-500', 'hover:bg-red-600');
        startBtn.classList.add('bg-green-500', 'hover:bg-green-600');
        
        // Reset board to correct order
        initGame();
    }
});

// Initialize on load
document.addEventListener('DOMContentLoaded', initGame);
