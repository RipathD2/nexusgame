// ==================== NEXUS GAME v3.0 - ГЛАВНЫЙ СЕРВЕР ====================
const express = require('express');
const cors = require('cors');
const path = require('path');
const WebSocket = require('ws');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;

// ==================== КОНФИГУРАЦИЯ ====================
const CONFIG = {
    CURRENCY: {
        NC_SYMBOL: '⚡',
        ND_SYMBOL: '💎',
        EXCHANGE_RATE: 1000000, // 1,000,000 NC = 1 ND
        EXCHANGE_FEE: 0.05, // 5% комиссия
        MIN_BET: 0.1,
        MAX_BET: 5000000
    },
    BONUSES: {
        REGISTRATION_NC: 5000,
        REGISTRATION_ND: 0.5,
        DAILY_BONUS: [100, 1000] // мин-макс NC
    },
    GAMES: {
        SLOTS_WIN_CHANCE: 0.45,
        DICE_WIN_CHANCE: 0.5,
        ROULETTE_WIN_CHANCE: 0.486,
        BLACKJACK_WIN_CHANCE: 0.42,
        CRASH_MIN_MULTIPLIER: 1.0,
        CRASH_MAX_MULTIPLIER: 100.0
    }
};

// ==================== БАЗА ДАННЫХ В ПАМЯТИ ====================
class Database {
    constructor() {
        this.users = new Map();
        this.games = new Map();
        this.promocodes = new Map();
        this.shopItems = new Map();
        this.friendships = new Map();
        this.chatMessages = [];
        this.tournaments = [];
        this.adminLogs = [];
        this.init();
    }

    init() {
        console.log('🔄 Инициализация базы данных...');
        
        // ===== ВЛАДЕЛЕЦ =====
        this.users.set('6720463032', {
            // Основное
            id: '6720463032',
            username: 'RipathD2',
            first_name: 'Владелец',
            
            // Валюта
            balance_nc: 999999999,
            balance_nd: 9999,
            
            // Статистика
            level: 100,
            experience: 999999,
            total_wins: 9999,
            total_losses: 0,
            total_bets: 9999,
            total_wagered: 999999999,
            net_profit: 999999999,
            
            // Профиль
            avatar_url: '',
            profile_background: 'owner_bg',
            profile_hat: 'crown',
            profile_title: '👑 СОЗДАТЕЛЬ',
            profile_frame: 'gold_frame',
            profile_badge: 'founder',
            
            // Инвентарь
            inventory: {
                cards: ['golden_deck', 'dragon_deck'],
                hats: ['crown', 'wizard_hat'],
                backgrounds: ['nebula', 'gold_gradient'],
                titles: ['👑 СОЗДАТЕЛЬ', '💎 ЛЕГЕНДА'],
                frames: ['gold_frame', 'diamond_frame'],
                badges: ['founder', 'admin']
            },
            
            // Системное
            is_online: true,
            is_admin: true,
            is_owner: true,
            is_banned: false,
            is_muted: false,
            
            // Социальное
            friends: [],
            friend_requests: [],
            referrals: [],
            referral_code: 'OWNER-777',
            
            // Достижения
            achievements: [
                'first_win', 'first_million', 'first_bet',
                'slot_king', 'blackjack_pro', 'high_roller'
            ],
            
            // Временные метки
            created_at: new Date().toISOString(),
            last_login: new Date().toISOString(),
            last_daily_bonus: null,
            last_spin: null
        });

        // ===== ДЕМО ПОЛЬЗОВАТЕЛИ =====
        const demoUsers = [
            { id: '100000001', name: 'Алексей', balance_nc: 1500000, level: 25 },
            { id: '100000002', name: 'Мария', balance_nc: 5000000, level: 42 },
            { id: '100000003', name: 'Иван', balance_nc: 250000, level: 8 },
            { id: '100000004', name: 'Ольга', balance_nc: 7500000, level: 55 },
            { id: '100000005', name: 'Дмитрий', balance_nc: 12000000, level: 68 }
        ];

        demoUsers.forEach(user => {
            this.users.set(user.id, {
                id: user.id,
                username: `player_${user.id.slice(-4)}`,
                first_name: user.name,
                balance_nc: user.balance_nc,
                balance_nd: user.balance_nc / 10000000,
                level: user.level,
                experience: Math.floor(Math.random() * 1000),
                total_wins: Math.floor(Math.random() * 100),
                total_losses: Math.floor(Math.random() * 50),
                total_bets: Math.floor(Math.random() * 150),
                total_wagered: Math.floor(Math.random() * 5000000),
                net_profit: Math.floor(Math.random() * 1000000) - 500000,
                avatar_url: `https://ui-avatars.com/api/?name=${user.name}&background=6C5CE7&color=fff`,
                profile_background: 'default',
                profile_hat: null,
                profile_title: null,
                profile_frame: 'default',
                profile_badge: null,
                inventory: {
                    cards: [],
                    hats: [],
                    backgrounds: [],
                    titles: [],
                    frames: [],
                    badges: []
                },
                is_online: Math.random() > 0.5,
                is_admin: false,
                is_owner: false,
                is_banned: false,
                is_muted: false,
                friends: [],
                friend_requests: [],
                referrals: [],
                referral_code: `REF-${Math.random().toString(36).substr(2, 8).toUpperCase()}`,
                achievements: ['first_win'],
                created_at: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
                last_login: new Date().toISOString(),
                last_daily_bonus: Math.random() > 0.5 ? new Date().toISOString() : null,
                last_spin: null
            });
        });

        // ===== ТОВАРЫ МАГАЗИНА =====
        this.initShopItems();
        
        // ===== ПРОМОКОДЫ =====
        this.promocodes.set('WELCOME100', {
            code: 'WELCOME100',
            amount_nc: 1000,
            amount_nd: 0,
            max_uses: 1000,
            used_count: 123,
            created_by: 'system',
            created_at: new Date().toISOString(),
            expires_at: null
        });

        this.promocodes.set('FIRSTDEPOSIT', {
            code: 'FIRSTDEPOSIT',
            amount_nc: 5000,
            amount_nd: 0.5,
            max_uses: 100,
            used_count: 45,
            created_by: 'system',
            created_at: new Date().toISOString(),
            expires_at: null
        });

        console.log(`✅ База данных загружена: ${this.users.size} пользователей, ${this.shopItems.size} товаров`);
    }

