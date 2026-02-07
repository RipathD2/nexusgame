// ==================== NEXUS GAME - МАГАЗИН ====================

window.Shop = {
    // Текущая категория
    currentCategory: 'cards',
    categories: {},
    userInventory: {},

    // Инициализация магазина
    async init() {
        console.log('🛍️ Инициализация магазина...');
        await this.loadCategories();
        await this.loadUserInventory();
        this.initEventListeners();
    },

    // Загрузка категорий товаров
    async loadCategories() {
        try {
            const response = await fetch(NexusGame.config.API_URL + '/api/shop/items');
            const data = await response.json();
            
            if (data.success) {
                this.categories = data.categories;
                this.renderCategories();
                this.showCategory(this.currentCategory);
            }
        } catch (error) {
            console.error('Ошибка загрузки категорий:', error);
            this.loadDemoCategories();
        }
    },

    // Демо категории (на случай если API не работает)
    loadDemoCategories() {
        this.categories = {
            cards: [
                {
                    id: 'card_1',
                    name: 'Классическая колода',
                    type: 'card',
                    rarity: 'common',
                    price_nc: 512000,
                    price_nd: 0,
                    description: 'Стандартная колода карт для игры'
                },
                {
                    id: 'card_2',
                    name: 'Золотая колода',
                    type: 'card',
                    rarity: 'rare',
                    price_nc: 2500000,
                    price_nd: 2.5,
                    description: 'Роскошная золотая колода'
                },
                {
                    id: 'card_3',
                    name: 'Драконья колода',
                    type: 'card',
                    rarity: 'epic',
                    price_nc: 10000000,
                    price_nd: 10,
                    description: 'Колода с изображениями драконов'
                }
            ],
            hats: [
                {
                    id: 'hat_1',
                    name: 'Бейсболка новичка',
                    type: 'hat',
                    rarity: 'common',
                    price_nc: 512000,
                    price_nd: 0,
                    description: 'Простая бейсболка для новичков'
                },
                {
                    id: 'hat_2',
                    name: 'Цилиндр волшебника',
                    type: 'hat',
                    rarity: 'rare',
                    price_nc: 1500000,
                    price_nd: 1.5,
                    description: 'Элегантный цилиндр волшебника'
                }
            ],
            backgrounds: [
                {
                    id: 'bg_1',
                    name: 'Звёздная ночь',
                    type: 'background',
                    rarity: 'common',
                    price_nc: 220000,
                    price_nd: 0,
                    description: 'Красивое ночное небо со звёздами'
                },
                {
                    id: 'bg_2',
                    name: 'Неоновый город',
                    type: 'background',
                    rarity: 'rare',
                    price_nc: 750000,
                    price_nd: 0.75,
                    description: 'Футуристический неоновый город'
                }
            ],
            titles: [
                {
                    id: 'title_1',
                    name: 'Новичок',
                    type: 'title',
                    rarity: 'common',
                    price_nc: 100000,
                    price_nd: 0,
                    text: '🎮 НОВИЧОК',
                    description: 'Титул для новых игроков'
                },
                {
                    id: 'title_2',
                    name: 'Везунчик',
                    type: 'title',
                    rarity: 'rare',
                    price_nc: 2000000,
                    price_nd: 2,
                    text: '🍀 ВЕЗУНЧИК',
                    description: 'Для удачливых игроков'
                }
            ],
            frames: [
                {
                    id: 'frame_1',
                    name: 'Простая рамка',
                    type: 'frame',
                    rarity: 'common',
                    price_nc: 100000,
                    price_nd: 0,
                    description: 'Базовая рамка для профиля'
                },
                {
                    id: 'frame_2',
                    name: 'Серебряная рамка',
                    type: 'frame',
                    rarity: 'rare',
                    price_nc: 1000000,
                    price_nd: 1,
                    description: 'Элегантная серебряная рамка'
                }
            ],
            badges: [
                {
                    id: 'badge_1',
                    name: 'Первый депозит',
                    type: 'badge',
                    rarity: 'common',
                    price_nc: 0,
                    price_nd: 0,
                    description: 'За первый депозит в игре',
                    is_achievement: true
                },
                {
                    id: 'badge_2',
                    name: 'Первая победа',
                    type: 'badge',
                    rarity: 'common',
                    price_nc: 0,
                    price_nd: 0,
                    description: 'За первую победу в игре',
                    is_achievement: true
                }
            ]
        };
        
        this.renderCategories();
        this.showCategory(this.currentCategory);
    },

    // Загрузка инвентаря пользователя
    async loadUserInventory() {
        if (!NexusGame.state.user) return;
        
        try {
            const response = await fetch(NexusGame.config.API_URL + '/api/user/inventory', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: NexusGame.state.user.id
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.userInventory = data.inventory;
            }
        } catch (error) {
            console.error('Ошибка загрузки инвентаря:', error);
            // Демо инвентарь
            this.userInventory = {
                cards: ['card_1'],
                hats: [],
                backgrounds: [],
                titles: [],
                frames: ['frame_1'],
                badges: ['badge_1']
            };
        }
    },

    // Инициализация обработчиков событий
    initEventListeners() {
        // Категории в модальном окне магазина
        document.querySelectorAll('.category-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const category = e.currentTarget.dataset.category;
                this.showCategory(category);
            });
        });
        
        // Вкладки в модальном окне инвентаря
        document.querySelectorAll('.inv-tab').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tab = e.currentTarget.dataset.tab;
                this.showInventoryTab(tab);
            });
        });
    },

    // Отображение категорий
    renderCategories() {
        const container = document.querySelector('.shop-categories');
        if (!container) return;
        
        const categories = Object.keys(this.categories);
        
        container.innerHTML = categories.map(category => `
            <button class="category-btn ${category === this.currentCategory ? 'active' : ''}" 
                    data-category="${category}">
                ${this.getCategoryIcon(category)} ${this.getCategoryName(category)}
                <span class="category-count">${this.categories[category].length}</span>
            </button>
        `).join('');
        
        // Добавляем обработчики
        container.querySelectorAll('.category-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const category = e.currentTarget.dataset.category;
                this.showCategory(category);
            });
        });
    },

    // Показать категорию
    showCategory(category) {
        this.currentCategory = category;
        
        // Обновляем активную кнопку
        document.querySelectorAll('.category-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.category === category) {
                btn.classList.add('active');
            }
        });
        
        // Отображаем товары
        this.renderItems(category);
    },

    // Отображение товаров категории
    renderItems(category) {
        const items = this.categories[category] || [];
        const container = document.getElementById('shop-items');
        if (!container) return;
        
        container.innerHTML = items.map(item => `
            <div class="shop-item" data-item-id="${item.id}">
                <div class="item-image ${item.rarity}">
                    <div class="item-icon">${this.getItemIcon(item)}</div>
                    <div class="item-rarity">${this.getRarityName(item.rarity)}</div>
                </div>
                
                <div class="item-info">
                    <h4 class="item-name">${item.name}</h4>
                    <p class="item-description">${item.description || ''}</p>
                    
                    <div class="item-price">
                        ${item.price_nc > 0 ? `
                            <span class="price-nc">
                                <i class="fas fa-bolt"></i>
                                ${NexusGame.formatNumber(item.price_nc)}
                            </span>
                        ` : ''}
                        
                        ${item.price_nd > 0 ? `
                            <span class="price-nd">
                                <i class="fas fa-gem"></i>
                                ${item.price_nd.toFixed(2)}
                            </span>
                        ` : ''}
                        
                        ${item.price_nc === 0 && item.price_nd === 0 ? `
                            <span class="price-free">БЕСПЛАТНО</span>
                        ` : ''}
                    </div>
                    
                    <div class="item-actions">
                        ${this.hasItem(item.id) ? `
                            <button class="btn-owned" disabled>
                                <i class="fas fa-check"></i> УЖЕ КУПЛЕНО
                            </button>
                        ` : `
                            <button class="btn-buy" onclick="Shop.buyItem('${item.id}')"
                                    ${this.canAfford(item) ? '' : 'disabled'}>
                                ${this.canAfford(item) ? 'КУПИТЬ' : 'НЕДОСТАТОЧНО'}
                            </button>
                        `}
                        
                        <button class="btn-preview" onclick="Shop.previewItem('${item.id}')">
                            <i class="fas fa-eye"></i> ПРЕДПРОСМОТР
                        </button>
                    </div>
                </div>
            </div>
        `).join('');
    },

    // Проверить может ли пользователь купить товар
    canAfford(item) {
        if (!NexusGame.state.user) return false;
        
        if (NexusGame.state.is_owner) return true;
        
        const canAffordNC = item.price_nc <= NexusGame.state.balance_nc;
        const canAffordND = item.price_nd <= NexusGame.state.balance_nd;
        
        return canAffordNC && canAffordND;
    },

    // Проверить есть ли товар у пользователя
    hasItem(itemId) {
        if (!this.userInventory) return false;
        
        // Ищем во всех категориях инвентаря
        for (const category in this.userInventory) {
            if (this.userInventory[category].includes(itemId)) {
                return true;
            }
        }
        
        return false;
    },

    // Купить товар
    async buyItem(itemId) {
        if (!NexusGame.state.user) {
            NexusGame.showNotification('Войдите в систему', 'error');
            return;
        }
        
        // Находим товар
        let item = null;
        for (const category in this.categories) {
            item = this.categories[category].find(i => i.id === itemId);
            if (item) break;
        }
        
        if (!item) {
            NexusGame.showNotification('Товар не найден', 'error');
            return;
        }
        
        // Проверяем может ли купить
        if (!this.canAfford(item) && !NexusGame.state.is_owner) {
            NexusGame.showNotification('Недостаточно средств', 'error');
            return;
        }
        
        // Проверяем есть ли уже
        if (this.hasItem(itemId)) {
            NexusGame.showNotification('У вас уже есть этот предмет', 'error');
            return;
        }
        
        // Показываем загрузку
        NexusGame.showNotification('Покупка...', 'info');
        
        try {
            const response = await fetch(NexusGame.config.API_URL + '/api/shop/purchase', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: NexusGame.state.user.id,
                    item_id: itemId
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                // Обновляем баланс
                NexusGame.state.balance_nc = data.new_balance_nc;
                NexusGame.state.balance_nd = data.new_balance_nd;
                NexusGame.updateBalanceDisplay();
                
                // Добавляем в инвентарь
                this.addToInventory(item);
                
                // Показываем успех
                NexusGame.showNotification(
                    `Покупка успешна! ${item.name} добавлен в инвентарь.`,
                    'success'
                );
                
                // Обновляем отображение
                this.renderItems(this.currentCategory);
                
                // Анимация
                this.createPurchaseAnimation(item);
                
            } else {
                NexusGame.showNotification(data.error || 'Ошибка покупки', 'error');
            }
        } catch (error) {
            console.error('Ошибка покупки:', error);
            NexusGame.showNotification('Ошибка соединения', 'error');
        }
    },

    // Добавить в инвентарь
    addToInventory(item) {
        if (!this.userInventory[item.type + 's']) {
            this.userInventory[item.type + 's'] = [];
        }
        
        this.userInventory[item.type + 's'].push(item.id);
    },

    // Предпросмотр товара
    previewItem(itemId) {
        // Находим товар
        let item = null;
        for (const category in this.categories) {
            item = this.categories[category].find(i => i.id === itemId);
            if (item) break;
        }
        
        if (!item) return;
        
        // Создаем модальное окно предпросмотра
        const previewModal = document.createElement('div');
        previewModal.className = 'modal';
        previewModal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.8);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 10002;
        `;
        
        previewModal.innerHTML = `
            <div class="preview-content" style="
                background: #1a1a2e;
                padding: 30px;
                border-radius: 20px;
                max-width: 400px;
                width: 90%;
                text-align: center;
                border: 2px solid ${this.getRarityColor(item.rarity)};
            ">
                <h3 style="margin-bottom: 20px;">${item.name}</h3>
                
                <div class="preview-icon" style="
                    font-size: 80px;
                    margin: 20px 0;
                    color: ${this.getRarityColor(item.rarity)};
                ">
                    ${this.getItemIcon(item)}
                </div>
                
                <div class="preview-info" style="margin: 20px 0;">
                    <div class="preview-rarity" style="
                        background: ${this.getRarityColor(item.rarity)};
                        color: white;
                        padding: 5px 15px;
                        border-radius: 20px;
                        display: inline-block;
                        margin-bottom: 10px;
                    ">
                        ${this.getRarityName(item.rarity)}
                    </div>
                    
                    <p style="color: #b0b0d0; margin: 10px 0;">
                        ${item.description || 'Описание отсутствует'}
                    </p>
                    
                    <div class="preview-price" style="margin: 20px 0;">
                        ${item.price_nc > 0 ? `
                            <div style="color: #fdcb6e; font-size: 24px;">
                                <i class="fas fa-bolt"></i> ${NexusGame.formatNumber(item.price_nc)}
                            </div>
                        ` : ''}
                        
                        ${item.price_nd > 0 ? `
                            <div style="color: #00b894; font-size: 24px;">
                                <i class="fas fa-gem"></i> ${item.price_nd.toFixed(2)}
                            </div>
                        ` : ''}
                    </div>
                </div>
                
                <div class="preview-actions" style="margin-top: 20px;">
                    <button onclick="this.closest('.modal').remove()" style="
                        background: #6c5ce7;
                        color: white;
                        border: none;
                        padding: 12px 30px;
                        border-radius: 10px;
                        cursor: pointer;
                        font-weight: bold;
                    ">
                        ЗАКРЫТЬ
                    </button>
                </div>
            </div>
        `;
        
        document.body.appendChild(previewModal);
        
        // Закрытие по клику на фон
        previewModal.addEventListener('click', (e) => {
            if (e.target === previewModal) {
                previewModal.remove();
            }
        });
    },

    // Анимация покупки
    createPurchaseAnimation(item) {
        const animation = document.createElement('div');
        animation.className = 'purchase-animation';
        animation.innerHTML = this.getItemIcon(item);
        animation.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            font-size: 60px;
            z-index: 10001;
            pointer-events: none;
            animation: purchaseFloat 1.5s ease-out forwards;
            color: ${this.getRarityColor(item.rarity)};
        `;
        
        document.body.appendChild(animation);
        
        // Удаляем после анимации
        setTimeout(() => animation.remove(), 1500);
        
        // Добавляем стили анимации
        if (!document.getElementById('purchase-animation-style')) {
            const style = document.createElement('style');
            style.id = 'purchase-animation-style';
            style.textContent = `
                @keyframes purchaseFloat {
                    0% {
                        transform: translate(-50%, -50%) scale(0.5);
                        opacity: 0;
                    }
                    20% {
                        transform: translate(-50%, -150%) scale(1);
                        opacity: 1;
                    }
                    80% {
                        transform: translate(-50%, -200%) scale(1);
                        opacity: 1;
                    }
                    100% {
                        transform: translate(-50%, -250%) scale(0.5);
                        opacity: 0;
                    }
                }
            `;
            document.head.appendChild(style);
        }
    },

    // Показать вкладку инвентаря
    showInventoryTab(tab) {
        const container = document.getElementById('inventory-items');
        if (!container) return;
        
        switch (tab) {
            case 'equipped':
                this.showEquippedItems();
                break;
            default:
                this.showInventoryCategory(tab);
        }
    },

    // Показать экипированные предметы
    showEquippedItems() {
        const container = document.getElementById('inventory-items');
        if (!container || !NexusGame.state.user) return;
        
        const user = NexusGame.state.user;
        
        container.innerHTML = `
            <div class="equipped-view">
                <h4 style="margin-bottom: 20px;">Надетые предметы</h4>
                
                <div class="equipment-slots">
                    <div class="equipment-slot hat-slot" onclick="Shop.unequipItem('hat')">
                        <div class="slot-label">Шапка</div>
                        <div class="slot-content">
                            ${user.profile_hat ? '✅ Надета' : '❌ Не надета'}
                        </div>
                        ${user.profile_hat ? `
                            <button class="btn-unequip" onclick="event.stopPropagation(); Shop.unequipItem('hat')">
                                СНЯТЬ
                            </button>
                        ` : ''}
                    </div>
                    
                    <div class="equipment-slot frame-slot" onclick="Shop.unequipItem('frame')">
                        <div class="slot-label">Рамка</div>
                        <div class="slot-content">
                            ${user.profile_frame ? '✅ Надета' : '❌ Не надета'}
                        </div>
                        ${user.profile_frame ? `
                            <button class="btn-unequip" onclick="event.stopPropagation(); Shop.unequipItem('frame')">
                                СНЯТЬ
                            </button>
                        ` : ''}
                    </div>
                    
                    <div class="equipment-slot title-slot" onclick="Shop.unequipItem('title')">
                        <div class="slot-label">Титул</div>
                        <div class="slot-content">
                            ${user.profile_title || '❌ Не надет'}
                        </div>
                        ${user.profile_title ? `
                            <button class="btn-unequip" onclick="event.stopPropagation(); Shop.unequipItem('title')">
                                СНЯТЬ
                            </button>
                        ` : ''}
                    </div>
                    
                    <div class="equipment-slot badge-slot" onclick="Shop.unequipItem('badge')">
                        <div class="slot-label">Значок</div>
                        <div class="slot-content">
                            ${user.profile_badge ? '✅ Надет' : '❌ Не надет'}
                        </div>
                        ${user.profile_badge ? `
                            <button class="btn-unequip" onclick="event.stopPropagation(); Shop.unequipItem('badge')">
                                СНЯТЬ
                            </button>
                        ` : ''}
                    </div>
                </div>
                
                <div class="equipment-preview">
                    <h5>Предпросмотр профиля:</h5>
                    <div class="profile-preview">
                        <div class="preview-avatar" style="
                            width: 100px;
                            height: 100px;
                            background: #6c5ce7;
                            border-radius: 50%;
                            margin: 0 auto 20px;
                            border: ${user.profile_frame ? '4px solid gold' : '4px solid white'};
                        "></div>
                        <div class="preview-name" style="font-size: 18px; font-weight: bold;">
                            ${user.first_name}
                        </div>
                        ${user.profile_title ? `
                            <div class="preview-title" style="
                                background: rgba(255,255,255,0.2);
                                padding: 5px 15px;
                                border-radius: 20px;
                                margin-top: 10px;
                            ">
                                ${user.profile_title}
                            </div>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
    },

    // Снять предмет
    async unequipItem(itemType) {
        if (!NexusGame.state.user) return;
        
        try {
            const response = await fetch(NexusGame.config.API_URL + '/api/profile/unequip', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: NexusGame.state.user.id,
                    item_type: itemType
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                NexusGame.showNotification('Предмет снят', 'success');
                
                // Обновляем профиль
                NexusGame.state.user[`profile_${itemType}`] = null;
                NexusGame.updateProfileCustomization();
                
                // Обновляем отображение
                this.showEquippedItems();
            }
        } catch (error) {
            console.error('Ошибка снятия предмета:', error);
            NexusGame.showNotification('Ошибка соединения', 'error');
        }
    },

    // Показать категорию инвентаря
    showInventoryCategory(category) {
        const container = document.getElementById('inventory-items');
        if (!container || !this.userInventory) return;
        
        const items = this.userInventory[category] || [];
        
        container.innerHTML = `
            <div class="inventory-category">
                <h4 style="margin-bottom: 20px;">${this.getCategoryName(category)} (${items.length})</h4>
                
                ${items.length === 0 ? `
                    <div class="empty-inventory">
                        <i class="fas fa-box-open" style="font-size: 40px; color: #6c757d;"></i>
                        <p>В этой категории пока нет предметов</p>
                    </div>
                ` : `
                    <div class="inventory-grid">
                        ${items.map(itemId => {
                            const item = this.getItemById(itemId);
                            if (!item) return '';
                            
                            return `
                                <div class="inventory-item" data-item-id="${itemId}">
                                    <div class="item-icon ${item.rarity}">
                                        ${this.getItemIcon(item)}
                                    </div>
                                    <div class="item-name">${item.name}</div>
                                    <button class="btn-equip" onclick="Shop.equipItem('${itemId}')">
                                        НАДЕТЬ
                                    </button>
                                </div>
                            `;
                        }).join('')}
                    </div>
                `}
            </div>
        `;
    },

    // Надеть предмет
    async equipItem(itemId) {
        if (!NexusGame.state.user) return;
        
        const item = this.getItemById(itemId);
        if (!item) return;
        
        try {
            const response = await fetch(NexusGame.config.API_URL + '/api/profile/equip', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: NexusGame.state.user.id,
                    item_id: itemId,
                    item_type: item.type
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                NexusGame.showNotification(`${item.name} надет`, 'success');
                
                // Обновляем профиль
                NexusGame.state.user[`profile_${item.type}`] = itemId;
                NexusGame.updateProfileCustomization();
                
                // Обновляем отображение
                this.showInventoryTab('equipped');
            }
        } catch (error) {
            console.error('Ошибка надевания предмета:', error);
            NexusGame.showNotification('Ошибка соединения', 'error');
        }
    },

    // Найти товар по ID
    getItemById(itemId) {
        for (const category in this.categories) {
            const item = this.categories[category].find(i => i.id === itemId);
            if (item) return item;
        }
        return null;
    },

    // Вспомогательные функции
    getCategoryIcon(category) {
        const icons = {
            cards: '🃏',
            hats: '🧢',
            backgrounds: '🖼️',
            titles: '🏷️',
            frames: '⬜',
            badges: '🏅'
        };
        return icons[category] || '❓';
    },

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

    getRarityColor(rarity) {
        const colors = {
            common: '#6c757d',
            rare: '#007bff',
            epic: '#6f42c1',
            legendary: '#fd7e14',
            mythic: '#dc3545'
        };
        return colors[rarity] || '#6c757d';
    }
};

// Инициализация при загрузке
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        Shop.init();
    });
} else {
    Shop.init();
}

// Глобальные функции
window.showShopCategory = (category) => Shop.showCategory(category);
window.showInventoryTab = (tab) => Shop.showInventoryTab(tab);
window.buyItem = (itemId) => Shop.buyItem(itemId);
window.previewItem = (itemId) => Shop.previewItem(itemId);
window.unequipItem = (itemType) => Shop.unequipItem(itemType);
window.equipItem = (itemId) => Shop.equipItem(itemId);
