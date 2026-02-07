// ==================== NEXUS GAME v3.0 - ОСНОВНОЙ ФАЙЛ ====================

window.NexusGame = {
    // Конфигурация
    config: {
        API_URL: window.location.origin,
        NC_SYMBOL: '⚡',
        ND_SYMBOL: '💎',
        MIN_BET: 0.1,
        MAX_BET: 5000000,
        OWNER_ID: '6720463032'
    },

    // Состояние приложения
    state: {
        user: null,
        balance_nc: 0,
        balance_nd: 0,
        level: 1,
        is_admin: false,
        is_owner: false,
        currentBet: 10,
        currentGame: null,
        ws: null,
        notifications: [],
        lastUpdate: null
    },

    // Инициализация приложения
    async init() {
        console.log('🎮 Nexus Game инициализация...');
        
        // Инициализация Telegram WebApp
        await this.initTelegram();
        
        // Загрузка пользователя
        await this.loadUser();
        
        // Загрузка интерфейса
        this.initUI();
        
        // Подключение WebSocket
        this.connectWebSocket();
        
        // Загрузка данных
        this.loadGames();
        this.loadShop();
        this.loadLeaderboard();
        
        // Обновление интерфейса
        this.updateUI();
        
        console.log('✅ Nexus Game готов!');
        
        // Показываем приветственное сообщение
        if (this.state.is_owner) {
            this.showNotification('👑 Добро пожаловать, Владелец Nexus Game!', 'success');
        } else {
            this.showNotification('🎮 Добро пожаловать в Nexus Game!', 'success');
        }
    },

    // Инициализация Telegram WebApp
    async initTelegram() {
        if (window.Telegram?.WebApp) {
            const tg = window.Telegram.WebApp;
            
            // Настройка Telegram WebApp
            tg.expand();
            tg.enableClosingConfirmation();
            tg.setHeaderColor('#6c5ce7');
            tg.setBackgroundColor('#0f0f23');
            
            // Получаем данные пользователя
            const userData = tg.initDataUnsafe?.user;
            if (userData) {
                console.log('👤 Telegram пользователь:', userData);
                
                // Проверяем владельца
                this.state.is_owner = String(userData.id) === this.config.OWNER_ID;
                this.state.is_admin = this.state.is_owner;
                
                return userData;
            }
        }
        
        // Режим браузера (для тестирования)
        return {
            id: 'demo_user_' + Date.now(),
            username: 'demo_user',
            first_name: 'Демо Игрок',
            photo_url: ''
        };
    },

    // Загрузка данных пользователя
    async loadUser() {
        try {
            const tg = window.Telegram?.WebApp;
            const userData = tg?.initDataUnsafe?.user || {
                id: 'demo_user',
                username: 'demo',
                first_name: 'Игрок'
            };
            
            const response = await fetch(this.config.API_URL + '/api/user/data', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    telegram_id: userData.id,
                    username: userData.username,
                    first_name: userData.first_name,
                    photo_url: userData.photo_url
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.state.user = data.user;
                this.state.balance_nc = data.user.balance_nc;
                this.state.balance_nd = data.user.balance_nd;
                this.state.level = data.user.level;
                
                // Обновляем отображение владельца
                if (this.state.user.is_owner) {
                    document.body.classList.add('is-owner');
                    document.querySelectorAll('.admin-only').forEach(el => {
                        el.style.display = 'flex';
                    });
                }
                
                return data.user;
            }
        } catch (error) {
            console.error('Ошибка загрузки пользователя:', error);
            this.showNotification('Ошибка загрузки данных. Пожалуйста, обновите страницу.', 'error');
        }
        
        return null;
    },

    // Инициализация интерфейса
    initUI() {
        // Навигация по вкладкам
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tab = e.currentTarget.dataset.tab;
                this.showTab(tab);
            });
        });
        
        // Категории магазина
        document.querySelectorAll('.category-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const category = e.currentTarget.dataset.category;
                this.showShopCategory(category);
            });
        });
        
        // Вкладки инвентаря
        document.querySelectorAll('.inv-tab').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tab = e.currentTarget.dataset.tab;
                this.showInventoryTab(tab);
            });
        });
        
        // Вкладки админ панели
        document.querySelectorAll('.admin-tab').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tab = e.currentTarget.dataset.tab;
                this.showAdminTab(tab);
            });
        });
        
        // Быстрая игра
        document.getElementById('quick-bet-amount').addEventListener('input', (e) => {
            this.state.currentBet = parseFloat(e.target.value) || 10;
        });
        
        // Слайдер обмена
        const exchangeSlider = document.getElementById('exchange-slider');
        if (exchangeSlider) {
            exchangeSlider.addEventListener('input', (e) => {
                this.updateExchangeAmount(parseInt(e.target.value));
            });
        }
        
        // Кастомная сумма пополнения
        document.getElementById('custom-amount')?.addEventListener('input', (e) => {
            this.updateCustomAmount(parseFloat(e.target.value) || 0);
        });
        
        // Чат
        document.getElementById('chat-input')?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.sendChatMessage();
            }
        });
        
        // Инициализация звуков
        this.initSounds();
    },

    // Обновление интерфейса
    updateUI() {
        if (!this.state.user) return;
        
        // Профиль
        document.getElementById('profile-name').textContent = this.state.user.first_name;
        document.getElementById('user-level').textContent = this.state.user.level;
        document.getElementById('stat-wins').textContent = this.state.user.total_wins || 0;
        
        // Рассчитываем винрейт
        const totalBets = this.state.user.total_bets || 0;
        const totalWins = this.state.user.total_wins || 0;
        const winRate = totalBets > 0 ? ((totalWins / totalBets) * 100).toFixed(1) : 0;
        document.getElementById('stat-winrate').textContent = `${winRate}%`;
        
        // Баланс
        this.updateBalanceDisplay();
        
        // Аватар
        const avatarImg = document.getElementById('avatar-image');
        if (avatarImg && this.state.user.avatar_url) {
            avatarImg.src = this.state.user.avatar_url;
        }
        
        // Кастомные элементы профиля
        this.updateProfileCustomization();
        
        // Обновляем доступные NC для обмена
        const availableNC = document.getElementById('available-nc');
        if (availableNC) {
            availableNC.textContent = this.formatNumber(this.state.balance_nc);
        }
        
        // Обновляем время последнего обновления
        this.state.lastUpdate = new Date();
    },

    // Обновление отображения баланса
    updateBalanceDisplay() {
        const balanceNC = document.getElementById('balance-nc');
        const balanceND = document.getElementById('balance-nd');
        
        if (this.state.is_owner) {
            if (balanceNC) balanceNC.textContent = '∞';
            if (balanceND) balanceND.textContent = '∞';
        } else {
            if (balanceNC) balanceNC.textContent = `${this.config.NC_SYMBOL} ${this.formatNumber(this.state.balance_nc)}`;
            if (balanceND) balanceND.textContent = `${this.config.ND_SYMBOL} ${this.state.balance_nd.toFixed(2)}`;
        }
    },

    // Обновление кастомных элементов профиля
    updateProfileCustomization() {
        const user = this.state.user;
        if (!user) return;
        
        // Шапка
        const profileHat = document.getElementById('profile-hat');
        if (profileHat && user.profile_hat) {
            profileHat.style.backgroundImage = `url('images/hats/${user.profile_hat}.png')`;
            profileHat.style.display = 'block';
        } else if (profileHat) {
            profileHat.style.display = 'none';
        }
        
        // Титул
        const profileTitle = document.getElementById('profile-title');
        if (profileTitle && user.profile_title) {
            profileTitle.textContent = user.profile_title;
            profileTitle.style.display = 'block';
        } else if (profileTitle) {
            profileTitle.style.display = 'none';
        }
        
        // Рамка
        const profileFrame = document.getElementById('profile-frame');
        if (profileFrame && user.profile_frame) {
            if (user.profile_frame === 'gold_frame') {
                profileFrame.style.background = 'linear-gradient(135deg, #ffd700, #ff6b6b)';
            } else if (user.profile_frame === 'diamond_frame') {
                profileFrame.style.background = 'linear-gradient(135deg, #00b894, #0984e3)';
            }
        }
        
        // Значок
        const profileBadge = document.getElementById('profile-badge');
        if (profileBadge && user.profile_badge) {
            profileBadge.style.backgroundImage = `url('images/badges/${user.profile_badge}.png')`;
            profileBadge.style.display = 'block';
        } else if (profileBadge) {
            profileBadge.style.display = 'none';
        }
    },

    // Форматирование чисел
    formatNumber(num) {
        const number = parseFloat(num);
        if (isNaN(number)) return '0';
        
        if (number >= 1000000000) {
            return (number / 1000000000).toFixed(1) + 'B';
        }
        if (number >= 1000000) {
            return (number / 1000000).toFixed(1) + 'M';
        }
        if (number >= 1000) {
            return (number / 1000).toFixed(1) + 'K';
        }
        
        return number.toLocaleString('ru-RU', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    },

    // Показать уведомление
    showNotification(message, type = 'info', duration = 3000) {
        const container = document.getElementById('notifications-container');
        if (!container) return;
        
        const notificationId = Date.now();
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.id = `notification-${notificationId}`;
        
        let icon = 'ℹ️';
        if (type === 'success') icon = '✅';
        else if (type === 'error') icon = '❌';
        else if (type === 'warning') icon = '⚠️';
        
        notification.innerHTML = `
            <div class="notification-icon">${icon}</div>
            <div class="notification-content">
                <div class="notification-message">${message}</div>
            </div>
        `;
        
        container.appendChild(notification);
        
        // Автоматическое удаление
        setTimeout(() => {
            const notif = document.getElementById(`notification-${notificationId}`);
            if (notif) {
                notif.style.opacity = '0';
                notif.style.transform = 'translateX(100%)';
                setTimeout(() => notif.remove(), 300);
            }
        }, duration);
        
        // Ограничение количества уведомлений
        const notifications = container.querySelectorAll('.notification');
        if (notifications.length > 5) {
            notifications[0].remove();
        }
        
        return notificationId;
    },

    // Показать вкладку
    showTab(tabName) {
        // Скрываем все вкладки
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        
        // Убираем активный класс у всех кнопок
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        
        // Показываем выбранную вкладку
        const tabContent = document.getElementById(`tab-${tabName}`);
        const tabButton = document.querySelector(`.tab-btn[data-tab="${tabName}"]`);
        
        if (tabContent) tabContent.classList.add('active');
        if (tabButton) tabButton.classList.add('active');
        
        // Загружаем контент вкладки если нужно
        switch (tabName) {
            case 'games':
                this.loadGames();
                break;
            case 'shop':
                this.loadShop();
                break;
            case 'friends':
                this.loadFriends();
                break;
            case 'profile':
                this.loadProfile();
                break;
            case 'admin':
                this.loadAdminPanel();
                break;
        }
    },

    // Показать модальное окно
    showModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'flex';
            document.body.style.overflow = 'hidden';
        }
    },

    // Закрыть модальное окно
    closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'none';
            document.body.style.overflow = 'auto';
        }
    },

    // Быстрая игра
    quickPlay(gameType) {
        const bet = this.state.currentBet;
        
        if (bet < this.config.MIN_BET) {
            this.showNotification(`Минимальная ставка: ${this.config.MIN_BET} ${this.config.NC_SYMBOL}`, 'error');
            return;
        }
        
        if (bet > this.config.MAX_BET) {
            this.showNotification(`Максимальная ставка: ${this.config.MAX_BET} ${this.config.NC_SYMBOL}`, 'error');
            return;
        }
        
        if (bet > this.state.balance_nc && !this.state.is_owner) {
            this.showNotification('Недостаточно Nexus Coins!', 'error');
            return;
        }
        
        switch (gameType) {
            case 'slots':
                this.showModal('slots-modal');
                document.getElementById('slots-bet').textContent = bet;
                break;
            case 'dice':
                this.showModal('dice-modal');
                document.getElementById('dice-bet').value = bet;
                break;
            case 'crash':
                this.showModal('crash-modal');
                document.getElementById('crash-bet').value = bet;
                break;
        }
    },

    // Изменить ставку
    changeBet(amount) {
        const input = document.getElementById('quick-bet-amount');
        const current = parseFloat(input.value) || 10;
        let newValue = current + amount;
        
        // Ограничения
        if (newValue < this.config.MIN_BET) newValue = this.config.MIN_BET;
        if (newValue > this.config.MAX_BET) newValue = this.config.MAX_BET;
        
        input.value = newValue.toFixed(2);
        this.state.currentBet = newValue;
        
        // Обновляем ставки в модальных окнах
        document.getElementById('slots-bet').textContent = newValue;
        document.getElementById('dice-bet').value = newValue;
        document.getElementById('crash-bet').value = newValue;
    },

    // Установить ставку
    setBet(amount) {
        const input = document.getElementById('quick-bet-amount');
        
        // Ограничения
        if (amount < this.config.MIN_BET) amount = this.config.MIN_BET;
        if (amount > this.config.MAX_BET) amount = this.config.MAX_BET;
        
        input.value = amount.toFixed(2);
        this.state.currentBet = amount;
        
        // Обновляем ставки в модальных окнах
        document.getElementById('slots-bet').textContent = amount;
        document.getElementById('dice-bet').value = amount;
        document.getElementById('crash-bet').value = amount;
    },

    // Инициализация звуков
    initSounds() {
        // Проверяем настройки звука
        const soundEnabled = localStorage.getItem('nexus_sound_enabled') !== 'false';
        
        if (!soundEnabled) {
            document.querySelectorAll('audio').forEach(audio => {
                audio.muted = true;
            });
        }
    },

    // Воспроизведение звука
    playSound(soundId) {
        const sound = document.getElementById(soundId);
        if (sound) {
            sound.currentTime = 0;
            sound.play().catch(e => console.log('Ошибка воспроизведения звука:', e));
        }
    },

    // Подключение WebSocket
    connectWebSocket() {
        try {
            const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
            const wsUrl = `${protocol}//${window.location.host}`;
            
            this.state.ws = new WebSocket(wsUrl);
            
            this.state.ws.onopen = () => {
                console.log('🔗 WebSocket подключен');
                
                // Отправляем ID пользователя
                if (this.state.user) {
                    this.state.ws.send(JSON.stringify({
                        type: 'auth',
                        user_id: this.state.user.id
                    }));
                }
            };
            
            this.state.ws.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    this.handleWebSocketMessage(data);
                } catch (error) {
                    console.error('Ошибка обработки WebSocket сообщения:', error);
                }
            };
            
            this.state.ws.onclose = () => {
                console.log('🔌 WebSocket отключен');
                
                // Переподключение через 5 секунд
                setTimeout(() => {
                    this.connectWebSocket();
                }, 5000);
            };
            
            this.state.ws.onerror = (error) => {
                console.error('WebSocket ошибка:', error);
            };
            
        } catch (error) {
            console.error('Ошибка подключения WebSocket:', error);
        }
    },

    // Обработка WebSocket сообщений
    handleWebSocketMessage(data) {
        switch (data.type) {
            case 'chat_message':
                this.handleChatMessage(data.data);
                break;
            case 'typing':
                this.handleTypingStatus(data);
                break;
            case 'user_online':
                this.handleUserOnline(data);
                break;
            case 'user_offline':
                this.handleUserOffline(data);
                break;
            case 'game_result':
                this.handleGameResult(data);
                break;
        }
    },

    // Загрузка игр
    async loadGames() {
        const container = document.getElementById('tab-games');
        if (!container) return;
        
        const games = [
            {
                id: 'slots',
                name: 'Счастливые Слоты',
                icon: '🎰',
                description: 'Классические игровые автоматы с джекпотом',
                multiplier: 'до x10',
                color: '#6c5ce7'
            },
            {
                id: 'dice',
                name: 'Кости',
                icon: '🎲',
                description: 'Бросайте кости и угадывайте результат',
                multiplier: 'до x6',
                color: '#00b894'
            },
            {
                id: 'crash',
                name: 'Краш',
                icon: '📈',
                description: 'Успейте забрать выигрыш до краша',
                multiplier: 'до x100',
                color: '#fd79a8'
            },
            {
                id: 'roulette',
                name: 'Рулетка',
                icon: '🎡',
                description: 'Европейская рулетка с 37 секторами',
                multiplier: 'x36',
                color: '#fdcb6e'
            },
            {
                id: 'blackjack',
                name: 'Блэкджек',
                icon: '🃏',
                description: 'Карточная игра против дилера',
                multiplier: 'x1.5',
                color: '#0984e3'
            },
            {
                id: 'poker',
                name: 'Покер',
                icon: '♠️',
                description: 'Техасский холдем против игроков',
                multiplier: 'до x1000',
                color: '#a29bfe'
            }
        ];
        
        container.innerHTML = `
            <div class="games-header">
                <h3><i class="fas fa-gamepad"></i> Игровой зал</h3>
                <p>Выберите игру и начните играть!</p>
            </div>
            
            <div class="games-grid">
                ${games.map(game => `
                    <div class="game-card" onclick="NexusGame.openGame('${game.id}')">
                        <div class="game-card-header" style="background: ${game.color}">
                            <div class="game-icon">${game.icon}</div>
                            <div class="game-multiplier">${game.multiplier}</div>
                        </div>
                        <div class="game-card-body">
                            <h4 class="game-name">${game.name}</h4>
                            <p class="game-description">${game.description}</p>
                            <button class="btn-play" onclick="event.stopPropagation(); NexusGame.quickPlay('${game.id}')">
                                <i class="fas fa-play"></i> Быстрая игра
                            </button>
                        </div>
                    </div>
                `).join('')}
            </div>
            
            <div class="games-info">
                <div class="info-card">
                    <i class="fas fa-chart-line"></i>
                    <h4>Статистика игр</h4>
                    <p>Всего сыграно: <span id="total-games">0</span></p>
                    <p>Общий выигрыш: <span id="total-won">0</span> ⚡</p>
                </div>
                <div class="info-card">
                    <i class="fas fa-trophy"></i>
                    <h4>Топ игроков</h4>
                    <p>👑 <span id="top-player">Загрузка...</span></p>
                    <p>🎮 Самый удачливый игрок недели</p>
                </div>
            </div>
        `;
    },

    // Открыть игру
    openGame(gameId) {
        switch (gameId) {
            case 'slots':
                this.showModal('slots-modal');
                break;
            case 'dice':
                this.showModal('dice-modal');
                break;
            case 'crash':
                this.showModal('crash-modal');
                break;
            default:
                this.showNotification('Игра в разработке', 'info');
        }
    },

    // Загрузка магазина
    async loadShop() {
        try {
            const response = await fetch(this.config.API_URL + '/api/shop/items');
            const data = await response.json();
            
            if (data.success) {
                this.renderShop(data.categories);
            }
        } catch (error) {
            console.error('Ошибка загрузки магазина:', error);
        }
    },

    // Отображение магазина
    renderShop(categories) {
        const container = document.getElementById('tab-shop');
        if (!container) return;
        
        // Показываем первую категорию по умолчанию
        const firstCategory = Object.keys(categories)[0];
        
        container.innerHTML = `
            <div class="shop-header">
                <h3><i class="fas fa-store"></i> Магазин Nexus</h3>
                <p>Покупайте уникальные предметы для вашего профиля!</p>
            </div>
            
            <div class="shop-categories-nav">
                ${Object.keys(categories).map(category => `
                    <button class="shop-cat-btn ${category === firstCategory ? 'active' : ''}" 
                            onclick="NexusGame.showShopCategory('${category}')">
                        ${this.getCategoryIcon(category)} ${this.getCategoryName(category)}
                    </button>
                `).join('')}
            </div>
            
            <div class="shop-items-container">
                <div class="shop-items-grid" id="shop-items-grid">
                    <!-- Товары загружаются динамически -->
                </div>
            </div>
        `;
        
        // Показываем первую категорию
        this.showShopCategory(firstCategory, categories);
    },

    // Получить иконку категории
    getCategoryIcon(category) {
        const icons = {
            cards: 'fas fa-layer-group',
            hats: 'fas fa-hat-wizard',
            backgrounds: 'fas fa-image',
            titles: 'fas fa-heading',
            frames: 'fas fa-square',
            badges: 'fas fa-award'
        };
        return `<i class="${icons[category] || 'fas fa-question'}"></i>`;
    },

    // Получить название категории
    getCategoryName(category) {
        const names = {
            cards: 'Карты',
            hats: 'Шапки',
            backgrounds: 'Фоны',
            titles: 'Титулы',
            frames: 'Рамки',
            badges: 'Значки'
        };
        return names[category] || category;
    },

    // Показать категорию магазина
    showShopCategory(category, categories = null) {
        // Обновляем активную кнопку
        document.querySelectorAll('.shop-cat-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        
        const activeBtn = document.querySelector(`.shop-cat-btn[onclick*="${category}"]`);
        if (activeBtn) activeBtn.classList.add('active');
        
        // Если категории не переданы, пытаемся получить из DOM
        if (!categories) {
            // Здесь нужно будет реализовать логику получения категорий
            return;
        }
        
        const items = categories[category] || [];
        const container = document.getElementById('shop-items-grid');
        
        if (container) {
            container.innerHTML = items.map(item => `
                <div class="shop-item-card">
                    <div class="item-image">
                        <div class="item-icon">${this.getItemIcon(item)}</div>
                    </div>
                    <div class="item-info">
                        <h4 class="item-name">${item.name}</h4>
                        <div class="item-rarity ${item.rarity}">
                            ${this.getRarityName(item.rarity)}
                        </div>
                        <div class="item-price">
                            ${item.price_nc > 0 ? `<span class="price-nc">${this.formatNumber(item.price_nc)} ⚡</span>` : ''}
                            ${item.price_nd > 0 ? `<span class="price-nd">${item.price_nd.toFixed(2)} 💎</span>` : ''}
                        </div>
                        <button class="btn-buy" onclick="NexusGame.buyItem('${item.id}')"
                                ${this.state.user && this.hasItem(this.state.user.id, item.id) ? 'disabled' : ''}>
                            ${this.state.user && this.hasItem(this.state.user.id, item.id) ? 'УЖЕ КУПЛЕНО' : 'КУПИТЬ'}
                        </button>
                    </div>
                </div>
            `).join('');
        }
    },

    // Проверить есть ли предмет у пользователя
    hasItem(userId, itemId) {
        // Здесь нужно реализовать проверку через API
        return false;
    },

    // Получить иконку предмета
    getItemIcon(item) {
        const icons = {
            card: '🃏',
            hat: '🧢',
            background: '🖼️',
            title: '🏷️',
            frame: '⬜',
            badge: '🏅'
        };
        return icons[item.type] || '❓';
    },

    // Получить название редкости
    getRarityName(rarity) {
        const names = {
            common: 'Обычный',
            rare: 'Редкий',
            epic: 'Эпический',
            legendary: 'Легендарный',
            mythic: 'Мифический'
        };
        return names[rarity] || rarity;
    },

    // Купить предмет
    async buyItem(itemId) {
        if (!this.state.user) {
            this.showNotification('Войдите в систему для покупок', 'error');
            return;
        }
        
        try {
            const response = await fetch(this.config.API_URL + '/api/shop/purchase', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: this.state.user.id,
                    item_id: itemId
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.showNotification('Покупка успешна! Предмет добавлен в инвентарь.', 'success');
                this.state.balance_nc = data.new_balance_nc;
                this.state.balance_nd = data.new_balance_nd;
                this.updateBalanceDisplay();
                
                // Обновляем инвентарь
                this.loadInventory();
            } else {
                this.showNotification(data.error || 'Ошибка покупки', 'error');
            }
        } catch (error) {
            console.error('Ошибка покупки предмета:', error);
            this.showNotification('Ошибка соединения', 'error');
        }
    },

    // Загрузка инвентаря
    async loadInventory() {
        if (!this.state.user) return;
        
        const container = document.getElementById('inventory-items');
        if (!container) return;
        
        // Здесь нужно реализовать загрузку инвентаря через API
        container.innerHTML = `
            <div class="inventory-loading">
                <i class="fas fa-spinner fa-spin"></i>
                <p>Загрузка инвентаря...</p>
            </div>
        `;
    },

    // Показать вкладку инвентаря
    showInventoryTab(tab) {
        document.querySelectorAll('.inv-tab').forEach(btn => {
            btn.classList.remove('active');
        });
        
        const activeBtn = document.querySelector(`.inv-tab[data-tab="${tab}"]`);
        if (activeBtn) activeBtn.classList.add('active');
        
        // Загружаем соответствующий контент
        this.loadInventoryTab(tab);
    },

    // Загрузка вкладки инвентаря
    loadInventoryTab(tab) {
        const container = document.getElementById('inventory-items');
        if (!container) return;
        
        switch (tab) {
            case 'equipped':
                this.loadEquippedItems();
                break;
            default:
                this.loadInventoryCategory(tab);
        }
    },

    // Загрузка экипированных предметов
    loadEquippedItems() {
        const container = document.getElementById('inventory-items');
        if (!container || !this.state.user) return;
        
        const user = this.state.user;
        
        container.innerHTML = `
            <div class="equipped-items">
                <h4>Надетые предметы</h4>
                <div class="equipment-grid">
                    <div class="equipment-slot" onclick="NexusGame.unequipItem('hat')">
                        <div class="slot-label">Шапка</div>
                        <div class="slot-content">
                            ${user.profile_hat ? '✅ Надета' : '❌ Не надета'}
                        </div>
                    </div>
                    <div class="equipment-slot" onclick="NexusGame.unequipItem('frame')">
                        <div class="slot-label">Рамка</div>
                        <div class="slot-content">
                            ${user.profile_frame ? '✅ Надета' : '❌ Не надета'}
                        </div>
                    </div>
                    <div class="equipment-slot" onclick="NexusGame.unequipItem('title')">
                        <div class="slot-label">Титул</div>
                        <div class="slot-content">
                            ${user.profile_title ? user.profile_title : '❌ Не надет'}
                        </div>
                    </div>
                    <div class="equipment-slot" onclick="NexusGame.unequipItem('badge')">
                        <div class="slot-label">Значок</div>
                        <div class="slot-content">
                            ${user.profile_badge ? '✅ Надет' : '❌ Не надет'}
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    // Снять предмет
    unequipItem(itemType) {
        // Здесь нужно реализовать логику снятия предмета через API
        this.showNotification('Функция в разработке', 'info');
    },

    // Загрузка друзей
    async loadFriends() {
        const container = document.getElementById('tab-friends');
        if (!container) return;
        
        container.innerHTML = `
            <div class="friends-header">
                <h3><i class="fas fa-users"></i> Друзья</h3>
                <p>Играйте вместе с друзьями и получайте бонусы!</p>
            </div>
            
            <div class="friends-search">
                <input type="text" id="friend-search" placeholder="Найти друзей по имени или ID...">
                <button onclick="NexusGame.searchFriends()">
                    <i class="fas fa-search"></i>
                </button>
            </div>
            
            <div class="friends-tabs">
                <button class="friends-tab active" onclick="NexusGame.showFriendsTab('all')">
                    Все друзья <span class="badge" id="friends-count">0</span>
                </button>
                <button class="friends-tab" onclick="NexusGame.showFriendsTab('online')">
                    Онлайн <span class="badge" id="online-friends">0</span>
                </button>
                <button class="friends-tab" onclick="NexusGame.showFriendsTab('requests')">
                    Запросы <span class="badge" id="friend-requests">0</span>
                </button>
            </div>
            
            <div class="friends-list" id="friends-list">
                <div class="friends-loading">
                    <i class="fas fa-spinner fa-spin"></i>
                    <p>Загрузка списка друзей...</p>
                </div>
            </div>
            
            <div class="friends-actions">
                <button class="btn-friend-action" onclick="NexusGame.showAddFriendModal()">
                    <i class="fas fa-user-plus"></i> Добавить друга
                </button>
                <button class="btn-friend-action" onclick="NexusGame.copyReferralLink()">
                    <i class="fas fa-link"></i> Пригласить друга
                </button>
            </div>
        `;
    },

    // Поиск друзей
    searchFriends() {
        // Здесь нужно реализовать поиск друзей
        this.showNotification('Функция в разработке', 'info');
    },

    // Показать вкладку друзей
    showFriendsTab(tab) {
        // Здесь нужно реализовать переключение вкладок друзей
    },

    // Загрузка профиля
    async loadProfile() {
        const container = document.getElementById('tab-profile');
        if (!container || !this.state.user) return;
        
        const user = this.state.user;
        const winRate = user.total_bets > 0 ? ((user.total_wins / user.total_bets) * 100).toFixed(1) : 0;
        
        container.innerHTML = `
            <div class="profile-full">
                <div class="profile-card">
                    <div class="profile-header-large">
                        <div class="profile-avatar-large">
                            <img src="${user.avatar_url || ''}" alt="Аватар">
                            <div class="profile-level-large">${user.level}</div>
                        </div>
                        <div class="profile-info-large">
                            <h3>${user.first_name}</h3>
                            <div class="profile-username">@${user.username}</div>
                            ${user.profile_title ? `<div class="profile-title-large">${user.profile_title}</div>` : ''}
                        </div>
                    </div>
                    
                    <div class="profile-stats-grid">
                        <div class="stat-card">
                            <div class="stat-icon"><i class="fas fa-coins"></i></div>
                            <div class="stat-value">${this.formatNumber(user.balance_nc)}</div>
                            <div class="stat-label">Nexus Coins</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-icon"><i class="fas fa-gem"></i></div>
                            <div class="stat-value">${user.balance_nd.toFixed(2)}</div>
                            <div class="stat-label">Nexus Diamonds</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-icon"><i class="fas fa-trophy"></i></div>
                            <div class="stat-value">${user.total_wins || 0}</div>
                            <div class="stat-label">Побед</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-icon"><i class="fas fa-chart-line"></i></div>
                            <div class="stat-value">${winRate}%</div>
                            <div class="stat-label">Винрейт</div>
                        </div>
                    </div>
                </div>
                
                <div class="profile-actions">
                    <button class="profile-action-btn" onclick="NexusGame.showModal('inventory-modal')">
                        <i class="fas fa-archive"></i> Инвентарь
                    </button>
                    <button class="profile-action-btn" onclick="NexusGame.editProfile()">
                        <i class="fas fa-edit"></i> Редактировать
                    </button>
                    <button class="profile-action-btn" onclick="NexusGame.viewAchievements()">
                        <i class="fas fa-award"></i> Достижения
                    </button>
                </div>
                
                <div class="profile-history">
                    <h4><i class="fas fa-history"></i> История игр</h4>
                    <div class="history-list" id="profile-history">
                        <div class="history-loading">
                            <i class="fas fa-spinner fa-spin"></i>
                            <p>Загрузка истории...</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // Загружаем историю игр
        this.loadGameHistory();
    },

    // Загрузка истории игр
    async loadGameHistory() {
        if (!this.state.user) return;
        
        try {
            const response = await fetch(this.config.API_URL + '/api/user/games', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: this.state.user.id,
                    limit: 10
                })
            });
            
            const data = await response.json();
            
            if (data.success && data.games.length > 0) {
                const container = document.getElementById('profile-history');
                if (container) {
                    container.innerHTML = data.games.map(game => `
                        <div class="history-item ${game.result}">
                            <div class="history-game">${this.getGameName(game.game_type)}</div>
                            <div class="history-details">
                                <span class="history-bet">${this.formatNumber(game.bet_amount)} ⚡</span>
                                <span class="history-arrow">→</span>
                                <span class="history-win ${game.win_amount > 0 ? 'win' : 'lose'}">
                                    ${game.win_amount > 0 ? '+' : ''}${this.formatNumber(game.win_amount)} ⚡
                                </span>
                            </div>
                            <div class="history-time">${game.time_ago}</div>
                        </div>
                    `).join('');
                }
            }
        } catch (error) {
            console.error('Ошибка загрузки истории игр:', error);
        }
    },

    // Получить название игры
    getGameName(gameType) {
        const names = {
            slots: '🎰 Слоты',
            dice: '🎲 Кости',
            crash: '📈 Краш',
            roulette: '🎡 Рулетка',
            blackjack: '🃏 Блэкджек',
            poker: '♠️ Покер'
        };
        return names[gameType] || gameType;
    },

    // Загрузка админ панели
    async loadAdminPanel() {
        if (!this.state.user || !this.state.user.is_admin) {
            this.showNotification('Доступ запрещен', 'error');
            return;
        }
        
        const container = document.getElementById('tab-admin');
        if (!container) return;
        
        container.innerHTML = `
            <div class="admin-panel-header">
                <h3><i class="fas fa-crown"></i> Панель администратора</h3>
                <p>Управление системой Nexus Game</p>
            </div>
            
            <div class="admin-quick-actions">
                <button class="admin-action-btn" onclick="NexusGame.showModal('admin-modal')">
                    <i class="fas fa-chart-bar"></i> Полная статистика
                </button>
                <button class="admin-action-btn" onclick="NexusGame.showAddFundsModal()">
                    <i class="fas fa-coins"></i> Выдать валюту
                </button>
                <button class="admin-action-btn" onclick="NexusGame.showCreatePromocodeModal()">
                    <i class="fas fa-gift"></i> Создать промокод
                </button>
            </div>
            
            <div class="admin-stats-preview">
                <h4>Краткая статистика</h4>
                <div class="stats-grid" id="admin-stats-preview">
                    <div class="stat-preview">
                        <i class="fas fa-users"></i>
                        <div>Загрузка...</div>
                    </div>
                </div>
            </div>
        `;
        
        // Загружаем статистику
        this.loadAdminStatsPreview();
    },

    // Загрузка предпросмотра статистики
    async loadAdminStatsPreview() {
        if (!this.state.user || !this.state.user.is_admin) return;
        
        try {
            const response = await fetch(this.config.API_URL + '/api/admin/stats', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    admin_id: this.state.user.id
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                const container = document.getElementById('admin-stats-preview');
                if (container) {
                    const stats = data.stats;
                    container.innerHTML = `
                        <div class="stat-preview">
                            <i class="fas fa-users"></i>
                            <div class="stat-value">${stats.total_users}</div>
                            <div class="stat-label">Пользователей</div>
                        </div>
                        <div class="stat-preview">
                            <i class="fas fa-user-check"></i>
                            <div class="stat-value">${stats.online_users}</div>
                            <div class="stat-label">Онлайн</div>
                        </div>
                        <div class="stat-preview">
                            <i class="fas fa-gamepad"></i>
                            <div class="stat-value">${stats.today_bets}</div>
                            <div class="stat-label">Игр сегодня</div>
                        </div>
                        <div class="stat-preview">
                            <i class="fas fa-coins"></i>
                            <div class="stat-value">${this.formatNumber(stats.total_nc)}</div>
                            <div class="stat-label">Всего NC</div>
                        </div>
                    `;
                }
            }
        } catch (error) {
            console.error('Ошибка загрузки статистики:', error);
        }
    },

    // Показать вкладку админ панели
    showAdminTab(tab) {
        // Здесь нужно реализовать переключение вкладок админ панели
    },

    // Загрузка рейтинга
    async loadLeaderboard() {
        try {
            const response = await fetch(this.config.API_URL + '/api/leaderboard');
            const data = await response.json();
            
            if (data.success) {
                // Здесь можно обновить отображение рейтинга
                console.log('Рейтинг загружен:', data.leaderboard.length, 'игроков');
            }
        } catch (error) {
            console.error('Ошибка загрузки рейтинга:', error);
        }
    },

    // Обработка чата
    handleChatMessage(message) {
        const container = document.getElementById('chat-messages');
        if (!container) return;
        
        const messageElement = document.createElement('div');
        messageElement.className = 'chat-message';
        messageElement.innerHTML = `
            <div class="chat-user">${message.username}</div>
            <div class="chat-text">${message.message}</div>
            <div class="chat-time">${new Date(message.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
        `;
        
        container.appendChild(messageElement);
        container.scrollTop = container.scrollHeight;
        
        // Обновляем счетчик непрочитанных
        const chatBadge = document.getElementById('chat-badge');
        if (chatBadge && document.getElementById('chat-modal').style.display === 'none') {
            const currentCount = parseInt(chatBadge.textContent) || 0;
            chatBadge.textContent = currentCount + 1;
            chatBadge.style.display = 'flex';
        }
    },

    // Отправить сообщение в чат
    sendChatMessage() {
        const input = document.getElementById('chat-input');
        const message = input.value.trim();
        
        if (!message || !this.state.user || !this.state.ws) return;
        
        // Отправляем через WebSocket
        this.state.ws.send(JSON.stringify({
            type: 'chat_message',
            user_id: this.state.user.id,
            message: message
        }));
        
        input.value = '';
        
        // Показываем отправленное сообщение локально
        this.handleChatMessage({
            username: this.state.user.username,
            message: message,
            timestamp: new Date().toISOString()
        });
    },

    // Показать чат
    showChat() {
        this.showModal('chat-modal');
        
        // Сбрасываем счетчик непрочитанных
        const chatBadge = document.getElementById('chat-badge');
        if (chatBadge) {
            chatBadge.textContent = '0';
            chatBadge.style.display = 'none';
        }
    },

    // Обработка статуса печати
    handleTypingStatus(data) {
        // Здесь можно реализовать отображение "Печатает..."
    },

    // Обработка онлайн статуса
    handleUserOnline(data) {
        // Обновляем счетчик онлайн
        const onlineCount = document.getElementById('online-count');
        if (onlineCount) {
            const current = parseInt(onlineCount.textContent) || 0;
            onlineCount.textContent = current + 1;
        }
    },

    // Обработка офлайн статуса
    handleUserOffline(data) {
        // Обновляем счетчик онлайн
        const onlineCount = document.getElementById('online-count');
        if (onlineCount) {
            const current = parseInt(onlineCount.textContent) || 1;
            onlineCount.textContent = Math.max(0, current - 1);
        }
    },

    // Обработка результата игры
    handleGameResult(data) {
        // Здесь можно реализовать отображение результатов игр других игроков
    },

    // Обновление суммы обмена
    updateExchangeAmount(percentage) {
        const maxNC = this.state.is_owner ? 1000000000 : this.state.balance_nc;
        const ncAmount = (maxNC * percentage) / 100;
        
        // Округляем до ближайших 100,000 NC
        const roundedNC = Math.floor(ncAmount / 100000) * 100000;
        
        // Рассчитываем ND с учетом комиссии
        const ndAmount = (roundedNC / 1000000) * 0.95; // 5% комиссия
        const feeAmount = (roundedNC / 1000000) * 0.05;
        
        // Обновляем поля
        document.getElementById('exchange-nc').value = roundedNC;
        document.getElementById('exchange-nd').value = ndAmount.toFixed(2);
        document.getElementById('exchange-fee').textContent = feeAmount.toFixed(2);
    },

    // Обновление кастомной суммы
    updateCustomAmount(amount) {
        // Можно добавить логику валидации
    },

    // Показать модальное окно добавления средств
    showAddFundsModal() {
        this.showModal('add-funds-modal');
    },

    // Показать модальное окно обмена
    showExchangeModal() {
        this.showModal('exchange-modal');
        this.updateExchangeAmount(0);
    },

    // Активировать промокод
    async activatePromocode() {
        const input = document.getElementById('promocode-input');
        const code = input.value.trim();
        
        if (!code) {
            this.showNotification('Введите промокод', 'error');
            return;
        }
        
        if (!this.state.user) {
            this.showNotification('Войдите в систему', 'error');
            return;
        }
        
        try {
            const response = await fetch(this.config.API_URL + '/api/promocode/activate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: this.state.user.id,
                    code: code
                })
            });
            
            const data = await response.json();
            
            const resultDiv = document.getElementById('promocode-result');
            
            if (data.success) {
                resultDiv.innerHTML = `
                    <div class="promocode-success">
                        <i class="fas fa-check-circle"></i>
                        Промокод активирован! Получено: 
                        ${data.nc_received > 0 ? `${this.formatNumber(data.nc_received)} ⚡` : ''}
                        ${data.nd_received > 0 ? `${data.nd_received.toFixed(2)} 💎` : ''}
                    </div>
                `;
                
                // Обновляем баланс
                this.state.balance_nc = data.new_balance_nc;
                this.state.balance_nd = data.new_balance_nd;
                this.updateBalanceDisplay();
                
                input.value = '';
            } else {
                resultDiv.innerHTML = `
                    <div class="promocode-error">
                        <i class="fas fa-times-circle"></i>
                        ${data.error || 'Ошибка активации промокода'}
                    </div>
                `;
            }
        } catch (error) {
            console.error('Ошибка активации промокода:', error);
            this.showNotification('Ошибка соединения', 'error');
        }
    },

    // Обмен валюты
    async exchangeCurrency() {
        const ncInput = document.getElementById('exchange-nc');
        const ncAmount = parseFloat(ncInput.value);
        
        if (!ncAmount || ncAmount < 1000000) {
            this.showNotification('Минимальная сумма обмена: 1,000,000 ⚡', 'error');
            return;
        }
        
        if (ncAmount > this.state.balance_nc && !this.state.is_owner) {
            this.showNotification('Недостаточно Nexus Coins', 'error');
            return;
        }
        
        try {
            const response = await fetch(this.config.API_URL + '/api/exchange/nc-to-nd', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: this.state.user.id,
                    amount_nc: ncAmount
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.showNotification(`Успешно обменяно ${this.formatNumber(ncAmount)} ⚡ на ${data.nd_received.toFixed(2)} 💎`, 'success');
                
                // Обновляем баланс
                this.state.balance_nc = data.new_balance_nc;
                this.state.balance_nd = data.new_balance_nd;
                this.updateBalanceDisplay();
                
                // Закрываем модальное окно
                this.closeModal('exchange-modal');
            } else {
                this.showNotification(data.error || 'Ошибка обмена', 'error');
            }
        } catch (error) {
            console.error('Ошибка обмена валюты:', error);
            this.showNotification('Ошибка соединения', 'error');
        }
    },

    // Добавить средства
    addFunds() {
        // Здесь нужно реализовать логику пополнения баланса
        this.showNotification('Функция пополнения баланса в разработке', 'info');
    },

    // Показать страницу
    showPage(page) {
        switch (page) {
            case 'home':
                this.showTab('games');
                break;
            case 'leaderboard':
                this.showLeaderboard();
                break;
            case 'inventory':
                this.showModal('inventory-modal');
                break;
            case 'settings':
                this.showSettings();
                break;
        }
    },

    // Показать рейтинг
    showLeaderboard() {
        // Здесь нужно реализовать отображение рейтинга
        this.showNotification('Рейтинг в разработке', 'info');
    },

    // Показать настройки
    showSettings() {
        // Здесь нужно реализовать отображение настроек
        this.showNotification('Настройки в разработке', 'info');
    },

    // Редактировать профиль
    editProfile() {
        this.showNotification('Редактирование профиля в разработке', 'info');
    },

    // Просмотр достижений
    viewAchievements() {
        this.showNotification('Достижения в разработке', 'info');
    },

    // Показать модальное окно добавления друга
    showAddFriendModal() {
        this.showNotification('Добавление друга в разработке', 'info');
    },

    // Копировать реферальную ссылку
    copyReferralLink() {
        if (!this.state.user) return;
        
        const link = `${window.location.origin}?ref=${this.state.user.referral_code}`;
        
        navigator.clipboard.writeText(link).then(() => {
            this.showNotification('Реферальная ссылка скопирована!', 'success');
        }).catch(() => {
            this.showNotification('Не удалось скопировать ссылку', 'error');
        });
    },

    // Показать модальное окно создания промокода
    showCreatePromocodeModal() {
        this.showNotification('Создание промокода в разработке', 'info');
    }
};

// Глобальные функции для вызова из HTML
window.showModal = (modalId) => NexusGame.showModal(modalId);
window.closeModal = (modalId) => NexusGame.closeModal(modalId);
window.playGame = () => NexusGame.quickPlay('slots');
window.changeBet = (amount) => NexusGame.changeBet(amount);
window.setBet = (amount) => NexusGame.setBet(amount);
window.quickPlay = (gameType) => NexusGame.quickPlay(gameType);
window.showTab = (tabName) => NexusGame.showTab(tabName);
window.showPage = (page) => NexusGame.showPage(page);
window.showChat = () => NexusGame.showChat();
window.sendChatMessage = () => NexusGame.sendChatMessage();
window.activatePromocode = () => NexusGame.activatePromocode();
window.exchangeCurrency = () => NexusGame.exchangeCurrency();
window.showAddFundsModal = () => NexusGame.showAddFundsModal();
window.showExchangeModal = () => NexusGame.showExchangeModal();
window.loadAdminStats = () => NexusGame.loadAdminStatsPreview();

// Инициализация при загрузке
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        NexusGame.init();
    });
} else {
    NexusGame.init();
}
