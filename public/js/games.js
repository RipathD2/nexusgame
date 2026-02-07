// ==================== NEXUS GAME - ИГРЫ ====================

window.Games = {
    // Состояние текущей игры
    currentGame: null,
    isSpinning: false,
    isCrashRunning: false,
    crashMultiplier: 1.0,
    crashInterval: null,

    // Инициализация игр
    init() {
        console.log('🎮 Инициализация игр...');
        this.initSlots();
        this.initDice();
        this.initCrash();
        this.loadGameHistory();
    },

    // ==================== СЛОТЫ ====================
    initSlots() {
        const spinBtn = document.getElementById('spin-btn');
        if (spinBtn) {
            spinBtn.addEventListener('click', () => this.spinSlots());
        }
    },

    async spinSlots() {
        if (this.isSpinning) return;
        
        const bet = parseFloat(document.getElementById('slots-bet').textContent);
        const user = NexusGame.state.user;
        
        if (!user) {
            NexusGame.showNotification('Войдите в систему', 'error');
            return;
        }
        
        if (bet > NexusGame.state.balance_nc && !NexusGame.state.is_owner) {
            NexusGame.showNotification('Недостаточно NC', 'error');
            return;
        }
        
        // Начинаем вращение
        this.isSpinning = true;
        const spinBtn = document.getElementById('spin-btn');
        const reels = document.querySelectorAll('.reel-content');
        
        spinBtn.disabled = true;
        spinBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> КРУТИМ...';
        
        // Анимация вращения
        reels.forEach(reel => {
            reel.classList.add('spinning');
            reel.style.transform = 'translateY(-100px)';
        });
        
        NexusGame.playSound('sound-spin');
        
        // Отправляем запрос на сервер
        try {
            const response = await fetch(NexusGame.config.API_URL + '/api/game/slots', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: user.id,
                    bet_amount: bet
                })
            });
            
            const data = await response.json();
            
            // Останавливаем анимацию с задержкой
            setTimeout(() => {
                reels.forEach((reel, index) => {
                    reel.classList.remove('spinning');
                    reel.style.transform = 'translateY(0)';
                    if (data.reels && data.reels[index]) {
                        reel.textContent = data.reels[index];
                    }
                });
                
                this.isSpinning = false;
                spinBtn.disabled = false;
                spinBtn.innerHTML = '<i class="fas fa-redo"></i> КРУТИТЬ!';
                
                // Показываем результат
                this.showGameResult(data);
                
            }, 1000);
            
        } catch (error) {
            console.error('Ошибка игры в слоты:', error);
            NexusGame.showNotification('Ошибка соединения', 'error');
            
            this.isSpinning = false;
            spinBtn.disabled = false;
            spinBtn.innerHTML = '<i class="fas fa-redo"></i> КРУТИТЬ!';
            
            reels.forEach(reel => {
                reel.classList.remove('spinning');
                reel.style.transform = 'translateY(0)';
            });
        }
    },

    // ==================== КОСТИ ====================
    initDice() {
        const betInput = document.getElementById('dice-bet');
        if (betInput) {
            betInput.addEventListener('input', (e) => {
                const value = parseFloat(e.target.value) || 10;
                NexusGame.state.currentBet = value;
            });
        }
    },

    async playDice(prediction) {
        if (this.isSpinning) return;
        
        const bet = parseFloat(document.getElementById('dice-bet').value) || 10;
        const user = NexusGame.state.user;
        
        if (!user) {
            NexusGame.showNotification('Войдите в систему', 'error');
            return;
        }
        
        if (bet > NexusGame.state.balance_nc && !NexusGame.state.is_owner) {
            NexusGame.showNotification('Недостаточно NC', 'error');
            return;
        }
        
        // Анимация броска костей
        this.isSpinning = true;
        const dice1 = document.getElementById('dice1');
        const dice2 = document.getElementById('dice2');
        const totalDisplay = document.getElementById('dice-total');
        
        // Анимация вращения
        dice1.classList.add('rolling');
        dice2.classList.add('rolling');
        
        // Отправляем запрос на сервер
        try {
            const response = await fetch(NexusGame.config.API_URL + '/api/game/dice', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: user.id,
                    bet_amount: bet,
                    prediction: prediction
                })
            });
            
            const data = await response.json();
            
            // Останавливаем анимацию
            setTimeout(() => {
                dice1.classList.remove('rolling');
                dice2.classList.remove('rolling');
                
                // Показываем результат
                if (data.dice) {
                    dice1.textContent = this.getDiceSymbol(data.dice[0]);
                    dice2.textContent = this.getDiceSymbol(data.dice[1]);
                    totalDisplay.textContent = data.total;
                    
                    // Анимация выигрыша/проигрыша
                    if (data.win) {
                        dice1.classList.add('win-glow');
                        dice2.classList.add('win-glow');
                    } else {
                        dice1.classList.add('lose-shake');
                        dice2.classList.add('lose-shake');
                    }
                    
                    setTimeout(() => {
                        dice1.classList.remove('win-glow', 'lose-shake');
                        dice2.classList.remove('win-glow', 'lose-shake');
                    }, 1000);
                }
                
                this.isSpinning = false;
                this.showGameResult(data);
                
            }, 1000);
            
        } catch (error) {
            console.error('Ошибка игры в кости:', error);
            NexusGame.showNotification('Ошибка соединения', 'error');
            
            this.isSpinning = false;
            dice1.classList.remove('rolling');
            dice2.classList.remove('rolling');
        }
    },

    getDiceSymbol(number) {
        const symbols = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
        return symbols[number - 1] || '⚀';
    },

    // ==================== КРАШ ====================
    initCrash() {
        const startBtn = document.getElementById('crash-start-btn');
        const cashoutBtn = document.getElementById('cashout-btn');
        const betInput = document.getElementById('crash-bet');
        
        if (startBtn) {
            startBtn.addEventListener('click', () => this.startCrash());
        }
        
        if (cashoutBtn) {
            cashoutBtn.addEventListener('click', () => this.cashOut());
        }
        
        if (betInput) {
            betInput.addEventListener('input', (e) => {
                const value = parseFloat(e.target.value) || 10;
                NexusGame.state.currentBet = value;
            });
        }
        
        // Загружаем историю краша
        this.loadCrashHistory();
    },

    async startCrash() {
        if (this.isCrashRunning) return;
        
        const bet = parseFloat(document.getElementById('crash-bet').value) || 10;
        const user = NexusGame.state.user;
        
        if (!user) {
            NexusGame.showNotification('Войдите в систему', 'error');
            return;
        }
        
        if (bet > NexusGame.state.balance_nc && !NexusGame.state.is_owner) {
            NexusGame.showNotification('Недостаточно NC', 'error');
            return;
        }
        
        // Начинаем игру
        this.isCrashRunning = true;
        this.crashMultiplier = 1.0;
        
        const startBtn = document.getElementById('crash-start-btn');
        const cashoutBtn = document.getElementById('cashout-btn');
        const multiplierDisplay = document.getElementById('crash-multiplier');
        const graphLine = document.getElementById('crash-line');
        
        startBtn.disabled = true;
        startBtn.innerHTML = '<i class="fas fa-play"></i> ИГРА ИДЁТ...';
        cashoutBtn.disabled = false;
        
        // Сброс графика
        graphLine.style.height = '0%';
        
        // Генерируем точку краша (от 1.01x до 100x)
        const crashPoint = 1.0 + Math.random() * 99;
        
        // Запускаем таймер
        let elapsed = 0;
        const interval = 50; // обновление каждые 50мс
        
        this.crashInterval = setInterval(() => {
            elapsed += interval;
            
            // Формула краша (стандартная для crash игр)
            const time = elapsed / 1000;
            this.crashMultiplier = Math.pow(Math.E, time * 0.05) - 1;
            
            // Ограничиваем до точки краша
            if (this.crashMultiplier >= crashPoint) {
                this.crashMultiplier = crashPoint;
                this.endCrash(false); // Авто-краш
                return;
            }
            
            // Обновляем отображение
            multiplierDisplay.textContent = this.crashMultiplier.toFixed(2) + 'x';
            graphLine.style.height = (this.crashMultiplier / 100 * 100) + '%';
            
        }, interval);
        
        // Отправляем запрос на сервер (начало игры)
        try {
            await fetch(NexusGame.config.API_URL + '/api/game/crash', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: user.id,
                    bet_amount: bet,
                    action: 'start'
                })
            });
        } catch (error) {
            console.error('Ошибка начала игры в краш:', error);
        }
    },

    async cashOut() {
        if (!this.isCrashRunning) return;
        
        clearInterval(this.crashInterval);
        
        const bet = parseFloat(document.getElementById('crash-bet').value) || 10;
        const multiplier = this.crashMultiplier;
        const winAmount = bet * multiplier;
        const user = NexusGame.state.user;
        
        // Отправляем запрос на сервер (забрать выигрыш)
        try {
            const response = await fetch(NexusGame.config.API_URL + '/api/game/crash', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: user.id,
                    bet_amount: bet,
                    action: 'cashout',
                    multiplier: multiplier
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.showGameResult({
                    win: true,
                    win_amount: winAmount,
                    multiplier: multiplier,
                    new_balance_nc: data.new_balance_nc,
                    game_type: 'crash'
                });
                
                // Добавляем в историю
                this.addToCrashHistory(multiplier, true);
            }
            
        } catch (error) {
            console.error('Ошибка вывода в краш:', error);
            NexusGame.showNotification('Ошибка соединения', 'error');
        }
        
        this.endCrash(true);
    },

    endCrash(manualCashout) {
        clearInterval(this.crashInterval);
        
        const startBtn = document.getElementById('crash-start-btn');
        const cashoutBtn = document.getElementById('cashout-btn');
        const multiplierDisplay = document.getElementById('crash-multiplier');
        const graphLine = document.getElementById('crash-line');
        
        this.isCrashRunning = false;
        startBtn.disabled = false;
        startBtn.innerHTML = '<i class="fas fa-play"></i> НАЧАТЬ ИГРУ';
        cashoutBtn.disabled = true;
        
        if (!manualCashout) {
            // Авто-краш
            multiplierDisplay.textContent = 'КРАШ!';
            multiplierDisplay.classList.add('crash-text');
            
            // Анимация краша
            graphLine.style.backgroundColor = '#d63031';
            
            setTimeout(() => {
                multiplierDisplay.classList.remove('crash-text');
                graphLine.style.backgroundColor = '';
                graphLine.style.height = '0%';
                
                NexusGame.showNotification('Краш! Вы проиграли', 'error');
                NexusGame.playSound('sound-lose');
                
                // Добавляем в историю
                this.addToCrashHistory(this.crashMultiplier, false);
                
            }, 2000);
        }
        
        // Сброс через 3 секунды
        setTimeout(() => {
            graphLine.style.height = '0%';
            graphLine.style.backgroundColor = '';
            multiplierDisplay.textContent = '1.00x';
        }, 3000);
    },

    // ==================== ОБЩИЕ ФУНКЦИИ ====================
    showGameResult(data) {
        if (!data) return;
        
        const resultModal = document.getElementById('result-modal');
        const resultIcon = document.getElementById('result-icon');
        const resultTitle = document.getElementById('result-title');
        const resultAmount = document.getElementById('result-amount');
        const resultMultiplier = document.getElementById('result-multiplier');
        const resultNewBalance = document.getElementById('result-new-balance');
        const resultExp = document.getElementById('result-exp');
        const resultDetails = document.getElementById('result-details');
        
        if (data.win) {
            // Победа
            resultIcon.innerHTML = '<i class="fas fa-trophy"></i>';
            resultTitle.textContent = '🎉 ПОБЕДА!';
            resultTitle.style.color = '#00b894';
            resultAmount.textContent = `+${NexusGame.formatNumber(data.win_amount)} ${NexusGame.config.NC_SYMBOL}`;
            resultAmount.style.color = '#fdcb6e';
            resultMultiplier.textContent = `Множитель: x${data.multiplier}`;
            resultDetails.textContent = 'Поздравляем с выигрышем!';
            
            NexusGame.playSound('sound-win');
            
            // Анимация падающих монет
            this.createCoinAnimation();
        } else {
            // Проигрыш
            resultIcon.innerHTML = '<i class="fas fa-times-circle"></i>';
            resultTitle.textContent = '😔 ПРОИГРЫШ';
            resultTitle.style.color = '#d63031';
            resultAmount.textContent = 'Попробуйте ещё раз!';
            resultAmount.style.color = '#d63031';
            resultMultiplier.textContent = 'Удача на вашей стороне!';
            resultDetails.textContent = 'Не отчаивайтесь, удача переменчива!';
            
            NexusGame.playSound('sound-lose');
        }
        
        // Обновляем баланс
        if (data.new_balance_nc !== undefined) {
            NexusGame.state.balance_nc = data.new_balance_nc;
            NexusGame.updateBalanceDisplay();
            resultNewBalance.textContent = `${NexusGame.formatNumber(data.new_balance_nc)} ${NexusGame.config.NC_SYMBOL}`;
        }
        
        // Опыт
        const expGained = Math.floor((data.bet_amount || 10) * 0.1);
        resultExp.textContent = `+${expGained}`;
        
        // Показываем модальное окно
        NexusGame.showModal('result-modal');
    },

    createCoinAnimation() {
        const container = document.getElementById('app');
        if (!container) return;
        
        for (let i = 0; i < 15; i++) {
            const coin = document.createElement('div');
            coin.className = 'coin-animation';
            coin.innerHTML = '⚡';
            coin.style.cssText = `
                position: fixed;
                top: 50%;
                left: 50%;
                font-size: 24px;
                z-index: 10001;
                pointer-events: none;
                animation: coinFall ${0.5 + Math.random() * 0.5}s ease-out forwards;
            `;
            
            // Случайное направление
            const angle = Math.random() * Math.PI * 2;
            const distance = 100 + Math.random() * 200;
            
            coin.style.setProperty('--end-x', `${Math.cos(angle) * distance}px`);
            coin.style.setProperty('--end-y', `${Math.sin(angle) * distance}px`);
            
            container.appendChild(coin);
            
            // Удаляем после анимации
            setTimeout(() => coin.remove(), 1000);
        }
    },

    // Загрузка истории игр
    async loadGameHistory() {
        if (!NexusGame.state.user) return;
        
        try {
            const response = await fetch(NexusGame.config.API_URL + '/api/user/games', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: NexusGame.state.user.id,
                    limit: 20
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                // Здесь можно обновить отображение истории в интерфейсе
                console.log('История игр загружена:', data.games.length, 'игр');
            }
        } catch (error) {
            console.error('Ошибка загрузки истории игр:', error);
        }
    },

    // Загрузка истории краша
    async loadCrashHistory() {
        try {
            const response = await fetch(NexusGame.config.API_URL + '/api/game/crash/history');
            const data = await response.json();
            
            if (data.success && data.history) {
                this.displayCrashHistory(data.history);
            }
        } catch (error) {
            console.error('Ошибка загрузки истории краша:', error);
            // Демо данные
            const demoHistory = [
                { multiplier: 1.45, crashed: true },
                { multiplier: 2.18, crashed: true },
                { multiplier: 1.12, crashed: true },
                { multiplier: 5.67, crashed: true },
                { multiplier: 1.89, crashed: true }
            ];
            this.displayCrashHistory(demoHistory);
        }
    },

    displayCrashHistory(history) {
        const container = document.getElementById('crash-history');
        if (!container) return;
        
        container.innerHTML = history.map((item, index) => `
            <div class="history-item ${item.crashed ? 'crashed' : 'cashed'}">
                <span class="history-multiplier">${item.multiplier.toFixed(2)}x</span>
                <span class="history-status">${item.crashed ? '💥 Краш' : '💰 Забрали'}</span>
            </div>
        `).join('');
    },

    addToCrashHistory(multiplier, cashedOut) {
        const container = document.getElementById('crash-history');
        if (!container) return;
        
        const item = document.createElement('div');
        item.className = `history-item ${cashedOut ? 'cashed' : 'crashed'}`;
        item.innerHTML = `
            <span class="history-multiplier">${multiplier.toFixed(2)}x</span>
            <span class="history-status">${cashedOut ? '💰 Забрали' : '💥 Краш'}</span>
        `;
        
        // Добавляем в начало
        container.insertBefore(item, container.firstChild);
        
        // Ограничиваем количество
        const items = container.querySelectorAll('.history-item');
        if (items.length > 10) {
            container.removeChild(items[items.length - 1]);
        }
    },

    // Анимация для костей
    createDiceAnimation() {
        const style = document.createElement('style');
        style.textContent = `
            @keyframes rollDice {
                0% { transform: rotateX(0) rotateY(0); }
                25% { transform: rotateX(180deg) rotateY(90deg); }
                50% { transform: rotateX(360deg) rotateY(180deg); }
                75% { transform: rotateX(540deg) rotateY(270deg); }
                100% { transform: rotateX(720deg) rotateY(360deg); }
            }
            
            .rolling {
                animation: rollDice 1s linear;
            }
            
            @keyframes coinFall {
                0% {
                    transform: translate(0, 0) scale(1);
                    opacity: 1;
                }
                100% {
                    transform: translate(var(--end-x, 100px), var(--end-y, 100px)) scale(0);
                    opacity: 0;
                }
            }
            
            .coin-animation {
                animation: coinFall 1s ease-out forwards;
            }
            
            .crash-text {
                animation: blink 0.5s infinite;
                color: #d63031;
            }
            
            @keyframes blink {
                0%, 100% { opacity: 1; }
                50% { opacity: 0.5; }
            }
        `;
        document.head.appendChild(style);
    }
};

// Инициализация при загрузке
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        Games.init();
        Games.createDiceAnimation();
    });
} else {
    Games.init();
    Games.createDiceAnimation();
}

// Глобальные функции
window.spinSlots = () => Games.spinSlots();
window.playDice = (prediction) => Games.playDice(prediction);
window.startCrash = () => Games.startCrash();
window.cashOut = () => Games.cashOut();
