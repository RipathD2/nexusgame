// Nexus Game - Полный сервер
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Настройки
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// База данных
const users = new Map();
const games = [];
const promocodes = new Map();

// Владелец
users.set('6720463032', {
    id: '6720463032',
    username: 'RipathD2',
    first_name: 'Владелец',
    balance_nc: 999999999,
    balance_nd: 9999,
    level: 100,
    experience: 999999,
    total_wins: 9999,
    total_losses: 0,
    total_bets: 9999,
    total_wagered: 999999999,
    is_admin: true,
    is_owner: true,
    created_at: new Date().toISOString(),
    last_login: new Date().toISOString()
});

// API Endpoints

// 1. Проверка сервера
app.get('/health', (req, res) => {
    res.json({
        status: 'healthy',
        name: 'Nexus Game',
        version: '2.0.0',
        owner: '@RipathD2',
        users: users.size,
        games: games.length,
        uptime: process.uptime()
    });
});

// 2. Данные пользователя
app.post('/api/user/data', (req, res) => {
    const { telegram_id, username, first_name } = req.body;
    
    if (!telegram_id) {
        return res.json({ error: 'Требуется Telegram ID' });
    }
    
    const userId = String(telegram_id);
    const isOwner = userId === '6720463032';
    
    let user = users.get(userId);
    
    if (!user) {
        user = {
            id: userId,
            username: username || `user_${Date.now()}`,
            first_name: first_name || 'Игрок',
            balance_nc: isOwner ? 999999999 : 10000,
            balance_nd: isOwner ? 9999 : 1.0,
            level: 1,
            experience: 0,
            total_wins: 0,
            total_losses: 0,
            total_bets: 0,
            total_wagered: 0,
            is_admin: isOwner,
            is_owner: isOwner,
            created_at: new Date().toISOString(),
            last_login: new Date().toISOString()
        };
        users.set(userId, user);
    } else {
        user.last_login = new Date().toISOString();
        if (username) user.username = username;
        if (first_name) user.first_name = first_name;
    }
    
    res.json({
        success: true,
        user: user
    });
});

// 3. Играть
app.post('/api/game/play', (req, res) => {
    const { user_id, game_type, bet_amount } = req.body;
    
    const userId = String(user_id);
    const user = users.get(userId);
    
    if (!user) {
        return res.json({ error: 'Пользователь не найден' });
    }
    
    const bet = parseFloat(bet_amount) || 10;
    
    if (bet > user.balance_nc && !user.is_owner) {
        return res.json({ error: 'Недостаточно NC' });
    }
    
    // Логика игры
    const gamesConfig = {
        slots: { win: 0.45, multiplier: 1.95 },
        dice: { win: 0.5, multiplier: 1.98 },
        crash: { win: 0.49, multiplier: Math.random() * 99 + 1 }
    };
    
    const config = gamesConfig[game_type] || gamesConfig.slots;
    const win = Math.random() < config.win;
    const winAmount = win ? bet * config.multiplier : 0;
    
    // Обновляем баланс
    if (!user.is_owner) {
        user.balance_nc = user.balance_nc - bet + winAmount;
    }
    
    // Статистика
    user.total_bets++;
    user.total_wagered += bet;
    
    if (win) {
        user.total_wins++;
        user.experience += bet * 0.1;
        if (user.experience >= user.level * 100) {
            user.level++;
            user.experience = 0;
        }
    } else {
        user.total_losses++;
    }
    
    // Сохраняем игру
    games.push({
        user_id: userId,
        game_type: game_type,
        bet: bet,
        win: win,
        win_amount: winAmount,
        multiplier: win ? config.multiplier : 0,
        time: new Date().toISOString()
    });
    
    res.json({
        success: true,
        win: win,
        win_amount: winAmount,
        multiplier: win ? config.multiplier : 0,
        new_balance_nc: user.balance_nc,
        level: user.level,
        experience: Math.floor(user.experience)
    });
});

// 4. Админ статистика
app.post('/api/admin/stats', (req, res) => {
    const { admin_id } = req.body;
    const admin = users.get(String(admin_id));
    
    if (!admin || !admin.is_admin) {
        return res.json({ error: 'Требуются права администратора' });
    }
    
    const totalNC = Array.from(users.values()).reduce((sum, u) => sum + u.balance_nc, 0);
    
    res.json({
        success: true,
        stats: {
            total_users: users.size,
            online_users: Math.floor(users.size * 0.7),
            total_games: games.length,
            total_nc: totalNC,
            promocodes: promocodes.size
        }
    });
});

// 5. Создать промокод
app.post('/api/admin/promocode/create', (req, res) => {
    const { admin_id, code, amount_nc, amount_nd } = req.body;
    const admin = users.get(String(admin_id));
    
    if (!admin || !admin.is_admin) {
        return res.json({ error: 'Требуются права администратора' });
    }
    
    const promocode = code.toUpperCase();
    
    if (promocodes.has(promocode)) {
        return res.json({ error: 'Промокод уже существует' });
    }
    
    promocodes.set(promocode, {
        code: promocode,
        amount_nc: parseFloat(amount_nc) || 0,
        amount_nd: parseFloat(amount_nd) || 0,
        uses: 0,
        max_uses: 100,
        created_by: admin_id,
        created_at: new Date().toISOString()
    });
    
    res.json({
        success: true,
        message: 'Промокод создан',
        promocode: promocodes.get(promocode)
    });
});

// 6. Активировать промокод
app.post('/api/promocode/activate', (req, res) => {
    const { user_id, code } = req.body;
    
    const userId = String(user_id);
    const user = users.get(userId);
    const promocode = promocodes.get(code.toUpperCase());
    
    if (!user) {
        return res.json({ error: 'Пользователь не найден' });
    }
    
    if (!promocode) {
        return res.json({ error: 'Промокод не найден' });
    }
    
    if (promocode.uses >= promocode.max_uses) {
        return res.json({ error: 'Промокод закончился' });
    }
    
    // Начисляем
    user.balance_nc += promocode.amount_nc;
    user.balance_nd += promocode.amount_nd;
    promocode.uses++;
    
    res.json({
        success: true,
        message: 'Промокод активирован!',
        received_nc: promocode.amount_nc,
        received_nd: promocode.amount_nd,
        new_balance_nc: user.balance_nc,
        new_balance_nd: user.balance_nd
    });
});

// Все остальные запросы → index.html
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Запуск
app.listen(PORT, () => {
    console.log(`
╔═══════════════════════════════════════╗
║        🎮 NEXUS GAME v2.0            ║
║        Сервер запущен!                ║
╚═══════════════════════════════════════╝
🌐 Порт: ${PORT}
👑 Владелец: @RipathD2
📊 Пользователей: ${users.size}
✅ Готов к работе!
    `);
});
