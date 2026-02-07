// ==================== NEXUS GAME - СОЦИАЛЬНЫЕ ФУНКЦИИ ====================

window.Social = {
    // Состояние
    friends: [],
    friendRequests: [],
    onlineUsers: 0,
    chatMessages: [],
    isTyping: false,
    typingTimeout: null,

    // Инициализация
    async init() {
        console.log('👥 Инициализация социальных функций...');
        
        await this.loadFriends();
        await this.loadFriendRequests();
        this.initChat();
        this.initWebSocket();
    },

    // Загрузка друзей
    async loadFriends() {
        if (!NexusGame.state.user) return;
        
        try {
            const response = await fetch(NexusGame.config.API_URL + '/api/friends/list', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: NexusGame.state.user.id
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.friends = data.friends || [];
                this.updateFriendsDisplay();
            }
        } catch (error) {
            console.error('Ошибка загрузки друзей:', error);
            this.loadDemoFriends();
        }
    },

    // Демо друзья
    loadDemoFriends() {
        this.friends = [
            {
                id: '100000001',
                username: 'pro_player',
                first_name: 'Алексей',
                level: 25,
                is_online: true,
                last_login: new Date().toISOString()
            },
            {
                id: '100000002',
                username: 'rich_guy',
                first_name: 'Мария',
                level: 42,
                is_online: true,
                last_login: new Date().toISOString()
            },
            {
                id: '100000003',
                username: 'lucky_one',
                first_name: 'Иван',
                level: 8,
                is_online: false,
                last_login: new Date(Date.now() - 3600000).toISOString()
            }
        ];
        
        this.updateFriendsDisplay();
    },

    // Обновление отображения друзей
    updateFriendsDisplay() {
        const container = document.getElementById('friends-list');
        if (!container) return;
        
        const onlineFriends = this.friends.filter(f => f.is_online).length;
        const totalFriends = this.friends.length;
        
        // Обновляем счетчики
        const friendsCount = document.getElementById('friends-count');
        const onlineFriendsCount = document.getElementById('online-friends');
        
        if (friendsCount) friendsCount.textContent = totalFriends;
        if (onlineFriendsCount) onlineFriendsCount.textContent = onlineFriends;
        
        // Обновляем список друзей
        container.innerHTML = `
            <div class="friends-stats">
                <div class="stat">
                    <i class="fas fa-user-friends"></i>
                    <span>Всего друзей: ${totalFriends}</span>
                </div>
                <div class="stat">
                    <i class="fas fa-user-check"></i>
                    <span>Онлайн: ${onlineFriends}</span>
                </div>
            </div>
            
            <div class="friends-grid">
                ${this.friends.map(friend => `
                    <div class="friend-card ${friend.is_online ? 'online' : 'offline'}">
                        <div class="friend-avatar">
                            <div class="avatar-circle">
                                ${friend.first_name.charAt(0)}
                            </div>
                            <div class="online-status ${friend.is_online ? 'online' : 'offline'}"></div>
                        </div>
                        
                        <div class="friend-info">
                            <h4 class="friend-name">${friend.first_name}</h4>
                            <div class="friend-details">
                                <span class="friend-level">Уровень ${friend.level}</span>
                                <span class="friend-status">
                                    ${friend.is_online ? '🟢 Онлайн' : '⚫ Был(а) ' + this.formatTimeAgo(friend.last_login)}
                                </span>
                            </div>
                        </div>
                        
                        <div class="friend-actions">
                            <button class="btn-action" onclick="Social.sendMessage('${friend.id}')" 
                                    ${!friend.is_online ? 'disabled' : ''}>
                                <i class="fas fa-comment"></i>
                            </button>
                            <button class="btn-action" onclick="Social.inviteToGame('${friend.id}')"
                                    ${!friend.is_online ? 'disabled' : ''}>
                                <i class="fas fa-gamepad"></i>
                            </button>
                            <button class="btn-action" onclick="Social.removeFriend('${friend.id}')">
                                <i class="fas fa-user-times"></i>
                            </button>
                        </div>
                    </div>
                `).join('')}
                
                ${this.friends.length === 0 ? `
                    <div class="no-friends">
                        <i class="fas fa-user-friends" style="font-size: 40px; color: #6c757d;"></i>
                        <p>У вас пока нет друзей</p>
                        <button class="btn-find-friends" onclick="Social.showFindFriends()">
                            Найти друзей
                        </button>
                    </div>
                ` : ''}
            </div>
        `;
    },

    // Загрузка запросов в друзья
    async loadFriendRequests() {
        if (!NexusGame.state.user) return;
        
        try {
            const response = await fetch(NexusGame.config.API_URL + '/api/friends/requests', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: NexusGame.state.user.id
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.friendRequests = data.requests || [];
                this.updateFriendRequestsDisplay();
            }
        } catch (error) {
            console.error('Ошибка загрузки запросов:', error);
        }
    },

    // Обновление отображения запросов
    updateFriendRequestsDisplay() {
        const container = document.getElementById('friend-requests');
        if (container) {
            container.textContent = this.friendRequests.length;
            
            if (this.friendRequests.length > 0) {
                container.style.display = 'flex';
            } else {
                container.style.display = 'none';
            }
        }
        
        // Если открыта вкладка запросов
        const requestsTab = document.getElementById('friends-requests-tab');
        if (requestsTab && requestsTab.classList.contains('active')) {
            this.showFriendRequests();
        }
    },

    // Показать запросы в друзья
    showFriendRequests() {
        const container = document.getElementById('friends-list');
        if (!container) return;
        
        container.innerHTML = `
            <div class="requests-header">
                <h4>Запросы в друзья (${this.friendRequests.length})</h4>
                <button class="btn-clear" onclick="Social.clearAllRequests()">
                    Очистить все
                </button>
            </div>
            
            <div class="requests-list">
                ${this.friendRequests.length === 0 ? `
                    <div class="no-requests">
                        <i class="fas fa-envelope-open" style="font-size: 40px; color: #6c757d;"></i>
                        <p>Нет новых запросов в друзья</p>
                    </div>
                ` : this.friendRequests.map(request => `
                    <div class="request-card">
                        <div class="request-user">
                            <div class="user-avatar">
                                ${request.from_name ? request.from_name.charAt(0) : '?'}
                            </div>
                            <div class="user-info">
                                <h5>${request.from_name || 'Неизвестный'}</h5>
                                <p>@${request.from_username || 'user'}</p>
                            </div>
                        </div>
                        
                        <div class="request-message">
                            ${request.message || 'Хочет добавить вас в друзья'}
                        </div>
                        
                        <div class="request-actions">
                            <button class="btn-accept" onclick="Social.acceptRequest('${request.from_id}')">
                                <i class="fas fa-check"></i> Принять
                            </button>
                            <button class="btn-decline" onclick="Social.declineRequest('${request.from_id}')">
                                <i class="fas fa-times"></i> Отклонить
                            </button>
                        </div>
                        
                        <div class="request-time">
                            ${this.formatTimeAgo(request.created_at)}
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    },

    // Отправить запрос в друзья
    async sendFriendRequest(userId, message = '') {
        if (!NexusGame.state.user) {
            NexusGame.showNotification('Войдите в систему', 'error');
            return;
        }
        
        try {
            const response = await fetch(NexusGame.config.API_URL + '/api/friends/request', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: NexusGame.state.user.id,
                    friend_id: userId,
                    message: message
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                NexusGame.showNotification('Запрос отправлен', 'success');
            } else {
                NexusGame.showNotification(data.error || 'Ошибка отправки запроса', 'error');
            }
        } catch (error) {
            console.error('Ошибка отправки запроса:', error);
            NexusGame.showNotification('Ошибка соединения', 'error');
        }
    },

    // Принять запрос
    async acceptRequest(fromId) {
        try {
            const response = await fetch(NexusGame.config.API_URL + '/api/friends/accept', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: NexusGame.state.user.id,
                    friend_id: fromId
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                NexusGame.showNotification('Запрос принят', 'success');
                
                // Обновляем списки
                await this.loadFriends();
                await this.loadFriendRequests();
            }
        } catch (error) {
            console.error('Ошибка принятия запроса:', error);
            NexusGame.showNotification('Ошибка соединения', 'error');
        }
    },

    // Отклонить запрос
    async declineRequest(fromId) {
        try {
            const response = await fetch(NexusGame.config.API_URL + '/api/friends/decline', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: NexusGame.state.user.id,
                    friend_id: fromId
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                NexusGame.showNotification('Запрос отклонён', 'info');
                
                // Обновляем список запросов
                await this.loadFriendRequests();
            }
        } catch (error) {
            console.error('Ошибка отклонения запроса:', error);
            NexusGame.showNotification('Ошибка соединения', 'error');
        }
    },

    // Удалить друга
    async removeFriend(friendId) {
        if (!confirm('Вы уверены, что хотите удалить этого друга?')) {
            return;
        }
        
        try {
            const response = await fetch(NexusGame.config.API_URL + '/api/friends/remove', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: NexusGame.state.user.id,
                    friend_id: friendId
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                NexusGame.showNotification('Друг удалён', 'info');
                
                // Обновляем список друзей
                await this.loadFriends();
            }
        } catch (error) {
            console.error('Ошибка удаления друга:', error);
            NexusGame.showNotification('Ошибка соединения', 'error');
        }
    },

    // Очистить все запросы
    async clearAllRequests() {
        if (this.friendRequests.length === 0) return;
        
        if (!confirm(`Очистить все ${this.friendRequests.length} запросов?`)) {
            return;
        }
        
        try {
            const response = await fetch(NexusGame.config.API_URL + '/api/friends/clear-requests', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: NexusGame.state.user.id
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                NexusGame.showNotification('Все запросы очищены', 'info');
                
                // Обновляем список запросов
                await this.loadFriendRequests();
            }
        } catch (error) {
            console.error('Ошибка очистки запросов:', error);
            NexusGame.showNotification('Ошибка соединения', 'error');
        }
    },

    // Найти друзей
    showFindFriends() {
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
            <div class="find-friends-content" style="
                background: #1a1a2e;
                padding: 30px;
                border-radius: 20px;
                max-width: 500px;
                width: 90%;
                max-height: 80vh;
                overflow-y: auto;
            ">
                <h3 style="margin-bottom: 20px;">
                    <i class="fas fa-search"></i> Найти друзей
                </h3>
                
                <div class="search-box" style="margin-bottom: 20px;">
                    <input type="text" id="friend-search-input" placeholder="Имя пользователя или ID..." 
                           style="width: 100%; padding: 12px; border-radius: 10px; border: 1px solid #6c5ce7;">
                </div>
                
                <div class="search-results" id="friend-search-results" style="margin-bottom: 20px;">
                    <div class="search-placeholder">
                        <i class="fas fa-users" style="font-size: 40px; color: #6c757d;"></i>
                        <p>Начните поиск, чтобы найти друзей</p>
                    </div>
                </div>
                
                <div class="recommended-friends">
                    <h4 style="margin-bottom: 15px;">Рекомендуемые</h4>
                    <div id="recommended-friends">
                        <!-- Загружаются через API -->
                    </div>
                </div>
                
                <div class="modal-actions" style="margin-top: 20px; text-align: center;">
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
        
        document.body.appendChild(modal);
        
        // Поиск при вводе
        const searchInput = document.getElementById('friend-search-input');
        searchInput.addEventListener('input', (e) => {
            this.searchFriends(e.target.value);
        });
        
        // Загружаем рекомендованных друзей
        this.loadRecommendedFriends();
        
        // Закрытие по клику на фон
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    },

    // Поиск друзей
    async searchFriends(query) {
        if (!query.trim()) {
            const results = document.getElementById('friend-search-results');
            if (results) {
                results.innerHTML = `
                    <div class="search-placeholder">
                        <i class="fas fa-users" style="font-size: 40px; color: #6c757d;"></i>
                        <p>Начните поиск, чтобы найти друзей</p>
                    </div>
                `;
            }
            return;
        }
        
        try {
            const response = await fetch(NexusGame.config.API_URL + '/api/friends/search', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: NexusGame.state.user.id,
                    query: query
                })
            });
            
            const data = await response.json();
            const results = document.getElementById('friend-search-results');
            
            if (!results) return;
            
            if (data.success && data.users.length > 0) {
                results.innerHTML = `
                    <div class="search-header">
                        Найдено: ${data.users.length} пользователей
                    </div>
                    
                    <div class="search-list">
                        ${data.users.map(user => `
                            <div class="search-result">
                                <div class="result-user">
                                    <div class="user-avatar">
                                        ${user.first_name ? user.first_name.charAt(0) : '?'}
                                    </div>
                                    <div class="user-info">
                                        <h5>${user.first_name || 'Неизвестный'}</h5>
                                        <p>@${user.username || 'user'}</p>
                                        <span class="user-level">Уровень ${user.level || 1}</span>
                                    </div>
                                </div>
                                
                                <div class="result-actions">
                                    ${this.isFriend(user.id) ? `
                                        <button class="btn-friend" disabled>
                                            <i class="fas fa-check"></i> Уже друг
                                        </button>
                                    ` : this.hasSentRequest(user.id) ? `
                                        <button class="btn-pending" disabled>
                                            <i class="fas fa-clock"></i> Запрос отправлен
                                        </button>
                                    ` : `
                                        <button class="btn-add" onclick="Social.sendFriendRequest('${user.id}')">
                                            <i class="fas fa-user-plus"></i> Добавить
                                        </button>
                                    `}
                                </div>
                            </div>
                        `).join('')}
                    </div>
                `;
            } else {
                results.innerHTML = `
                    <div class="search-no-results">
                        <i class="fas fa-search" style="font-size: 40px; color: #6c757d;"></i>
                        <p>Пользователи не найдены</p>
                    </div>
                `;
            }
        } catch (error) {
            console.error('Ошибка поиска друзей:', error);
        }
    },

    // Проверить является ли другом
    isFriend(userId) {
        return this.friends.some(friend => friend.id === userId);
    },

    // Проверить отправлен ли запрос
    hasSentRequest(userId) {
        return this.friendRequests.some(request => request.from_id === userId);
    },

    // Загрузить рекомендованных друзей
    async loadRecommendedFriends() {
        const container = document.getElementById('recommended-friends');
        if (!container) return;
        
        try {
            const response = await fetch(NexusGame.config.API_URL + '/api/friends/recommended', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: NexusGame.state.user.id
                })
            });
            
            const data = await response.json();
            
            if (data.success && data.users.length > 0) {
                container.innerHTML = data.users.map(user => `
                    <div class="recommended-user">
                        <div class="user-avatar">
                            ${user.first_name ? user.first_name.charAt(0) : '?'}
                        </div>
                        <div class="user-info">
                            <h5>${user.first_name || 'Неизвестный'}</h5>
                            <p>@${user.username || 'user'}</p>
                        </div>
                        <button class="btn-add-small" onclick="Social.sendFriendRequest('${user.id}')"
                                ${this.isFriend(user.id) || this.hasSentRequest(user.id) ? 'disabled' : ''}>
                            <i class="fas fa-user-plus"></i>
                        </button>
                    </div>
                `).join('');
            } else {
                container.innerHTML = `
                    <div class="no-recommendations">
                        <p>Нет рекомендаций в данный момент</p>
                    </div>
                `;
            }
        } catch (error) {
            console.error('Ошибка загрузки рекомендаций:', error);
        }
    },

    // Инициализация чата
    initChat() {
        const chatInput = document.getElementById('chat-input');
        if (chatInput) {
            chatInput.addEventListener('input', () => {
                this.sendTypingStatus();
            });
        }
        
        this.loadChatHistory();
    },

    // Загрузка истории чата
    async loadChatHistory() {
        try {
            const response = await fetch(NexusGame.config.API_URL + '/api/chat/history');
            const data = await response.json();
            
            if (data.success && data.messages) {
                this.chatMessages = data.messages;
                this.displayChatMessages();
            }
        } catch (error) {
            console.error('Ошибка загрузки истории чата:', error);
        }
    },

    // Отображение сообщений чата
    displayChatMessages() {
        const container = document.getElementById('chat-messages');
        if (!container) return;
        
        container.innerHTML = this.chatMessages.map(msg => `
            <div class="chat-message ${msg.user_id === NexusGame.state.user?.id ? 'own' : 'other'}">
                <div class="message-header">
                    <span class="message-user">${msg.username || 'Аноним'}</span>
                    <span class="message-time">${this.formatTime(msg.timestamp)}</span>
                </div>
                <div class="message-text">${msg.message}</div>
            </div>
        `).join('');
        
        // Прокрутка вниз
        container.scrollTop = container.scrollHeight;
    },

    // Отправить сообщение в чат
    async sendChatMessage() {
        const input = document.getElementById('chat-input');
        const message = input.value.trim();
        
        if (!message || !NexusGame.state.user) return;
        
        // Отправляем через WebSocket
        if (NexusGame.state.ws && NexusGame.state.ws.readyState === WebSocket.OPEN) {
            NexusGame.state.ws.send(JSON.stringify({
                type: 'chat_message',
                user_id: NexusGame.state.user.id,
                message: message
            }));
        }
        
        // Добавляем локально
        this.addChatMessage({
            user_id: NexusGame.state.user.id,
            username: NexusGame.state.user.username,
            message: message,
            timestamp: new Date().toISOString()
        });
        
        input.value = '';
    },

    // Добавить сообщение в чат
    addChatMessage(message) {
        this.chatMessages.push(message);
        
        // Ограничиваем количество сообщений
        if (this.chatMessages.length > 100) {
            this.chatMessages.shift();
        }
        
        this.displayChatMessages();
    },

    // Отправить статус печати
    sendTypingStatus() {
        if (!NexusGame.state.user || !NexusGame.state.ws) return;
        
        if (!this.isTyping) {
            this.isTyping = true;
            
            // Отправляем статус
            NexusGame.state.ws.send(JSON.stringify({
                type: 'typing',
                user_id: NexusGame.state.user.id,
                isTyping: true
            }));
        }
        
        // Сбрасываем таймер
        clearTimeout(this.typingTimeout);
        this.typingTimeout = setTimeout(() => {
            this.isTyping = false;
            
            if (NexusGame.state.ws) {
                NexusGame.state.ws.send(JSON.stringify({
                    type: 'typing',
                    user_id: NexusGame.state.user.id,
                    isTyping: false
                }));
            }
        }, 3000);
    },

    // Инициализация WebSocket для социальных функций
    initWebSocket() {
        // Уже инициализирован в основном приложении
        // Здесь только обработка социальных событий
    },

    // Пригласить друга в игру
    async inviteToGame(friendId) {
        const games = ['slots', 'dice', 'crash', 'blackjack', 'poker'];
        const gameType = games[Math.floor(Math.random() * games.length)];
        
        if (NexusGame.state.ws && NexusGame.state.ws.readyState === WebSocket.OPEN) {
            NexusGame.state.ws.send(JSON.stringify({
                type: 'game_invite',
                from_user_id: NexusGame.state.user.id,
                to_user_id: friendId,
                game_type: gameType
            }));
            
            NexusGame.showNotification('Приглашение отправлено', 'success');
        } else {
            NexusGame.showNotification('Невозможно отправить приглашение', 'error');
        }
    },

    // Отправить личное сообщение
    async sendMessage(friendId) {
        const message = prompt('Введите сообщение:');
        if (!message) return;
        
        if (NexusGame.state.ws && NexusGame.state.ws.readyState === WebSocket.OPEN) {
            NexusGame.state.ws.send(JSON.stringify({
                type: 'private_message',
                from_user_id: NexusGame.state.user.id,
                to_user_id: friendId,
                message: message
            }));
            
            NexusGame.showNotification('Сообщение отправлено', 'success');
        } else {
            NexusGame.showNotification('Невозможно отправить сообщение', 'error');
        }
    },

    // Вспомогательные функции
    formatTimeAgo(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diff = now - date;
        
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);
        
        if (minutes < 1) return 'только что';
        if (minutes < 60) return `${minutes} мин назад`;
        if (hours < 24) return `${hours} ч назад`;
        if (days < 7) return `${days} дн назад`;
        
        return date.toLocaleDateString('ru-RU');
    },

    formatTime(dateString) {
        const date = new Date(dateString);
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
};

// Инициализация при загрузке
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        Social.init();
    });
} else {
    Social.init();
}

// Глобальные функции
window.sendChatMessage = () => Social.sendChatMessage();
window.showFindFriends = () => Social.showFindFriends();
