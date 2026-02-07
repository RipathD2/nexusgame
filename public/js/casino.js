// ==================== NEXUS CASINO - PREMIUM ====================

const Casino = {
    config: {
        API_URL: window.location.origin,
        SOUNDS: {
            win: 'sounds/win.mp3',
            spin: 'sounds/spin.mp3',
            click: 'sounds/click.mp3'
        }
    },

    state: {
        user: null,
        balance: {
            nc: 10000,
            nd: 1.00
        },
        currentBet: 10,
        isSpinning: false
    },

    // Initialize casino
    init() {
        console.log('🎰 Nexus Casino initializing...');
        
        this.loadUser();
        this.loadGames();
        this.setupEventListeners();
        this.updateUI();
        
        console.log('✅ Nexus Casino ready!');
    },

    // Load user
    loadUser() {
        const tg = window.Telegram?.WebApp;
        if (tg?.initDataUnsafe?.user) {
            const user = tg.initDataUnsafe.user;
            this.state.user = {
                id: user.id,
                name: user.first_name,
                username: user.username,
                isOwner: String(user.id) === '6720463032'
            };
        } else {
            this.state.user = {
                id: 'demo_' + Date.now(),
                name: 'Demo Player',
                username: 'demo',
                isOwner: false
            };
        }
        
        document.getElementById('user-name').textContent = this.state.user.name;
    },

    // Load games
    loadGames() {
        const games = [
            {
                id: 'slots',
                name: 'Lucky Slots',
                icon: '🎰',
                multiplier: 'x10',
                color: '#00d4ff'
            },
            {
                id: 'dice',
                name: 'Dice Roll',
                icon: '🎲',
                multiplier: 'x6',
                color: '#00ff88'
            },
            {
                id: 'crash',
                name: 'Crash',
                icon: '📈',
                multiplier: 'x100',
                color: '#ff0080'
            },
            {
                id: 'roulette',
                name: 'Roulette',
                icon: '🎡',
                multiplier: 'x36',
                color: '#ffdd57'
            }
        ];
        
        const container = document.getElementById('games-grid');
        container.innerHTML = games.map(game => `
            <div class="game-card" onclick="Casino.openGame('${game.id}')">
                <div class="game-image" style="background: ${game.color}20">
                    <div class="game-icon">${game.icon}</div>
                </div>
                <div class="game-content">
                    <h3 class="game-title">${game.name}</h3>
                    <div class="game-multiplier">${game.multiplier}</div>
                </div>
            </div>
        `).join('');
    },

    // Setup event listeners
    setupEventListeners() {
        // Bet amount input
        const betInput = document.getElementById('bet-amount');
        betInput.addEventListener('input', (e) => {
            this.state.currentBet = parseInt(e.target.value) || 10;
        });
        
        // Update spin amount
        betInput.addEventListener('change', () => {
            document.getElementById('spin-amount').textContent = this.state.currentBet;
            document.getElementById('slots-bet').textContent = this.state.currentBet;
        });
    },

    // Update UI
    updateUI() {
        // Update balance
        document.getElementById('balance-nc').textContent = `⚡ ${this.formatNumber(this.state.balance.nc)}`;
        document.getElementById('balance-nd').textContent = `💎 ${this.state.balance.nd.toFixed(2)}`;
        
        // Update bet displays
        document.getElementById('spin-amount').textContent = this.state.currentBet;
        document.getElementById('slots-bet').textContent = this.state.currentBet;
    },

    // Open game modal
    openGame(gameId) {
        switch(gameId) {
            case 'slots':
                this.openModal('slots-modal');
                break;
            default:
                this.showNotification('Coming soon!', 'info');
        }
    },

    // Play slots
    async spinSlots() {
        if (this.state.isSpinning) return;
        
        const bet = this.state.currentBet;
        if (bet > this.state.balance.nc && !this.state.user.isOwner) {
            this.showNotification('Not enough coins!', 'error');
            return;
        }
        
        // Start spinning
        this.state.isSpinning = true;
        const spinBtn = document.querySelector('.btn-spin');
        spinBtn.disabled = true;
        spinBtn.textContent = 'SPINNING...';
        
        // Animate reels
        this.animateReels();
        
        // Simulate API call
        setTimeout(async () => {
            try {
                // Call backend API
                const response = await fetch(this.config.API_URL + '/api/game/slots', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        user_id: this.state.user.id,
                        bet_amount: bet
                    })
                });
                
                const result = await response.json();
                
                // Stop animation and show result
                this.stopReels(result.reels || ['🍒', '🍋', '⭐']);
                
                // Handle win/loss
                if (result.win) {
                    this.showWin(result.win_amount, result.multiplier);
                    this.state.balance.nc += result.win_amount;
                } else {
                    if (!this.state.user.isOwner) {
                        this.state.balance.nc -= bet;
                    }
                    this.showNotification('Better luck next time!', 'info');
                }
                
                // Update UI
                this.updateUI();
                
            } catch (error) {
                console.error('Spin error:', error);
                this.showNotification('Connection error', 'error');
            }
            
            // Reset button
            this.state.isSpinning = false;
            spinBtn.disabled = false;
            spinBtn.textContent = `SPIN FOR ${bet} ⚡`;
            
        }, 2000);
    },

    // Animate slot reels
    animateReels() {
        const reels = ['🍒', '🍋', '⭐', '7️⃣', '💎', '🔔'];
        const reelElements = document.querySelectorAll('.slot-reel');
        
        reelElements.forEach(reel => {
            let count = 0;
            const interval = setInterval(() => {
                reel.textContent = reels[Math.floor(Math.random() * reels.length)];
                count++;
                if (count > 20) {
                    clearInterval(interval);
                }
            }, 50);
            
            // Store interval for stopping
            reel.dataset.interval = interval;
        });
    },

    // Stop reels with result
    stopReels(result) {
        const reelElements = document.querySelectorAll('.slot-reel');
        
        reelElements.forEach((reel, index) => {
            clearInterval(reel.dataset.interval);
            reel.textContent = result[index] || '🍒';
        });
    },

    // Show win animation
    showWin(amount, multiplier) {
        const winPopup = document.getElementById('win-popup');
        const winAmount = document.getElementById('win-amount');
        const winMultiplier = document.getElementById('win-multiplier');
        
        winAmount.textContent = `+${this.formatNumber(amount)} ⚡`;
        winMultiplier.textContent = `Multiplier: x${multiplier}`;
        
        winPopup.style.display = 'block';
        
        // Play win sound
        this.playSound('win');
    },

    // Close win popup
    closeWin() {
        document.getElementById('win-popup').style.display = 'none';
    },

    // Play dice
    playDice() {
        this.showNotification('Dice game coming soon!', 'info');
    },

    // Play crash
    playCrash() {
        this.showNotification('Crash game coming soon!', 'info');
    },

    // Open deposit modal
    openDeposit() {
        this.showNotification('Deposit system coming soon!', 'info');
    },

    // Open withdraw/exchange
    openWithdraw() {
        this.showNotification('Exchange system coming soon!', 'info');
    },

    // Set bet amount
    setBet(amount) {
        this.state.currentBet = amount;
        const betInput = document.getElementById('bet-amount');
        betInput.value = amount;
        
        // Update displays
        document.getElementById('spin-amount').textContent = amount;
        document.getElementById('slots-bet').textContent = amount;
        
        // Highlight button
        document.querySelectorAll('.bet-quick').forEach(btn => {
            btn.classList.remove('active');
            if (btn.textContent === amount.toString() || 
                (amount >= 1000 && btn.textContent.includes('K') && 
                 parseInt(btn.textContent) === amount/1000)) {
                btn.classList.add('active');
            }
        });
    },

    // Open modal
    openModal(modalId) {
        document.getElementById(modalId).style.display = 'flex';
    },

    // Close modal
    closeModal(modalId) {
        document.getElementById(modalId).style.display = 'none';
    },

    // Show page
    showPage(page) {
        // Update nav
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        event.currentTarget.classList.add('active');
        
        this.showNotification(`${page.charAt(0).toUpperCase() + page.slice(1)} page coming soon!`, 'info');
    },

    // Show notification
    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <div class="notification-content">${message}</div>
            <button class="notification-close" onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        // Add to body
        document.body.appendChild(notification);
        
        // Auto remove after 3 seconds
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 3000);
    },

    // Format number
    formatNumber(num) {
        if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
        if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
        return num.toString();
    },

    // Play sound
    playSound(sound) {
        // In real app, load and play audio
        console.log(`Playing sound: ${sound}`);
    }
};

// Global functions for HTML
window.playSlots = () => Casino.openGame('slots');
window.playDice = () => Casino.playDice();
window.playCrash = () => Casino.playCrash();
window.spinSlots = () => Casino.spinSlots();
window.setBet = (amount) => Casino.setBet(amount);
window.openDeposit = () => Casino.openDeposit();
window.openWithdraw = () => Casino.openWithdraw();
window.showPage = (page) => Casino.showPage(page);
window.closeModal = (modalId) => Casino.closeModal(modalId);
window.closeWin = () => Casino.closeWin();
