// Nexus Game - Основной сервер
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Настройки
app.use(cors());
app.use(express.json());

// Статические файлы
app.use(express.static('public'));

// Проверка сервера
app.get('/health', (req, res) => {
    res.json({
        status: 'OK',
        name: 'Nexus Game',
        version: '1.0.0',
        time: new Date().toISOString()
    });
});

// API для пользователя
app.post('/api/user/data', (req, res) => {
    const { telegram_id, username, first_name } = req.body;
    
    const user = {
        id: telegram_id || 'demo',
        username: username || 'player',
        first_name: first_name || 'Игрок',
        balance_nc: telegram_id === '6720463032' ? 999999999 : 10000,
        balance_nd: telegram_id === '6720463032' ? 9999 : 1.0,
        level: 1,
        is_admin: telegram_id === '6720463032',
        is_owner: telegram_id === '6720463032'
    };
    
    res.json({ success: true, user });
});

// API для игры
app.post('/api/game/play', (req, res) => {
    const { user_id, bet_amount } = req.body;
    
    const bet = parseFloat(bet_amount) || 10;
    const win = Math.random() > 0.55;
    const multiplier = win ? 1.95 : 0;
    const winAmount = win ? bet * multiplier : 0;
    
    res.json({
        success: true,
        win,
        win_amount: winAmount,
        multiplier,
        new_balance_nc: 10000 - bet + winAmount
    });
});

// Все остальные запросы → index.html
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../public', 'index.html'));
});

// Запуск сервера
app.listen(PORT, () => {
    console.log(`
╔═══════════════════════════════════════╗
║        🎮 NEXUS GAME SERVER           ║
║           Запущен!                    ║
╚═══════════════════════════════════════╝

🌐 Сервер: http://localhost:${PORT}
📊 Проверка: http://localhost:${PORT}/health
👑 Владелец: Telegram ID 6720463032

✅ Готов к работе!
    `);
});
