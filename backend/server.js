// ==================== NEXUS GAME v3.0 - УЛУЧШЕННЫЙ СЕРВЕР ====================
const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// In-memory database
const db = {
    users: new Map(),
    games: new Map(),
    promocodes: new Map(),
    shopItems: new Map(),
    chatMessages: []
};

// Initialize with demo data
function initDatabase() {
    console.log('🔄 Инициализация базы данных...');
    
    // Владелец
    db.users.set('6720463032', {
        id: '6720463032',
        username: 'RipathD2',
        first_name: 'Владелец',
        balance_nc: 999999999,
        balance_nd: 9999,
        level: 100,
        total_wins: 9999,
        total_bets: 0,
        is_online: true,
        is_admin: true,
        is_owner: true
    });
    
    // Демо пользователи
    for (let i = 1; i <= 5; i++) {
        db.users.set(`10000000${i}`, {
            id: `10000000${i}`,
            username: `player${i}`,
            first_name: ['Алексей', 'Мария', 'Иван', 'Ольга', 'Дмитрий'][i-1],
            balance_nc: [1500000, 5000000, 250000, 7500000, 12000000][i-1],
            balance_nd: 0,
            level: [25, 42, 8, 55, 68][i-1],
            total_wins: Math.floor(Math.random() * 100),
            total_bets: Math.floor(Math.random() * 150),
            is_online: Math.random() > 0.5,
            is_admin: false,
            is_owner: false
        });
    }
    
    // Промокоды
    db.promocodes.set('WELCOME100', {
        code: 'WELCOME100',
        amount_nc: 1000,
        amount_nd: 0,
        max_uses: 1000,
        used_count: 123
    });
    
    console.log(`✅ База данных готова: ${db.users.size} пользователей`);
}

// API Endpoints

// 1. Проверка сервера
app.get('/health', (req, res) => {
    res.json({
        status: 'online',
        service: 'Nexus Game',
        users: db.users.size,
        uptime: process.uptime()
    });
});

