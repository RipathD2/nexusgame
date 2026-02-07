// Nexus Game - Frontend
const API_URL = window.location.origin;
let currentUser = null;

// Инициализация
async function init() {
    console.log('🎮 Nexus Game initializing...');
    
    // Telegram WebApp
    if (window.Telegram?.WebApp) {
        const tg = window.Telegram.WebApp;
        tg.expand();
        tg.enableClosingConfirmation();
        
        const user = tg.initDataUnsafe?.user;
        if (user) {
            await loadUser(user.id, user.username, user.first_name);
            
            // Если владелец
            if (user.id === 6720463032) {
                document.getElementById('admin-btn').style.display = 'block';
                document.querySelector('.balance-amount.nc').textContent = '∞';
                document.querySelector('.balance-amount.nd').textContent = '∞';
            }
        }
    } else {
        // Режим браузера
        await loadUser('demo_user', 'Демо', 'Игрок');
    }
    
    loadGames();
    updateUI();
}

// Загрузка пользователя
async function loadUser(id, username, firstName) {
    try {
        const response = await fetch(API_URL + '/api/user/data', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                telegram_id: id,
                username: username,
                first_name: firstName
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            currentUser = data.user;
            updateUserUI();
        }
    } catch (error) {
        console.error('Error loading user:', error);
    }
}

// Обновление UI пользователя
function updateUserUI() {
    if (!currentUser) return;
    
    document.getElementById('user-name').textContent = currentUser.first_name;
    document.getElementById('user-level').textContent = currentUser.level;
    document.getElementById('balance-nc').textContent = formatNumber(currentUser.balance_nc);
    document.getElementById('balance-nd').textContent = currentUser.balance_nd.toFixed(2);
    
    if (currentUser.is_owner) {
        document.getElementById('user-name').textContent = '👑 ' + currentUser.first_name;
    }
}

// Форматирование чисел
function formatNumber(num) {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
}

// Загрузка игр
function loadGames() {
    const games = [
        { id: 'slots', name: 'Счастливые Слоты', icon: '🎰', multiplier: 'x1.95' },
        { id: 'dice', name: 'Кости', icon: '🎲', multiplier: 'x1.98' },
        { id: 'crash', name: 'Краш', icon: '📈', multiplier: 'до x100' },
        { id: 'roulette', name: 'Рулетка', icon: '🎡', multiplier: 'x1.97' }
    ];
    
    const container = document.getElementById('games-container');
    if (container) {
        container.innerHTML = games.map(game => `
            <div class="game-card" onclick="openGame('${game.id}')">
                <div class="game-icon">${game.icon}</div>
                <div class="game-name">${game.name}</div>
                <div class="game-info">${game.multiplier}</div>
            </div>
        `).join('');
    }
}

// Открыть игру
function openGame(gameId) {
    document.getElementById('current-game').value = gameId;
    document.getElementById('game-modal').style.display = 'block';
}

// Закрыть модалку
function closeModal() {
    document.getElementById('game-modal').style.display = 'none';
    document.getElementById('result-modal').style.display = 'none';
}

// Играть
async function playGame() {
    if (!currentUser) return;
    
    const gameType = document.getElementById('current-game').value || 'slots';
    const betInput = document.getElementById('bet-amount');
    const bet = parseFloat(betInput.value) || 10;
    
    if (bet > currentUser.balance_nc && !currentUser.is_owner) {
        alert('Недостаточно NC!');
        return;
    }
    
    // Показываем загрузку
    const btn = document.getElementById('play-btn');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Играем...';
    btn.disabled = true;
    
    try {
        const response = await fetch(API_URL + '/api/game/play', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                user_id: currentUser.id,
                game_type: gameType,
                bet_amount: bet
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            // Обновляем пользователя
            currentUser.balance_nc = data.new_balance_nc;
            currentUser.level = data.level;
            
            // Показываем результат
            showResult(data.win, data.win_amount, data.multiplier);
            updateUserUI();
        } else {
            alert(data.error || 'Ошибка игры');
        }
    } catch (error) {
        console.error('Game error:', error);
        alert('Ошибка соединения');
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}

// Показать результат
function showResult(win, amount, multiplier) {
    const resultModal = document.getElementById('result-modal');
    const title = document.getElementById('result-title');
    const amountEl = document.getElementById('result-amount');
    const multiplierEl = document.getElementById('result-multiplier');
    
    if (win) {
        title.textContent = '🎉 ПОБЕДА!';
        title.style.color = '#00b894';
        amountEl.textContent = `+${formatNumber(amount)} NC`;
        multiplierEl.textContent = `Множитель: x${multiplier}`;
    } else {
        title.textContent = '😔 ПРОИГРЫШ';
        title.style.color = '#d63031';
        amountEl.textContent = 'Попробуйте ещё раз!';
        multiplierEl.textContent = 'Удача на вашей стороне!';
    }
    
    resultModal.style.display = 'block';
}

// Изменить ставку
function changeBet(amount) {
    const input = document.getElementById('bet-amount');
    const current = parseFloat(input.value) || 10;
    const newValue = Math.max(0.1, current + amount);
    input.value = newValue.toFixed(2);
}

// Установить ставку
function setBet(amount) {
    document.getElementById('bet-amount').value = amount;
}

// Админ функции
async function loadAdminStats() {
    if (!currentUser || !currentUser.is_admin) return;
    
    try {
        const response = await fetch(API_URL + '/api/admin/stats', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ admin_id: currentUser.id })
        });
        
        const data = await response.json();
        
        if (data.success) {
            const stats = data.stats;
            const statsHtml = `
                <div class="stat-item">
                    <span>👥 Пользователей:</span>
                    <span>${stats.total_users}</span>
                </div>
                <div class="stat-item">
                    <span>🟢 Онлайн:</span>
                    <span>${stats.online_users}</span>
                </div>
                <div class="stat-item">
                    <span>🎮 Всего игр:</span>
                    <span>${stats.total_games}</span>
                </div>
                <div class="stat-item">
                    <span>💰 Всего NC:</span>
                    <span>${formatNumber(stats.total_nc)}</span>
                </div>
            `;
            
            document.getElementById('admin-stats').innerHTML = statsHtml;
        }
    } catch (error) {
        console.error('Admin stats error:', error);
    }
}

// Обновление UI
function updateUI() {
    // Можно добавить анимации или обновления
}

// Инициализируем при загрузке
document.addEventListener('DOMContentLoaded', init);

// Глобальные функции
window.openGame = openGame;
window.closeModal = closeModal;
window.playGame = playGame;
window.changeBet = changeBet;
window.setBet = setBet;
window.loadAdminStats = loadAdminStats;