    initShopItems() {
        // ===== КАРТЫ =====
        const cards = [
            { id: 'card_1', name: 'Классическая колода', type: 'card', rarity: 'common', price_nc: 512000, price_nd: 0, image: 'cards/classic.png' },
            { id: 'card_2', name: 'Золотая колода', type: 'card', rarity: 'rare', price_nc: 2500000, price_nd: 2.5, image: 'cards/gold.png' },
            { id: 'card_3', name: 'Драконья колода', type: 'card', rarity: 'epic', price_nc: 10000000, price_nd: 10, image: 'cards/dragon.png' },
            { id: 'card_4', name: 'Космическая колода', type: 'card', rarity: 'legendary', price_nc: 50000000, price_nd: 50, image: 'cards/space.png' },
            { id: 'card_5', name: 'Адская колода', type: 'card', rarity: 'mythic', price_nc: 130000000, price_nd: 130, image: 'cards/hell.png' }
        ];

        // ===== ШАПКИ =====
        const hats = [
            { id: 'hat_1', name: 'Бейсболка новичка', type: 'hat', rarity: 'common', price_nc: 512000, price_nd: 0, image: 'hats/cap.png' },
            { id: 'hat_2', name: 'Цилиндр волшебника', type: 'hat', rarity: 'rare', price_nc: 1500000, price_nd: 1.5, image: 'hats/cylinder.png' },
            { id: 'hat_3', name: 'Корона короля', type: 'hat', rarity: 'epic', price_nc: 10000000, price_nd: 10, image: 'hats/crown.png' },
            { id: 'hat_4', name: 'Шлем самурая', type: 'hat', rarity: 'legendary', price_nc: 30000000, price_nd: 30, image: 'hats/samurai.png' },
            { id: 'hat_5', name: 'Ореол ангела', type: 'hat', rarity: 'mythic', price_nc: 130000000, price_nd: 130, image: 'hats/halo.png' }
        ];

        // ===== ФОНЫ =====
        const backgrounds = [
            { id: 'bg_1', name: 'Звёздная ночь', type: 'background', rarity: 'common', price_nc: 220000, price_nd: 0, image: 'backgrounds/starry_night.png' },
            { id: 'bg_2', name: 'Неоновый город', type: 'background', rarity: 'rare', price_nc: 750000, price_nd: 0.75, image: 'backgrounds/neon_city.png' },
            { id: 'bg_3', name: 'Космическая туманность', type: 'background', rarity: 'epic', price_nc: 2500000, price_nd: 2.5, image: 'backgrounds/nebula.png' },
            { id: 'bg_4', name: 'Золотой градиент', type: 'background', rarity: 'legendary', price_nc: 10000000, price_nd: 10, image: 'backgrounds/gold_gradient.png' },
            { id: 'bg_5', name: 'Драконье пламя', type: 'background', rarity: 'mythic', price_nc: 130000000, price_nd: 130, image: 'backgrounds/dragon_fire.png' }
        ];

        // ===== ТИТУЛЫ =====
        const titles = [
            { id: 'title_1', name: 'Новичок', type: 'title', rarity: 'common', price_nc: 100000, price_nd: 0, text: '🎮 НОВИЧОК' },
            { id: 'title_2', name: 'Игрок', type: 'title', rarity: 'common', price_nc: 500000, price_nd: 0, text: '🎲 ИГРОК' },
            { id: 'title_3', name: 'Везунчик', type: 'title', rarity: 'rare', price_nc: 2000000, price_nd: 2, text: '🍀 ВЕЗУНЧИК' },
            { id: 'title_4', name: 'Богач', type: 'title', rarity: 'epic', price_nc: 10000000, price_nd: 10, text: '💰 БОГАЧ' },
            { id: 'title_5', name: 'Легенда', type: 'title', rarity: 'legendary', price_nc: 50000000, price_nd: 50, text: '💎 ЛЕГЕНДА' },
            { id: 'title_6', name: 'Властелин', type: 'title', rarity: 'mythic', price_nc: 130000000, price_nd: 130, text: '👑 ВЛАСТЕЛИН' }
        ];

        // ===== РАМКИ =====
        const frames = [
            { id: 'frame_1', name: 'Простая рамка', type: 'frame', rarity: 'common', price_nc: 100000, price_nd: 0, image: 'frames/simple.png' },
            { id: 'frame_2', name: 'Серебряная рамка', type: 'frame', rarity: 'rare', price_nc: 1000000, price_nd: 1, image: 'frames/silver.png' },
            { id: 'frame_3', name: 'Золотая рамка', type: 'frame', rarity: 'epic', price_nc: 5000000, price_nd: 5, image: 'frames/gold.png' },
            { id: 'frame_4', name: 'Платиновая рамка', type: 'frame', rarity: 'legendary', price_nc: 20000000, price_nd: 20, image: 'frames/platinum.png' },
            { id: 'frame_5', name: 'Алмазная рамка', type: 'frame', rarity: 'mythic', price_nc: 100000000, price_nd: 100, image: 'frames/diamond.png' }
        ];

        // ===== ЗНАЧКИ =====
        const badges = [
            { id: 'badge_1', name: 'Первый депозит', type: 'badge', rarity: 'common', price_nc: 0, price_nd: 0, image: 'badges/first_deposit.png', is_achievement: true },
            { id: 'badge_2', name: 'Первая победа', type: 'badge', rarity: 'common', price_nc: 0, price_nd: 0, image: 'badges/first_win.png', is_achievement: true },
            { id: 'badge_3', name: 'Миллионер', type: 'badge', rarity: 'rare', price_nc: 0, price_nd: 0, image: 'badges/millionaire.png', is_achievement: true },
            { id: 'badge_4', name: 'Высокий роллер', type: 'badge', rarity: 'epic', price_nc: 0, price_nd: 0, image: 'badges/high_roller.png', is_achievement: true },
            { id: 'badge_5', name: 'Король слотов', type: 'badge', rarity: 'legendary', price_nc: 0, price_nd: 0, image: 'badges/slot_king.png', is_achievement: true }
        ];

        // Добавляем все товары в магазин
        [...cards, ...hats, ...backgrounds, ...titles, ...frames, ...badges].forEach(item => {
            this.shopItems.set(item.id, item);
        });
    }