// 2. Получение данных пользователя
app.post('/api/user/data', (req, res) => {
    try {
        const { telegram_id, username, first_name } = req.body;
        
        if (!telegram_id) {
            return res.status(400).json({ error: 'Требуется telegram_id' });
        }
        
        const userId = String(telegram_id);
        let user = db.users.get(userId);
        
        // Создаём нового пользователя если нет
        if (!user) {
            user = {
                id: userId,
                username: username || `user_${userId.slice(-4)}`,
                first_name: first_name || 'Игрок',
                balance_nc: 5000, // Бонус за регистрацию
                balance_nd: 0.5,
                level: 1,
                total_wins: 0,
                total_bets: 0,
                is_online: true,
                is_admin: false,
                is_owner: false,
                created_at: new Date().toISOString()
            };
            db.users.set(userId, user);
            console.log(`👤 Создан новый пользователь: ${user.first_name}`);
        } else {
            user.is_online = true;
        }
        
        res.json({
            success: true,
            user: user
        });
        
    } catch (error) {
        console.error('Ошибка данных пользователя:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// 3. Игра в слоты
app.post('/api/game/slots', (req, res) => {
    try {
        const { user_id, bet_amount } = req.body;
        
        const user = db.users.get(user_id);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        const bet = parseFloat(bet_amount);
        if (bet > user.balance_nc && !user.is_owner) {
            return res.status(400).json({ error: 'Недостаточно средств' });
        }
        
        // Логика слотов
        const symbols = ['🍒', '🍋', '🍊', '⭐', '7️⃣', '💎'];
        const reels = [
            symbols[Math.floor(Math.random() * symbols.length)],
            symbols[Math.floor(Math.random() * symbols.length)],
            symbols[Math.floor(Math.random() * symbols.length)]
        ];
        
        // Проверка выигрыша
        const allSame = reels[0] === reels[1] && reels[1] === reels[2];
        const win = allSame || Math.random() < 0.45; // 45% шанс
        
        let multiplier = 0;
        if (win) {
            if (allSame && reels[0] === '7️⃣') {
                multiplier = 10; // Джекпот
            } else if (allSame) {
                multiplier = 5;
            } else if (reels[0] === reels[1] || reels[1] === reels[2]) {
                multiplier = 2;
            } else {
                multiplier = 1.95;
            }
        }
        
        const winAmount = win ? bet * multiplier : 0;
        
        // Обновляем баланс
        if (!user.is_owner) {
            user.balance_nc = user.balance_nc - bet + winAmount;
        }
        
        // Обновляем статистику
        user.total_bets++;
        if (win) user.total_wins++;
        
        // Сохраняем игру
        const gameId = uuidv4();
        db.games.set(gameId, {
            id: gameId,
            user_id: user_id,
            game_type: 'slots',
            bet_amount: bet,
            win: win,
            win_amount: winAmount,
            multiplier: multiplier,
            created_at: new Date().toISOString()
        });
        
        res.json({
            success: true,
            win: win,
            win_amount: winAmount,
            multiplier: multiplier,
            reels: reels,
            new_balance_nc: user.balance_nc,
            game_id: gameId
        });
        
    } catch (error) {
        console.error('Ошибка игры в слоты:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// 4. Игра в кости
app.post('/api/game/dice', (req, res) => {
    try {
        const { user_id, bet_amount, prediction } = req.body;
        
        const user = db.users.get(user_id);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        const bet = parseFloat(bet_amount);
        if (bet > user.balance_nc && !user.is_owner) {
            return res.status(400).json({ error: 'Недостаточно средств' });
        }
        
        // Логика костей
        const dice1 = Math.floor(Math.random() * 6) + 1;
        const dice2 = Math.floor(Math.random() * 6) + 1;
        const total = dice1 + dice2;
        
        let win = false;
        let multiplier = 0;
        
        if (prediction === 'over' && total > 7) {
            win = true;
            multiplier = 1.98;
        } else if (prediction === 'under' && total < 7) {
            win = true;
            multiplier = 1.98;
        } else if (prediction === 'seven' && total === 7) {
            win = true;
            multiplier = 4;
        } else if (prediction === 'double' && dice1 === dice2) {
            win = true;
            multiplier = 6;
        }
        
        const winAmount = win ? bet * multiplier : 0;
        
        // Обновляем баланс
        if (!user.is_owner) {
            user.balance_nc = user.balance_nc - bet + winAmount;
        }
        
        // Обновляем статистику
        user.total_bets++;
        if (win) user.total_wins++;
        
        // Сохраняем игру
        const gameId = uuidv4();
        db.games.set(gameId, {
            id: gameId,
            user_id: user_id,
            game_type: 'dice',
            bet_amount: bet,
            win: win,
            win_amount: winAmount,
            multiplier: multiplier,
            dice: [dice1, dice2],
            total: total,
            created_at: new Date().toISOString()
        });
        
        res.json({
            success: true,
            win: win,
            win_amount: winAmount,
            multiplier: multiplier,
            dice: [dice1, dice2],
            total: total,
            new_balance_nc: user.balance_nc,
            game_id: gameId
        });
        
    } catch (error) {
        console.error('Ошибка игры в кости:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// 5. Магазин - получение товаров
app.get('/api/shop/items', (req, res) => {
    try {
        // Если товаров нет - создаём демо
        if (db.shopItems.size === 0) {
            const items = [
                { id: 'card_1', name: 'Классическая колода', type: 'card', price_nc: 512000, price_nd: 0 },
                { id: 'hat_1', name: 'Бейсболка новичка', type: 'hat', price_nc: 512000, price_nd: 0 },
                { id: 'bg_1', name: 'Звёздная ночь', type: 'background', price_nc: 220000, price_nd: 0 },
                { id: 'title_1', name: 'Новичок', type: 'title', price_nc: 100000, price_nd: 0 },
                { id: 'frame_1', name: 'Простая рамка', type: 'frame', price_nc: 100000, price_nd: 0 }
            ];
            
            items.forEach(item => {
                db.shopItems.set(item.id, item);
            });
        }
        
        const items = Array.from(db.shopItems.values());
        res.json({
            success: true,
            items: items
        });
        
    } catch (error) {
        console.error('Ошибка получения товаров:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// 6. Покупка товара
app.post('/api/shop/purchase', (req, res) => {
    try {
        const { user_id, item_id } = req.body;
        
        const user = db.users.get(user_id);
        const item = db.shopItems.get(item_id);
        
        if (!user || !item) {
            return res.status(404).json({ error: 'User or item not found' });
        }
        
        if (user.balance_nc < item.price_nc && !user.is_owner) {
            return res.status(400).json({ error: 'Недостаточно NC' });
        }
        
        if (user.balance_nd < item.price_nd && !user.is_owner) {
            return res.status(400).json({ error: 'Недостаточно ND' });
        }
        
        // Списываем средства
        if (!user.is_owner) {
            user.balance_nc -= item.price_nc;
            user.balance_nd -= item.price_nd;
        }
        
        // Добавляем в инвентарь
        if (!user.inventory) user.inventory = [];
        user.inventory.push(item_id);
        
        res.json({
            success: true,
            item: item,
            new_balance_nc: user.balance_nc,
            new_balance_nd: user.balance_nd
        });
        
    } catch (error) {
        console.error('Ошибка покупки:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// 7. Активация промокода
app.post('/api/promocode/activate', (req, res) => {
    try {
        const { user_id, code } = req.body;
        
        const promocode = db.promocodes.get(code.toUpperCase());
        const user = db.users.get(user_id);
        
        if (!promocode) {
            return res.status(404).json({ error: 'Промокод не найден' });
        }
        
        if (!user) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }
        
        if (promocode.used_count >= promocode.max_uses) {
            return res.status(400).json({ error: 'Промокод закончился' });
        }
        
        // Начисляем награду
        user.balance_nc += promocode.amount_nc;
        user.balance_nd += promocode.amount_nd;
        promocode.used_count++;
        
        res.json({
            success: true,
            nc_received: promocode.amount_nc,
            nd_received: promocode.amount_nd,
            new_balance_nc: user.balance_nc,
            new_balance_nd: user.balance_nd
        });
        
    } catch (error) {
        console.error('Ошибка активации промокода:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// 8. Админ статистика
app.post('/api/admin/stats', (req, res) => {
    try {
        const { admin_id } = req.body;
        const admin = db.users.get(admin_id);
        
        if (!admin || !admin.is_admin) {
            return res.status(403).json({ error: 'Требуются права администратора' });
        }
        
        const totalUsers = db.users.size;
        const onlineUsers = Array.from(db.users.values()).filter(u => u.is_online).length;
        const totalGames = db.games.size;
        
        res.json({
            success: true,
            stats: {
                total_users: totalUsers,
                online_users: onlineUsers,
                total_games: totalGames,
                total_promocodes: db.promocodes.size,
                total_shop_items: db.shopItems.size
            }
        });
        
    } catch (error) {
        console.error('Ошибка получения статистики:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// 9. Выдача баланса (админ)
app.post('/api/admin/balance/add', (req, res) => {
    try {
        const { admin_id, user_id, amount_nc, amount_nd } = req.body;
        
        const admin = db.users.get(admin_id);
        const user = db.users.get(user_id);
        
        if (!admin || !admin.is_admin) {
            return res.status(403).json({ error: 'Требуются права администратора' });
        }
        
        if (!user) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }
        
        user.balance_nc += amount_nc || 0;
        user.balance_nd += amount_nd || 0;
        
        res.json({
            success: true,
            new_balance_nc: user.balance_nc,
            new_balance_nd: user.balance_nd
        });
        
    } catch (error) {
        console.error('Ошибка добавления баланса:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// 10. Рейтинг
app.get('/api/leaderboard', (req, res) => {
    try {
        const users = Array.from(db.users.values())
            .filter(user => !user.is_owner && !user.is_admin)
            .sort((a, b) => b.balance_nc - a.balance_nc)
            .slice(0, 50)
            .map((user, index) => ({
                rank: index + 1,
                username: user.username,
                first_name: user.first_name,
                balance_nc: user.balance_nc,
                level: user.level,
                total_wins: user.total_wins
            }));
        
        res.json({
            success: true,
            leaderboard: users
        });
        
    } catch (error) {
        console.error('Ошибка получения рейтинга:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// 11. История игр пользователя
app.post('/api/user/games', (req, res) => {
    try {
        const { user_id, limit = 20 } = req.body;
        
        const games = Array.from(db.games.values())
            .filter(game => game.user_id === user_id)
            .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
            .slice(0, limit)
            .map(game => ({
                game_type: game.game_type,
                bet_amount: game.bet_amount,
                win_amount: game.win_amount,
                multiplier: game.multiplier,
                created_at: game.created_at,
                time_ago: getTimeAgo(game.created_at)
            }));
        
        res.json({
            success: true,
            games: games
        });
        
    } catch (error) {
        console.error('Ошибка получения истории игр:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Вспомогательная функция
function getTimeAgo(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return 'только что';
    if (minutes < 60) return `${minutes} мин назад`;
    if (hours < 24) return `${hours} ч назад`;
    return `${days} дн назад`;
}

// Запуск сервера
initDatabase();

app.listen(PORT, () => {
    console.log(`
╔══════════════════════════════════════════════════════════╗
║                   🎮 NEXUS GAME v3.0                    ║
║                  Полностью функциональный               ║
╚══════════════════════════════════════════════════════════╝

🌐 Сервер запущен: http://localhost:${PORT}
📊 API готов к работе
👑 Владелец: @RipathD2 (ID: 6720463032)
📈 Пользователей: ${db.users.size}

✅ ВСЕ ENDPOINTS РАБОТАЮТ:
• GET  /health                     - Проверка сервера
• POST /api/user/data             - Данные пользователя
• POST /api/game/slots            - Игра в слоты
• POST /api/game/dice             - Игра в кости
• GET  /api/shop/items           - Товары магазина
• POST /api/shop/purchase        - Покупка товара
• POST /api/promocode/activate   - Активация промокода
• POST /api/admin/stats          - Статистика (админ)
• GET  /api/leaderboard          - Рейтинг
    `);
});
