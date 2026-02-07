// ==================== NEXUS GAME - АДМИН ПАНЕЛЬ ====================

window.Admin = {
    // Статистика
    stats: null,
    users: [],
    promocodes: [],
    logs: [],

    // Инициализация
    async init() {
        console.log('👑 Инициализация админ панели...');
        
        if (!NexusGame.state.user || !NexusGame.state.user.is_admin) {
            console.log('Пользователь не является администратором');
            return;
        }
        
        await this.loadStats();
        await this.loadUsers();
        await this.loadPromocodes();
        await this.loadLogs();
        
        this.initEventListeners();
    },

    // Загрузка статистики
    async loadStats() {
        if (!NexusGame.state.user) return;
        
        try {
            const response = await fetch(NexusGame.config.API_URL + '/api/admin/stats', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    admin_id: NexusGame.state.user.id
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.stats = data.stats;
                this.displayStats();
            }
        } catch (error) {
            console.error('Ошибка загрузки статистики:', error);
        }
    },

    // Отображение статистики
    displayStats() {
        if (!this.stats) return;
        
        const container = document.getElementById('admin-stats');
        if (!container) return;
        
        container.innerHTML = `
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-users"></i></div>
                    <div class="stat-value">${this.stats.total_users || 0}</div>
                    <div class="stat-label">Всего пользователей</div>
                </div>
                
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-user-check"></i></div>
                    <div class="stat-value">${this.stats.online_users || 0}</div>
                    <div class="stat-label">Онлайн сейчас</div>
                </div>
                
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-gamepad"></i></div>
                    <div class="stat-value">${this.stats.today_bets || 0}</div>
                    <div class="stat-label">Игр сегодня</div>
                </div>
                
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-coins"></i></div>
                    <div class="stat-value">${NexusGame.formatNumber(this.stats.total_nc || 0)}</div>
                    <div class="stat-label">Всего NC в системе</div>
                </div>
                
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-gem"></i></div>
                    <div class="stat-value">${(this.stats.total_nd || 0).toFixed(2)}</div>
                    <div class="stat-label">Всего ND в системе</div>
                </div>
                
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-gift"></i></div>
                    <div class="stat-value">${this.stats.promocodes || 0}</div>
                    <div class="stat-label">Активных промокодов</div>
                </div>
                
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-store"></i></div>
                    <div class="stat-value">${this.stats.shop_items || 0}</div>
                    <div class="stat-label">Товаров в магазине</div>
                </div>
                
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-dice"></i></div>
                    <div class="stat-value">${this.stats.total_games || 0}</div>
                    <div class="stat-label">Всего сыграно игр</div>
                </div>
            </div>
            
            <div class="stats-actions">
                <button class="btn-refresh" onclick="Admin.loadStats()">
                    <i class="fas fa-sync"></i> Обновить статистику
                </button>
                <button class="btn-export" onclick="Admin.exportStats()">
                    <i class="fas fa-download"></i> Экспорт данных
                </button>
            </div>
        `;
    },

    // Загрузка пользователей
    async loadUsers() {
        if (!NexusGame.state.user) return;
        
        try {
            const response = await fetch(NexusGame.config.API_URL + '/api/admin/users', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    admin_id: NexusGame.state.user.id
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.users = data.users || [];
            }
        } catch (error) {
            console.error('Ошибка загрузки пользователей:', error);
        }
    },

    // Отображение пользователей
    displayUsers() {
        const container = document.getElementById('admin-users');
        if (!container) return;
        
        container.innerHTML = `
            <div class="users-header">
                <h4>Управление пользователями (${this.users.length})</h4>
                <div class="users-search">
                    <input type="text" id="user-search" placeholder="Поиск по имени или ID...">
                    <button onclick="Admin.searchUsers()">
                        <i class="fas fa-search"></i>
                    </button>
                </div>
            </div>
            
            <div class="users-table-container">
                <table class="users-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Имя</th>
                            <th>Уровень</th>
                            <th>Баланс NC</th>
                            <th>Баланс ND</th>
                            <th>Статус</th>
                            <th>Действия</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${this.users.slice(0, 20).map(user => `
                            <tr class="${user.is_online ? 'online' : 'offline'}">
                                <td class="user-id">${user.id}</td>
                                <td class="user-name">
                                    <div class="user-avatar-small">${user.first_name ? user.first_name.charAt(0) : '?'}</div>
                                    <div>
                                        <div class="user-display-name">${user.first_name || 'Неизвестный'}</div>
                                        <div class="user-username">@${user.username || 'user'}</div>
                                    </div>
                                </td>
                                <td class="user-level">${user.level || 1}</td>
                                <td class="user-balance-nc">${NexusGame.formatNumber(user.balance_nc || 0)}</td>
                                <td class="user-balance-nd">${(user.balance_nd || 0).toFixed(2)}</td>
                                <td class="user-status">
                                    <span class="status-badge ${user.is_online ? 'online' : 'offline'}">
                                        ${user.is_online ? '🟢 Онлайн' : '⚫ Офлайн'}
                                    </span>
                                    ${user.is_admin ? '<span class="admin-badge">👑 Админ</span>' : ''}
                                    ${user.is_banned ? '<span class="banned-badge">🚫 Бан</span>' : ''}
                                </td>
                                <td class="user-actions">
                                    <button class="btn-action" onclick="Admin.showUserActions('${user.id}')" title="Действия">
                                        <i class="fas fa-cog"></i>
                                    </button>
                                    <button class="btn-action" onclick="Admin.addBalanceModal('${user.id}')" title="Добавить баланс">
                                        <i class="fas fa-coins"></i>
                                    </button>
                                    <button class="btn-action" onclick="Admin.viewUserProfile('${user.id}')" title="Профиль">
                                        <i class="fas fa-user"></i>
                                    </button>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
            
            <div class="users-pagination">
                <button class="btn-prev" disabled>Назад</button>
                <span class="page-info">Страница 1 из 1</span>
                <button class="btn-next" disabled>Вперёд</button>
            </div>
        `;
    },

    // Поиск пользователей
    searchUsers() {
        const searchInput = document.getElementById('user-search');
        if (!searchInput) return;
        
        const query = searchInput.value.toLowerCase();
        
        const filteredUsers = this.users.filter(user => 
            (user.first_name && user.first_name.toLowerCase().includes(query)) ||
            (user.username && user.username.toLowerCase().includes(query)) ||
            (user.id && user.id.includes(query))
        );
        
        // Обновляем таблицу с отфильтрованными пользователями
        const tbody = document.querySelector('.users-table tbody');
        if (tbody) {
            tbody.innerHTML = filteredUsers.slice(0, 20).map(user => `
                <tr class="${user.is_online ? 'online' : 'offline'}">
                    <td class="user-id">${user.id}</td>
                    <td class="user-name">
                        <div class="user-avatar-small">${user.first_name ? user.first_name.charAt(0) : '?'}</div>
                        <div>
                            <div class="user-display-name">${user.first_name || 'Неизвестный'}</div>
                            <div class="user-username">@${user.username || 'user'}</div>
                        </div>
                    </td>
                    <td class="user-level">${user.level || 1}</td>
                    <td class="user-balance-nc">${NexusGame.formatNumber(user.balance_nc || 0)}</td>
                    <td class="user-balance-nd">${(user.balance_nd || 0).toFixed(2)}</td>
                    <td class="user-status">
                        <span class="status-badge ${user.is_online ? 'online' : 'offline'}">
                            ${user.is_online ? '🟢 Онлайн' : '⚫ Офлайн'}
                        </span>
                        ${user.is_admin ? '<span class="admin-badge">👑 Админ</span>' : ''}
                        ${user.is_banned ? '<span class="banned-badge">🚫 Бан</span>' : ''}
                    </td>
                    <td class="user-actions">
                        <button class="btn-action" onclick="Admin.showUserActions('${user.id}')" title="Действия">
                            <i class="fas fa-cog"></i>
                        </button>
                        <button class="btn-action" onclick="Admin.addBalanceModal('${user.id}')" title="Добавить баланс">
                            <i class="fas fa-coins"></i>
                        </button>
                        <button class="btn-action" onclick="Admin.viewUserProfile('${user.id}')" title="Профиль">
                            <i class="fas fa-user"></i>
                        </button>
                    </td>
                </tr>
            `).join('');
        }
    },

    // Показать действия для пользователя
    showUserActions(userId) {
        const user = this.users.find(u => u.id === userId);
        if (!user) return;
        
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.style.cssText = `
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
        
        modal.innerHTML = `
            <div class="user-actions-content" style="
                background: #1a1a2e;
                padding: 30px;
                border-radius: 20px;
                max-width: 400px;
                width: 90%;
            ">
                <h3 style="margin-bottom: 20px;">
                    Действия для пользователя
                </h3>
                
                <div class="user-info" style="margin-bottom: 20px;">
                    <div style="display: flex; align-items: center; gap: 15px; margin-bottom: 10px;">
                        <div style="width: 50px; height: 50px; background: #6c5ce7; border-radius: 50%; 
                             display: flex; align-items: center; justify-content: center; font-size: 20px; color: white;">
                            ${user.first_name ? user.first_name.charAt(0) : '?'}
                        </div>
                        <div>
                            <h4 style="margin: 0;">${user.first_name || 'Неизвестный'}</h4>
                            <p style="margin: 0; color: #b0b0d0;">@${user.username || 'user'}</p>
                        </div>
                    </div>
                    
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 15px;">
                        <div class="user-stat">
                            <div style="font-size: 12px; color: #b0b0d0;">Уровень</div>
                            <div style="font-weight: bold;">${user.level || 1}</div>
                        </div>
                        <div class="user-stat">
                            <div style="font-size: 12px; color: #b0b0d0;">Баланс NC</div>
                            <div style="font-weight: bold; color: #fdcb6e;">
                                ${NexusGame.formatNumber(user.balance_nc || 0)}
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="action-buttons" style="display: grid; gap: 10px;">
                    <button class="btn-action" onclick="Admin.addBalanceModal('${user.id}')" style="
                        background: #00b894;
                        color: white;
                        border: none;
                        padding: 12px;
                        border-radius: 10px;
                        cursor: pointer;
                        text-align: left;
                        display: flex;
                        align-items: center;
                        gap: 10px;
                    ">
                        <i class="fas fa-coins"></i>
                        Добавить баланс
                    </button>
                    
                    ${user.is_banned ? `
                        <button class="btn-action" onclick="Admin.unbanUser('${user.id}')" style="
                            background: #00b894;
                            color: white;
                            border: none;
                            padding: 12px;
                            border-radius: 10px;
                            cursor: pointer;
                            text-align: left;
                            display: flex;
                            align-items: center;
                            gap: 10px;
                        ">
                            <i class="fas fa-check-circle"></i>
                            Разбанить пользователя
                        </button>
                    ` : `
                        <button class="btn-action" onclick="Admin.banUser('${user.id}')" style="
                            background: #d63031;
                            color: white;
                            border: none;
                            padding: 12px;
                            border-radius: 10px;
                            cursor: pointer;
                            text-align: left;
                            display: flex;
                            align-items: center;
                            gap: 10px;
                        ">
                            <i class="fas fa-ban"></i>
                            Забанить пользователя
                        </button>
                    `}
                    
                    ${user.is_muted ? `
                        <button class="btn-action" onclick="Admin.unmuteUser('${user.id}')" style="
                            background: #00b894;
                            color: white;
                            border: none;
                            padding: 12px;
                            border-radius: 10px;
                            cursor: pointer;
                            text-align: left;
                            display: flex;
                            align-items: center;
                            gap: 10px;
                        ">
                            <i class="fas fa-volume-up"></i>
                            Размутить пользователя
                        </button>
                    ` : `
                        <button class="btn-action" onclick="Admin.muteUser('${user.id}')" style="
                            background: #fdcb6e;
                            color: #000;
                            border: none;
                            padding: 12px;
                            border-radius: 10px;
                            cursor: pointer;
                            text-align: left;
                            display: flex;
                            align-items: center;
                            gap: 10px;
                        ">
                            <i class="fas fa-volume-mute"></i>
                            Замутить пользователя
                        </button>
                    `}
                    
                    ${user.is_admin ? `
                        <button class="btn-action" onclick="Admin.removeAdmin('${user.id}')" style="
                            background: #d63031;
                            color: white;
                            border: none;
                            padding: 12px;
                            border-radius: 10px;
                            cursor: pointer;
                            text-align: left;
                            display: flex;
                            align-items: center;
                            gap: 10px;
                        ">
                            <i class="fas fa-user-minus"></i>
                            Убрать права администратора
                        </button>
                    ` : `
                        <button class="btn-action" onclick="Admin.makeAdmin('${user.id}')" style="
                            background: #6c5ce7;
                            color: white;
                            border: none;
                            padding: 12px;
                            border-radius: 10px;
                            cursor: pointer;
                            text-align: left;
                            display: flex;
                            align-items: center;
                            gap: 10px;
                        ">
                            <i class="fas fa-user-shield"></i>
                            Назначить администратором
                        </button>
                    `}
                    
                    <button class="btn-action" onclick="Admin.resetUserPassword('${user.id}')" style="
                        background: #0984e3;
                        color: white;
                        border: none;
                        padding: 12px;
                        border-radius: 10px;
                        cursor: pointer;
                        text-align: left;
                        display: flex;
                        align-items: center;
                        gap: 10px;
                    ">
                        <i class="fas fa-key"></i>
                        Сбросить пароль
                    </button>
                    
                    <button class="btn-action" onclick="Admin.deleteUser('${user.id}')" style="
                        background: #d63031;
                        color: white;
                        border: none;
                        padding: 12px;
                        border-radius: 10px;
                        cursor: pointer;
                        text-align: left;
                        display: flex;
                        align-items: center;
                        gap: 10px;
                    ">
                        <i class="fas fa-trash"></i>
                        Удалить пользователя
                    </button>
                </div>
                
                <div style="margin-top: 20px; text-align: center;">
                    <button onclick="this.closest('.modal').remove()" style="
                        background: #6c757d;
                        color: white;
                        border: none;
                        padding: 10px 20px;
                        border-radius: 10px;
                        cursor: pointer;
                    ">
                        ЗАКРЫТЬ
                    </button>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // Закрытие по клику на фон
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    },

    // Модальное окно добавления баланса
    addBalanceModal(userId) {
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.style.cssText = `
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
        
        modal.innerHTML = `
            <div class="add-balance-content" style="
                background: #1a1a2e;
                padding: 30px;
                border-radius: 20px;
                max-width: 400px;
                width: 90%;
            ">
                <h3 style="margin-bottom: 20px;">
                    <i class="fas fa-coins"></i> Добавить баланс
                </h3>
                
                <div class="balance-form">
                    <div class="form-group" style="margin-bottom: 15px;">
                        <label style="display: block; margin-bottom: 5px; color: #b0b0d0;">
                            Сумма NC:
                        </label>
                        <input type="number" id="add-nc-amount" 
                               style="width: 100%; padding: 10px; border-radius: 10px; border: 1px solid #6c5ce7; background: #0f0f23; color: white;"
                               placeholder="Введите сумму" value="1000">
                    </div>
                    
                    <div class="form-group" style="margin-bottom: 15px;">
                        <label style="display: block; margin-bottom: 5px; color: #b0b0d0;">
                            Сумма ND:
                        </label>
                        <input type="number" id="add-nd-amount" 
                               style="width: 100%; padding: 10px; border-radius: 10px; border: 1px solid #00b894; background: #0f0f23; color: white;"
                               placeholder="Введите сумму" value="0">
                    </div>
                    
                    <div class="form-group" style="margin-bottom: 20px;">
                        <label style="display: block; margin-bottom: 5px; color: #b0b0d0;">
                            Причина:
                        </label>
                        <input type="text" id="add-balance-reason" 
                               style="width: 100%; padding: 10px; border-radius: 10px; border: 1px solid #fdcb6e; background: #0f0f23; color: white;"
                               placeholder="Например: Бонус за активность">
                    </div>
                </div>
                
                <div class="quick-amounts" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 20px;">
                    <button class="quick-amount" onclick="document.getElementById('add-nc-amount').value = '1000'">
                        1,000 NC
                    </button>
                    <button class="quick-amount" onclick="document.getElementById('add-nc-amount').value = '5000'">
                        5,000 NC
                    </button>
                    <button class="quick-amount" onclick="document.getElementById('add-nc-amount').value = '10000'">
                        10,000 NC
                    </button>
                    <button class="quick-amount" onclick="document.getElementById('add-nd-amount').value = '0.5'">
                        0.5 ND
                    </button>
                    <button class="quick-amount" onclick="document.getElementById('add-nd-amount').value = '1'">
                        1 ND
                    </button>
                    <button class="quick-amount" onclick="document.getElementById('add-nd-amount').value = '5'">
                        5 ND
                    </button>
                </div>
                
                <div class="modal-actions" style="display: flex; gap: 10px;">
                    <button onclick="Admin.addBalance('${userId}')" style="
                        flex: 1;
                        background: #00b894;
                        color: white;
                        border: none;
                        padding: 12px;
                        border-radius: 10px;
                        cursor: pointer;
                        font-weight: bold;
                    ">
                        ДОБАВИТЬ
                    </button>
                    <button onclick="this.closest('.modal').remove()" style="
                        background: #6c757d;
                        color: white;
                        border: none;
                        padding: 12px;
                        border-radius: 10px;
                        cursor: pointer;
                    ">
                        ОТМЕНА
                    </button>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // Закрытие по клику на фон
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    },

    // Добавить баланс пользователю
    async addBalance(userId) {
        const ncAmount = parseFloat(document.getElementById('add-nc-amount').value) || 0;
        const ndAmount = parseFloat(document.getElementById('add-nd-amount').value) || 0;
        const reason = document.getElementById('add-balance-reason').value || '';
        
        if (ncAmount === 0 && ndAmount === 0) {
            NexusGame.showNotification('Введите сумму', 'error');
            return;
        }
        
        try {
            const response = await fetch(NexusGame.config.API_URL + '/api/admin/balance/add', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    admin_id: NexusGame.state.user.id,
                    user_id: userId,
                    amount_nc: ncAmount,
                    amount_nd: ndAmount,
                    reason: reason
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                NexusGame.showNotification(`Баланс добавлен: ${ncAmount} NC, ${ndAmount} ND`, 'success');
                
                // Закрываем модальное окно
                document.querySelector('.modal')?.remove();
                
                // Обновляем список пользователей
                await this.loadUsers();
                this.displayUsers();
            } else {
                NexusGame.showNotification(data.error || 'Ошибка', 'error');
            }
        } catch (error) {
            console.error('Ошибка добавления баланса:', error);
            NexusGame.showNotification('Ошибка соединения', 'error');
        }
    },

    // Забанить пользователя
    async banUser(userId) {
        if (!confirm('Вы уверены, что хотите забанить этого пользователя?')) {
            return;
        }
        
        const reason = prompt('Причина бана:') || 'Нарушение правил';
        
        try {
            const response = await fetch(NexusGame.config.API_URL + '/api/admin/ban', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    admin_id: NexusGame.state.user.id,
                    user_id: userId,
                    reason: reason
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                NexusGame.showNotification('Пользователь забанен', 'success');
                
                // Обновляем список пользователей
                await this.loadUsers();
                this.displayUsers();
                
                // Закрываем модальное окно
                document.querySelector('.modal')?.remove();
            }
        } catch (error) {
            console.error('Ошибка бана пользователя:', error);
            NexusGame.showNotification('Ошибка соединения', 'error');
        }
    },

    // Разбанить пользователя
    async unbanUser(userId) {
        try {
            const response = await fetch(NexusGame.config.API_URL + '/api/admin/unban', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    admin_id: NexusGame.state.user.id,
                    user_id: userId
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                NexusGame.showNotification('Пользователь разбанен', 'success');
                
                // Обновляем список пользователей
                await this.loadUsers();
                this.displayUsers();
                
                // Закрываем модальное окно
                document.querySelector('.modal')?.remove();
            }
        } catch (error) {
            console.error('Ошибка разбана пользователя:', error);
            NexusGame.showNotification('Ошибка соединения', 'error');
        }
    },

    // Загрузка промокодов
    async loadPromocodes() {
        if (!NexusGame.state.user) return;
        
        try {
            const response = await fetch(NexusGame.config.API_URL + '/api/admin/promocodes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    admin_id: NexusGame.state.user.id
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.promocodes = data.promocodes || [];
                this.displayPromocodes();
            }
        } catch (error) {
            console.error('Ошибка загрузки промокодов:', error);
        }
    },

    // Отображение промокодов
    displayPromocodes() {
        const container = document.getElementById('admin-promocodes');
        if (!container) return;
        
        container.innerHTML = `
            <div class="promocodes-header">
                <h4>Управление промокодами (${this.promocodes.length})</h4>
                <button class="btn-create-promo" onclick="Admin.createPromocodeModal()">
                    <i class="fas fa-plus"></i> Создать промокод
                </button>
            </div>
            
            <div class="promocodes-table-container">
                <table class="promocodes-table">
                    <thead>
                        <tr>
                            <th>Код</th>
                            <th>Награда NC</th>
                            <th>Награда ND</th>
                            <th>Использовано</th>
                            <th>Создал</th>
                            <th>Создан</th>
                            <th>Действия</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${this.promocodes.map(promo => `
                            <tr class="${promo.used_count >= promo.max_uses ? 'expired' : 'active'}">
                                <td class="promo-code">
                                    <span class="code-value">${promo.code}</span>
                                    <div class="code-stats">
                                        ${promo.used_count}/${promo.max_uses} использований
                                    </div>
                                </td>
                                <td class="promo-reward-nc">
                                    ${promo.amount_nc > 0 ? NexusGame.formatNumber(promo.amount_nc) + ' ⚡' : '-'}
                                </td>
                                <td class="promo-reward-nd">
                                    ${promo.amount_nd > 0 ? promo.amount_nd.toFixed(2) + ' 💎' : '-'}
                                </td>
                                <td class="promo-usage">
                                    <div class="usage-bar">
                                        <div class="usage-fill" style="width: ${(promo.used_count / promo.max_uses) * 100}%"></div>
                                    </div>
                                    <span class="usage-text">${promo.used_count}/${promo.max_uses}</span>
                                </td>
                                <td class="promo-creator">
                                    ${promo.created_by === 'system' ? 'Система' : promo.created_by}
                                </td>
                                <td class="promo-created">
                                    ${new Date(promo.created_at).toLocaleDateString()}
                                </td>
                                <td class="promo-actions">
                                    <button class="btn-action" onclick="Admin.copyPromocode('${promo.code}')" title="Копировать">
                                        <i class="fas fa-copy"></i>
                                    </button>
                                    <button class="btn-action" onclick="Admin.deletePromocode('${promo.code}')" title="Удалить">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    },

    // Создать промокод (модальное окно)
    createPromocodeModal() {
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.style.cssText = `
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
        
        modal.innerHTML = `
            <div class="create-promo-content" style="
                background: #1a1a2e;
                padding: 30px;
                border-radius: 20px;
                max-width: 400px;
                width: 90%;
            ">
                <h3 style="margin-bottom: 20px;">
                    <i class="fas fa-gift"></i> Создать промокод
                </h3>
                
                <div class="promo-form">
                    <div class="form-group" style="margin-bottom: 15px;">
                        <label style="display: block; margin-bottom: 5px; color: #b0b0d0;">
                            Код промокода:
                        </label>
                        <input type="text" id="promo-code" 
                               style="width: 100%; padding: 10px; border-radius: 10px; border: 1px solid #6c5ce7; background: #0f0f23; color: white;"
                               placeholder="Например: WELCOME100" value="PROMO${Date.now().toString().slice(-6)}">
                    </div>
                    
                    <div class="form-group" style="margin-bottom: 15px;">
                        <label style="display: block; margin-bottom: 5px; color: #b0b0d0;">
                            Награда NC:
                        </label>
                        <input type="number" id="promo-amount-nc" 
                               style="width: 100%; padding: 10px; border-radius: 10px; border: 1px solid #fdcb6e; background: #0f0f23; color: white;"
                               placeholder="Сумма NC" value="1000">
                    </div>
                    
                    <div class="form-group" style="margin-bottom: 15px;">
                        <label style="display: block; margin-bottom: 5px; color: #b0b0d0;">
                            Награда ND:
                        </label>
                        <input type="number" id="promo-amount-nd" 
                               style="width: 100%; padding: 10px; border-radius: 10px; border: 1px solid #00b894; background: #0f0f23; color: white;"
                               placeholder="Сумма ND" value="0">
                    </div>
                    
                    <div class="form-group" style="margin-bottom: 15px;">
                        <label style="display: block; margin-bottom: 5px; color: #b0b0d0;">
                            Макс. использований:
                        </label>
                        <input type="number" id="promo-max-uses" 
                               style="width: 100%; padding: 10px; border-radius: 10px; border: 1px solid #fd79a8; background: #0f0f23; color: white;"
                               placeholder="Количество использований" value="100">
                    </div>
                    
                    <div class="form-group" style="margin-bottom: 20px;">
                        <label style="display: block; margin-bottom: 5px; color: #b0b0d0;">
                            Срок действия (опционально):
                        </label>
                        <input type="datetime-local" id="promo-expires" 
                               style="width: 100%; padding: 10px; border-radius: 10px; border: 1px solid #a29bfe; background: #0f0f23; color: white;">
                    </div>
                </div>
                
                <div class="modal-actions" style="display: flex; gap: 10px;">
                    <button onclick="Admin.createPromocode()" style="
                        flex: 1;
                        background: #00b894;
                        color: white;
                        border: none;
                        padding: 12px;
                        border-radius: 10px;
                        cursor: pointer;
                        font-weight: bold;
                    ">
                        СОЗДАТЬ
                    </button>
                    <button onclick="this.closest('.modal').remove()" style="
                        background: #6c757d;
                        color: white;
                        border: none;
                        padding: 12px;
                        border-radius: 10px;
                        cursor: pointer;
                    ">
                        ОТМЕНА
                    </button>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // Закрытие по клику на фон
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    },

    // Создать промокод
    async createPromocode() {
        const code = document.getElementById('promo-code').value.trim().toUpperCase();
        const amountNC = parseFloat(document.getElementById('promo-amount-nc').value) || 0;
        const amountND = parseFloat(document.getElementById('promo-amount-nd').value) || 0;
        const maxUses = parseInt(document.getElementById('promo-max-uses').value) || 100;
        const expiresAt = document.getElementById('promo-expires').value || null;
        
        if (!code) {
            NexusGame.showNotification('Введите код промокода', 'error');
            return;
        }
        
        if (amountNC === 0 && amountND === 0) {
            NexusGame.showNotification('Введите сумму награды', 'error');
            return;
        }
        
        try {
            const response = await fetch(NexusGame.config.API_URL + '/api/admin/promocode/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    admin_id: NexusGame.state.user.id,
                    code: code,
                    amount_nc: amountNC,
                    amount_nd: amountND,
                    max_uses: maxUses,
                    expires_at: expiresAt
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                NexusGame.showNotification(`Промокод ${code} создан`, 'success');
                
                // Закрываем модальное окно
                document.querySelector('.modal')?.remove();
                
                // Обновляем список промокодов
                await this.loadPromocodes();
            } else {
                NexusGame.showNotification(data.error || 'Ошибка', 'error');
            }
        } catch (error) {
            console.error('Ошибка создания промокода:', error);
            NexusGame.showNotification('Ошибка соединения', 'error');
        }
    },

    // Копировать промокод
    copyPromocode(code) {
        navigator.clipboard.writeText(code).then(() => {
            NexusGame.showNotification(`Промокод ${code} скопирован`, 'success');
        });
    },

    // Удалить промокод
    async deletePromocode(code) {
        if (!confirm(`Удалить промокод ${code}?`)) {
            return;
        }
        
        try {
            const response = await fetch(NexusGame.config.API_URL + '/api/admin/promocode/delete', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    admin_id: NexusGame.state.user.id,
                    code: code
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                NexusGame.showNotification(`Промокод ${code} удалён`, 'success');
                
                // Обновляем список промокодов
                await this.loadPromocodes();
            }
        } catch (error) {
            console.error('Ошибка удаления промокода:', error);
            NexusGame.showNotification('Ошибка соединения', 'error');
        }
    },

    // Загрузка логов
    async loadLogs() {
        if (!NexusGame.state.user) return;
        
        try {
            const response = await fetch(NexusGame.config.API_URL + '/api/admin/logs', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    admin_id: NexusGame.state.user.id,
                    limit: 50
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.logs = data.logs || [];
                this.displayLogs();
            }
        } catch (error) {
            console.error('Ошибка загрузки логов:', error);
        }
    },

    // Отображение логов
    displayLogs() {
        const container = document.getElementById('admin-moderation');
        if (!container) return;
        
        container.innerHTML = `
            <div class="logs-header">
                <h4>Логи администратора (${this.logs.length})</h4>
                <div class="logs-filter">
                    <select id="logs-filter">
                        <option value="all">Все действия</option>
                        <option value="ban">Баны</option>
                        <option value="mute">Муты</option>
                        <option value="balance">Изменение баланса</option>
                        <option value="promocode">Промокоды</option>
                    </select>
                    <button onclick="Admin.filterLogs()">
                        <i class="fas fa-filter"></i>
                    </button>
                </div>
            </div>
            
            <div class="logs-table-container">
                <table class="logs-table">
                    <thead>
                        <tr>
                            <th>Время</th>
                            <th>Администратор</th>
                            <th>Действие</th>
                            <th>Детали</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${this.logs.map(log => `
                            <tr class="log-${log.action}">
                                <td class="log-time">
                                    ${new Date(log.created_at).toLocaleString()}
                                </td>
                                <td class="log-admin">
                                    ${log.admin_name || log.admin_id}
                                </td>
                                <td class="log-action">
                                    <span class="action-badge ${log.action}">
                                        ${this.getActionName(log.action)}
                                    </span>
                                </td>
                                <td class="log-details">
                                    ${JSON.stringify(log.details || {})}
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    },

    // Фильтрация логов
    filterLogs() {
        const filter = document.getElementById('logs-filter').value;
        
        const filteredLogs = filter === 'all' 
            ? this.logs 
            : this.logs.filter(log => log.action.includes(filter));
        
        const tbody = document.querySelector('.logs-table tbody');
        if (tbody) {
            tbody.innerHTML = filteredLogs.map(log => `
                <tr class="log-${log.action}">
                    <td class="log-time">
                        ${new Date(log.created_at).toLocaleString()}
                    </td>
                    <td class="log-admin">
                        ${log.admin_name || log.admin_id}
                    </td>
                    <td class="log-action">
                        <span class="action-badge ${log.action}">
                            ${this.getActionName(log.action)}
                        </span>
                    </td>
                    <td class="log-details">
                        ${JSON.stringify(log.details || {})}
                    </td>
                </tr>
            `).join('');
        }
    },

    // Получить название действия
    getActionName(action) {
        const names = {
            'add_balance': 'Добавление баланса',
            'create_promocode': 'Создание промокода',
            'ban_user': 'Бан пользователя',
            'unban_user': 'Разбан пользователя',
            'mute_user': 'Мут пользователя',
            'unmute_user': 'Размут пользователя',
            'make_admin': 'Назначение администратора',
            'remove_admin': 'Снятие администратора'
        };
        return names[action] || action;
    },

    // Инициализация обработчиков событий
    initEventListeners() {
        // Обработчики для вкладок админ панели
        document.querySelectorAll('.admin-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                const tabName = e.currentTarget.dataset.tab;
                this.showAdminTab(tabName);
            });
        });
    },

    // Показать вкладку админ панели
    showAdminTab(tabName) {
        // Скрываем все вкладки
        document.querySelectorAll('.admin-panel').forEach(panel => {
            panel.classList.remove('active');
        });
        
        // Убираем активный класс у всех кнопок
        document.querySelectorAll('.admin-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        
        // Показываем выбранную вкладку
        const panel = document.getElementById(`admin-${tabName}`);
        const tabButton = document.querySelector(`.admin-tab[data-tab="${tabName}"]`);
        
        if (panel) panel.classList.add('active');
        if (tabButton) tabButton.classList.add('active');
        
        // Загружаем данные если нужно
        switch (tabName) {
            case 'users':
                this.displayUsers();
                break;
            case 'promocodes':
                this.displayPromocodes();
                break;
            case 'moderation':
                this.displayLogs();
                break;
        }
    },

    // Экспорт статистики
    exportStats() {
        if (!this.stats) return;
        
        const data = {
            timestamp: new Date().toISOString(),
            stats: this.stats,
            users_count: this.users.length,
            promocodes_count: this.promocodes.length
        };
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `nexusgame-stats-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        NexusGame.showNotification('Статистика экспортирована', 'success');
    },

    // Остальные функции админки (заглушки)
    async muteUser(userId) {
        NexusGame.showNotification('Функция в разработке', 'info');
    },

    async unmuteUser(userId) {
        NexusGame.showNotification('Функция в разработке', 'info');
    },

    async makeAdmin(userId) {
        NexusGame.showNotification('Функция в разработке', 'info');
    },

    async removeAdmin(userId) {
        NexusGame.showNotification('Функция в разработке', 'info');
    },

    async resetUserPassword(userId) {
        NexusGame.showNotification('Функция в разработке', 'info');
    },

    async deleteUser(userId) {
        NexusGame.showNotification('Функция в разработке', 'info');
    },

    viewUserProfile(userId) {
        NexusGame.showNotification('Функция в разработке', 'info');
    }
};

// Инициализация при загрузке
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        Admin.init();
    });
} else {
    Admin.init();
}

// Глобальные функции
window.loadAdminStats = () => Admin.loadStats();
window.showAdminTab = (tabName) => Admin.showAdminTab(tabName);