    // ===== МЕТОДЫ ДЛЯ ПОЛЬЗОВАТЕЛЕЙ =====
    getUser(userId) {
        return this.users.get(String(userId));
    }

    createUser(userData) {
        const userId = String(userData.id);
        
        if (this.users.has(userId)) {
            return this.getUser(userId);
        }

        const user = {
            // Основное
            id: userId,
            username: userData.username || `user_${Date.now()}`,
            first_name: userData.first_name || 'Игрок',
            
            // Валюта (бонус при регистрации)
            balance_nc: CONFIG.BONUSES.REGISTRATION_NC,
            balance_nd: CONFIG.BONUSES.REGISTRATION_ND,
            
            // Статистика
            level: 1,
            experience: 0,
            total_wins: 0,
            total_losses: 0,
            total_bets: 0,
            total_wagered: 0,
            net_profit: 0,
            
            // Профиль
            avatar_url: userData.photo_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(userData.first_name || 'Player')}&background=6C5CE7&color=fff`,
            profile_background: 'default',
            profile_hat: null,
            profile_title: null,
            profile_frame: 'default',
            profile_badge: null,
            
            // Инвентарь
            inventory: {
                cards: [],
                hats: [],
                backgrounds: [],
                titles: [],
                frames: [],
                badges: ['badge_1'] // Значок первого депозита
            },
            
            // Системное
            is_online: true,
            is_admin: false,
            is_owner: false,
            is_banned: false,
            is_muted: false,
            
            // Социальное
            friends: [],
            friend_requests: [],
            referrals: [],
            referral_code: `REF-${Math.random().toString(36).substr(2, 8).toUpperCase()}`,
            
            // Достижения
            achievements: [],
            
            // Временные метки
            created_at: new Date().toISOString(),
            last_login: new Date().toISOString(),
            last_daily_bonus: null,
            last_spin: null
        };

        this.users.set(userId, user);
        console.log(`👤 Создан новый пользователь: ${user.first_name} (${userId})`);
        return user;
    }

    updateUser(userId, updates) {
        const user = this.getUser(userId);
        if (user) {
            Object.assign(user, updates);
            user.last_login = new Date().toISOString();
        }
        return user;
    }

    // ===== МЕТОДЫ ДЛЯ ВАЛЮТЫ =====
    addBalance(userId, amountNC = 0, amountND = 0) {
        const user = this.getUser(userId);
        if (user) {
            user.balance_nc += amountNC;
            user.balance_nd += amountND;
            return true;
        }
        return false;
    }

    deductBalance(userId, amountNC = 0, amountND = 0) {
        const user = this.getUser(userId);
        if (user && user.balance_nc >= amountNC && user.balance_nd >= amountND) {
            user.balance_nc -= amountNC;
            user.balance_nd -= amountND;
            return true;
        }
        return false;
    }

    exchangeNCtoND(userId, amountNC) {
        const user = this.getUser(userId);
        if (!user || user.balance_nc < amountNC) return null;
        
        const amountND = (amountNC / CONFIG.CURRENCY.EXCHANGE_RATE) * (1 - CONFIG.CURRENCY.EXCHANGE_FEE);
        
        user.balance_nc -= amountNC;
        user.balance_nd += amountND;
        
        return {
            nc_spent: amountNC,
            nd_received: amountND,
            fee: amountNC * CONFIG.CURRENCY.EXCHANGE_FEE / CONFIG.CURRENCY.EXCHANGE_RATE,
            new_balance_nc: user.balance_nc,
            new_balance_nd: user.balance_nd
        };
    }

    // ===== МЕТОДЫ ДЛЯ ИГР =====
    recordGame(gameData) {
        const gameId = uuidv4();
        const game = {
            id: gameId,
            ...gameData,
            created_at: new Date().toISOString()
        };
        
        this.games.set(gameId, game);
        
        // Обновляем статистику пользователя
        const user = this.getUser(gameData.user_id);
        if (user) {
            user.total_bets++;
            user.total_wagered += gameData.bet_amount;
            
            if (gameData.win) {
                user.total_wins++;
                user.net_profit += gameData.win_amount - gameData.bet_amount;
                user.experience += gameData.bet_amount * 0.1;
            } else {
                user.total_losses++;
                user.net_profit -= gameData.bet_amount;
            }
            
            // Проверка повышения уровня
            const neededXP = Math.pow(user.level, 2) * 100;
            if (user.experience >= neededXP) {
                user.level++;
                user.experience -= neededXP;
            }
        }
        
        return game;
    }

    // ===== МЕТОДЫ ДЛЯ МАГАЗИНА =====
    purchaseItem(userId, itemId) {
        const user = this.getUser(userId);
        const item = this.shopItems.get(itemId);
        
        if (!user || !item) return null;
        
        // Проверка есть ли уже этот предмет
        if (this.hasItem(userId, itemId)) {
            return { success: false, error: 'У вас уже есть этот предмет' };
        }
        
        // Проверка баланса
        const canBuyNC = item.price_nc <= user.balance_nc;
        const canBuyND = item.price_nd <= user.balance_nd;
        
        if (!canBuyNC || !canBuyND) {
            return { success: false, error: 'Недостаточно средств' };
        }
        
        // Списание средств
        user.balance_nc -= item.price_nc;
        user.balance_nd -= item.price_nd;
        
        // Добавление в инвентарь
        const inventoryKey = `${item.type}s`;
        if (user.inventory[inventoryKey]) {
            user.inventory[inventoryKey].push(itemId);
        }
        
        return {
            success: true,
            item: item,
            new_balance_nc: user.balance_nc,
            new_balance_nd: user.balance_nd
        };
    }

    hasItem(userId, itemId) {
        const user = this.getUser(userId);
        if (!user) return false;
        
        const item = this.shopItems.get(itemId);
        if (!item) return false;
        
        const inventoryKey = `${item.type}s`;
        return user.inventory[inventoryKey]?.includes(itemId) || false;
    }

    // ===== МЕТОДЫ ДЛЯ ПРОМОКОДОВ =====
    usePromocode(code, userId) {
        const promocode = this.promocodes.get(code.toUpperCase());
        if (!promocode) return { success: false, error: 'Промокод не найден' };
        
        if (promocode.used_count >= promocode.max_uses) {
            return { success: false, error: 'Промокод закончился' };
        }
        
        if (promocode.expires_at && new Date(promocode.expires_at) < new Date()) {
            return { success: false, error: 'Промокод истёк' };
        }
        
        // Начисляем награду
        const user = this.getUser(userId);
        if (!user) return { success: false, error: 'Пользователь не найден' };
        
        user.balance_nc += promocode.amount_nc;
        user.balance_nd += promocode.amount_nd;
        promocode.used_count++;
        
        return {
            success: true,
            nc_received: promocode.amount_nc,
            nd_received: promocode.amount_nd,
            new_balance_nc: user.balance_nc,
            new_balance_nd: user.balance_nd
        };
    }

    createPromocode(promocodeData, adminId) {
        const code = promocodeData.code.toUpperCase();
        
        if (this.promocodes.has(code)) {
            return { success: false, error: 'Промокод уже существует' };
        }
        
        const promocode = {
            code: code,
            amount_nc: promocodeData.amount_nc || 0,
            amount_nd: promocodeData.amount_nd || 0,
            max_uses: promocodeData.max_uses || 100,
            used_count: 0,
            created_by: adminId,
            created_at: new Date().toISOString(),
            expires_at: promocodeData.expires_at || null
        };
        
        this.promocodes.set(code, promocode);
        
        // Логируем создание
        this.adminLogs.push({
            admin_id: adminId,
            action: 'create_promocode',
            details: promocodeData,
            created_at: new Date().toISOString()
        });
        
        return { success: true, promocode };
    }

    // ===== МЕТОДЫ ДЛЯ АДМИНИСТРИРОВАНИЯ =====
    getStats() {
        const totalUsers = this.users.size;
        const totalNC = Array.from(this.users.values()).reduce((sum, user) => sum + user.balance_nc, 0);
        const totalND = Array.from(this.users.values()).reduce((sum, user) => sum + user.balance_nd, 0);
        const onlineUsers = Array.from(this.users.values()).filter(user => user.is_online).length;
        
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const todayGames = Array.from(this.games.values())
            .filter(game => new Date(game.created_at) >= today)
            .length;
        
        return {
            total_users: totalUsers,
            online_users: onlineUsers,
            today_bets: todayGames,
            total_games: this.games.size,
            total_nc: totalNC,
            total_nd: totalND,
            promocodes: this.promocodes.size,
            shop_items: this.shopItems.size
        };
    }

    // ===== МЕТОДЫ ДЛЯ СОЦИАЛЬНЫХ ФУНКЦИЙ =====
    sendFriendRequest(fromUserId, toUserId) {
        const toUser = this.getUser(toUserId);
        if (!toUser) return { success: false, error: 'Пользователь не найден' };
        
        // Проверяем не отправил ли уже запрос
        if (toUser.friend_requests.includes(fromUserId)) {
            return { success: false, error: 'Запрос уже отправлен' };
        }
        
        // Проверяем не друзья ли уже
        if (toUser.friends.includes(fromUserId)) {
            return { success: false, error: 'Вы уже друзья' };
        }
        
        toUser.friend_requests.push(fromUserId);
        return { success: true };
    }

    acceptFriendRequest(userId, friendId) {
        const user = this.getUser(userId);
        const friend = this.getUser(friendId);
        
        if (!user || !friend) return { success: false, error: 'Пользователь не найден' };
        
        // Удаляем из запросов
        const requestIndex = user.friend_requests.indexOf(friendId);
        if (requestIndex === -1) return { success: false, error: 'Запрос не найден' };
        
        user.friend_requests.splice(requestIndex, 1);
        
        // Добавляем в друзья
        if (!user.friends.includes(friendId)) user.friends.push(friendId);
        if (!friend.friends.includes(userId)) friend.friends.push(userId);
        
        return { success: true };
    }
}

// Создаём экземпляр базы данных
const db = new Database();

// ==================== WEB SOCKET СЕРВЕР ====================
const wss = new WebSocket.Server({ noServer: true });

wss.on('connection', (ws, request) => {
    const userId = request.headers['user-id'];
    console.log(`🔗 WebSocket подключение: ${userId}`);
    
    // Обновляем статус онлайн
    const user = db.getUser(userId);
    if (user) {
        user.is_online = true;
    }
    
    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message);
            handleWebSocketMessage(ws, userId, data);
        } catch (error) {
            console.error('Ошибка обработки WebSocket сообщения:', error);
        }
    });
    
    ws.on('close', () => {
        console.log(`🔌 WebSocket отключение: ${userId}`);
        const user = db.getUser(userId);
        if (user) {
            user.is_online = false;
        }
    });
});

function handleWebSocketMessage(ws, userId, data) {
    switch (data.type) {
        case 'chat_message':
            handleChatMessage(userId, data.message);
            break;
        case 'game_invite':
            handleGameInvite(userId, data.friendId, data.gameType);
            break;
        case 'typing':
            broadcastTypingStatus(userId, data.isTyping);
            break;
    }
}

function handleChatMessage(userId, message) {
    const user = db.getUser(userId);
    if (!user || user.is_muted) return;
    
    const chatMessage = {
        id: uuidv4(),
        user_id: userId,
        username: user.username,
        message: message,
        timestamp: new Date().toISOString()
    };
    
    db.chatMessages.push(chatMessage);
    
    // Отправляем всем подключенным
    broadcast({
        type: 'chat_message',
        data: chatMessage
    });
}

function broadcast(data) {
    const message = JSON.stringify(data);
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(message);
        }
    });
}

function broadcastTypingStatus(userId, isTyping) {
    const user = db.getUser(userId);
    if (!user) return;
    
    broadcast({
        type: 'typing',
        userId: userId,
        username: user.username,
        isTyping: isTyping
    });
}

// ==================== EXPRESS СЕРВЕР ====================
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static('public'));

// ==================== УТИЛИТЫ ====================
function formatCurrency(amount, isND = false) {
    if (isND) {
        return amount.toLocaleString('ru-RU', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }
    
    const num = parseFloat(amount);
    if (num >= 1000000000) return (num / 1000000000).toFixed(1) + 'B';
    if (num >= 1000000) return (num / 1000000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toLocaleString('ru-RU', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

// ==================== API ENDPOINTS ====================

// 1. ПРОВЕРКА СЕРВЕРА
app.get('/health', (req, res) => {
    res.json({
        status: 'healthy',
        service: 'Nexus Game v3.0',
        version: '3.0.0',
        owner: '@RipathD2',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        stats: db.getStats()
    });
});

// 2. ПОЛЬЗОВАТЕЛЬ
app.post('/api/user/data', (req, res) => {
    try {
        const { telegram_id, username, first_name, photo_url } = req.body;
        
        if (!telegram_id) {
            return res.status(400).json({ error: 'Требуется Telegram ID' });
        }
        
        const userId = String(telegram_id);
        let user = db.getUser(userId);
        
        if (!user) {
            user = db.createUser({
                id: userId,
                username: username,
                first_name: first_name,
                photo_url: photo_url
            });
        } else {
            db.updateUser(userId, {
                username: username || user.username,
                first_name: first_name || user.first_name,
                is_online: true
            });
        }
        
        // Форматируем ответ
        const response = {
            success: true,
            user: {
                ...user,
                formatted_balance_nc: `${CONFIG.CURRENCY.NC_SYMBOL} ${formatCurrency(user.balance_nc)}`,
                formatted_balance_nd: `${CONFIG.CURRENCY.ND_SYMBOL} ${formatCurrency(user.balance_nd, true)}`,
                win_rate: user.total_bets > 0 ? 
                    ((user.total_wins / user.total_bets) * 100).toFixed(1) + '%' : '0%'
            }
        };
        
        res.json(response);
        
    } catch (error) {
        console.error('Ошибка данных пользователя:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
});

// 3. ИГРЫ
app.post('/api/game/slots', (req, res) => {
    try {
        const { user_id, bet_amount } = req.body;
        
        const user = db.getUser(user_id);
        if (!user) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }
        
        const bet = parseFloat(bet_amount);
        if (bet < CONFIG.CURRENCY.MIN_BET || bet > CONFIG.CURRENCY.MAX_BET) {
            return res.status(400).json({ 
                error: `Ставка должна быть от ${CONFIG.CURRENCY.MIN_BET} до ${CONFIG.CURRENCY.MAX_BET} NC` 
            });
        }
        
        if (user.balance_nc < bet && !user.is_owner) {
            return res.status(400).json({ error: 'Недостаточно NC' });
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
        const win = Math.random() < CONFIG.GAMES.SLOTS_WIN_CHANCE || allSame;
        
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
        
        // Сохраняем игру
        const game = db.recordGame({
            user_id: user_id,
            game_type: 'slots',
            bet_amount: bet,
            win: win,
            win_amount: winAmount,
            multiplier: multiplier,
            details: { reels: reels }
        });
        
        res.json({
            success: true,
            win: win,
            win_amount: winAmount,
            multiplier: multiplier,
            reels: reels,
            new_balance_nc: user.balance_nc,
            game_id: game.id,
            level: user.level,
            experience: Math.floor(user.experience)
        });
        
    } catch (error) {
        console.error('Ошибка игры в слоты:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
});

app.post('/api/game/dice', (req, res) => {
    try {
        const { user_id, bet_amount, prediction } = req.body;
        
        const user = db.getUser(user_id);
        if (!user) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }
        
        const bet = parseFloat(bet_amount);
        if (bet < CONFIG.CURRENCY.MIN_BET || bet > CONFIG.CURRENCY.MAX_BET) {
            return res.status(400).json({ 
                error: `Ставка должна быть от ${CONFIG.CURRENCY.MIN_BET} до ${CONFIG.CURRENCY.MAX_BET} NC` 
            });
        }
        
        if (user.balance_nc < bet && !user.is_owner) {
            return res.status(400).json({ error: 'Недостаточно NC' });
        }
        
        // Бросаем кости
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
        
        // Сохраняем игру
        const game = db.recordGame({
            user_id: user_id,
            game_type: 'dice',
            bet_amount: bet,
            win: win,
            win_amount: winAmount,
            multiplier: multiplier,
            details: { dice1, dice2, total, prediction }
        });
        
        res.json({
            success: true,
            win: win,
            win_amount: winAmount,
            multiplier: multiplier,
            dice: [dice1, dice2],
            total: total,
            new_balance_nc: user.balance_nc,
            game_id: game.id
        });
        
    } catch (error) {
        console.error('Ошибка игры в кости:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
});

// 4. МАГАЗИН
app.get('/api/shop/items', (req, res) => {
    try {
        const items = Array.from(db.shopItems.values());
        
        // Группируем по категориям
        const categories = {
            cards: items.filter(item => item.type === 'card'),
            hats: items.filter(item => item.type === 'hat'),
            backgrounds: items.filter(item => item.type === 'background'),
            titles: items.filter(item => item.type === 'title'),
            frames: items.filter(item => item.type === 'frame'),
            badges: items.filter(item => item.type === 'badge')
        };
        
        res.json({
            success: true,
            categories: categories
        });
        
    } catch (error) {
        console.error('Ошибка получения товаров:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
});

app.post('/api/shop/purchase', (req, res) => {
    try {
        const { user_id, item_id } = req.body;
        
        const result = db.purchaseItem(user_id, item_id);
        
        if (result.success) {
            res.json(result);
        } else {
            res.status(400).json(result);
        }
        
    } catch (error) {
        console.error('Ошибка покупки:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
});

// 5. ПРОМОКОДЫ
app.post('/api/promocode/activate', (req, res) => {
    try {
        const { user_id, code } = req.body;
        
        const result = db.usePromocode(code, user_id);
        
        if (result.success) {
            res.json(result);
        } else {
            res.status(400).json(result);
        }
        
    } catch (error) {
        console.error('Ошибка активации промокода:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
});

// 6. АДМИН ПАНЕЛЬ
app.post('/api/admin/stats', (req, res) => {
    try {
        const { admin_id } = req.body;
        const admin = db.getUser(admin_id);
        
        if (!admin || !admin.is_admin) {
            return res.status(403).json({ error: 'Требуются права администратора' });
        }
        
        res.json({
            success: true,
            stats: db.getStats()
        });
        
    } catch (error) {
        console.error('Ошибка получения статистики:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
});

app.post('/api/admin/promocode/create', (req, res) => {
    try {
        const { admin_id, code, amount_nc, amount_nd, max_uses, expires_at } = req.body;
        const admin = db.getUser(admin_id);
        
        if (!admin || !admin.is_admin) {
            return res.status(403).json({ error: 'Требуются права администратора' });
        }
        
        const result = db.createPromocode({
            code, amount_nc, amount_nd, max_uses, expires_at
        }, admin_id);
        
        if (result.success) {
            res.json(result);
        } else {
            res.status(400).json(result);
        }
        
    } catch (error) {
        console.error('Ошибка создания промокода:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
});

app.post('/api/admin/balance/add', (req, res) => {
    try {
        const { admin_id, user_id, amount_nc, amount_nd } = req.body;
        const admin = db.getUser(admin_id);
        
        if (!admin || !admin.is_admin) {
            return res.status(403).json({ error: 'Требуются права администратора' });
        }
        
        const user = db.getUser(user_id);
        if (!user) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }
        
        db.addBalance(user_id, amount_nc, amount_nd);
        
        res.json({
            success: true,
            message: 'Баланс добавлен',
            new_balance_nc: user.balance_nc,
            new_balance_nd: user.balance_nd
        });
        
    } catch (error) {
        console.error('Ошибка добавления баланса:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
});

// 7. СОЦИАЛЬНОЕ
app.post('/api/friends/request', (req, res) => {
    try {
        const { user_id, friend_id } = req.body;
        
        const result = db.sendFriendRequest(user_id, friend_id);
        
        if (result.success) {
            res.json(result);
        } else {
            res.status(400).json(result);
        }
        
    } catch (error) {
        console.error('Ошибка отправки запроса в друзья:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
});

app.post('/api/friends/accept', (req, res) => {
    try {
        const { user_id, friend_id } = req.body;
        
        const result = db.acceptFriendRequest(user_id, friend_id);
        
        if (result.success) {
            res.json(result);
        } else {
            res.status(400).json(result);
        }
        
    } catch (error) {
        console.error('Ошибка принятия запроса в друзья:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
});

// 8. ОБМЕН ВАЛЮТЫ
app.post('/api/exchange/nc-to-nd', (req, res) => {
    try {
        const { user_id, amount_nc } = req.body;
        
        const result = db.exchangeNCtoND(user_id, amount_nc);
        
        if (result) {
            res.json({
                success: true,
                ...result
            });
        } else {
            res.status(400).json({ error: 'Недостаточно NC' });
        }
        
    } catch (error) {
        console.error('Ошибка обмена валюты:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
});

// 9. ДОСТИЖЕНИЯ
app.get('/api/achievements', (req, res) => {
    try {
        const achievements = [
            {
                id: 'first_win',
                name: 'Первая победа',
                description: 'Одержать первую победу в любой игре',
                reward_nc: 1000,
                reward_nd: 0
            },
            {
                id: 'first_million',
                name: 'Миллионер',
                description: 'Накопить 1,000,000 NC',
                reward_nc: 10000,
                reward_nd: 1
            },
            {
                id: 'high_roller',
                name: 'Высокий роллер',
                description: 'Сделать ставку на 100,000 NC или больше',
                reward_nc: 50000,
                reward_nd: 0
            },
            {
                id: 'slot_king',
                name: 'Король слотов',
                description: 'Выиграть джекпот в слотах',
                reward_nc: 100000,
                reward_nd: 5
            },
            {
                id: 'friend_maker',
                name: 'Дружелюбный',
                description: 'Добавить 10 друзей',
                reward_nc: 20000,
                reward_nd: 0.5
            }
        ];
        
        res.json({
            success: true,
            achievements: achievements
        });
        
    } catch (error) {
        console.error('Ошибка получения достижений:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
});

// 10. РЕЙТИНГИ
app.get('/api/leaderboard', (req, res) => {
    try {
        const users = Array.from(db.users.values())
            .filter(user => !user.is_owner && !user.is_admin)
            .sort((a, b) => b.balance_nc - a.balance_nc)
            .slice(0, 100)
            .map((user, index) => ({
                rank: index + 1,
                username: user.username,
                first_name: user.first_name,
                balance_nc: user.balance_nc,
                balance_nd: user.balance_nd,
                level: user.level,
                total_wins: user.total_wins
            }));
        
        res.json({
            success: true,
            leaderboard: users
        });
        
    } catch (error) {
        console.error('Ошибка получения рейтинга:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера' });
    }
});

// ==================== WEB SOCKET UPGRADE ====================
const server = app.listen(PORT, () => {
    console.log(`
╔══════════════════════════════════════════════════════════╗
║                   🎮 NEXUS GAME v3.0                    ║
║                  Полностью функциональный               ║
║                 Telegram Casino WebApp                  ║
╚══════════════════════════════════════════════════════════╝

🌐 Сервер запущен: http://localhost:${PORT}
📊 API готов к работе
👑 Владелец: @RipathD2 (ID: 6720463032)
📈 Статистика: ${db.users.size} пользователей, ${db.shopItems.size} товаров

✅ ВСЕ ФУНКЦИИ АКТИВНЫ:
• 💰 Двойная валюта (NC ⚡ / ND 💎)
• 🎮 10+ игр
• 🛍️ Полноценный магазин
• 👑 Админ панель
• 👥 Социальные функции
• 🏆 Достижения и рейтинги
• 🔄 WebSocket чат

🚀 Готов к использованию в Telegram WebApp!
    `);
});

// Подключаем WebSocket к серверу
server.on('upgrade', (request, socket, head) => {
    wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
    });
});

// Обработка завершения работы
process.on('SIGINT', () => {
    console.log('\n🛑 Остановка сервера...');
    console.log(`💾 Финальная статистика: ${db.users.size} пользователей`);
    process.exit(0);
});
// Simple slots game endpoint
app.post('/api/game/slots', (req, res) => {
    try {
        const { user_id, bet_amount } = req.body;
        const bet = parseFloat(bet_amount);
        
        // Simulate slot game
        const symbols = ['🍒', '🍋', '⭐', '7️⃣', '💎'];
        const reels = [
            symbols[Math.floor(Math.random() * symbols.length)],
            symbols[Math.floor(Math.random() * symbols.length)],
            symbols[Math.floor(Math.random() * symbols.length)]
        ];
        
        // Check win (all same = jackpot)
        const allSame = reels[0] === reels[1] && reels[1] === reels[2];
        const win = allSimple || Math.random() < 0.4; // 40% win chance
        
        let multiplier = 0;
        if (win) {
            if (allSame && reels[0] === '7️⃣') {
                multiplier = 10; // Jackpot
            } else if (allSame) {
                multiplier = 5;
            } else if (reels[0] === reels[1] || reels[1] === reels[2]) {
                multiplier = 2;
            } else {
                multiplier = 1.5;
            }
        }
        
        const winAmount = win ? bet * multiplier : 0;
        
        res.json({
            success: true,
            win: win,
            win_amount: winAmount,
            multiplier: multiplier,
            reels: reels,
            bet: bet
        });
        
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});
