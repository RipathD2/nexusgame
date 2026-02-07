// ==================== NEXUS GAME - API ФУНКЦИИ ====================

window.API = {
    baseURL: window.location.origin,

    // Общая функция для API запросов
    async request(endpoint, data = {}, method = 'POST') {
        try {
            const response = await fetch(`${this.baseURL}${endpoint}`, {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                    'X-User-ID': NexusGame?.state?.user?.id || ''
                },
                body: method !== 'GET' ? JSON.stringify(data) : undefined
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || 'API request failed');
            }

            return result;
        } catch (error) {
            console.error(`API Error (${endpoint}):`, error);
            throw error;
        }
    },

    // ==================== ПОЛЬЗОВАТЕЛИ ====================
    async getUserData(telegramId, username, firstName) {
        return this.request('/api/user/data', {
            telegram_id: telegramId,
            username: username,
            first_name: firstName
        });
    },

    async updateUserProfile(userId, updates) {
        return this.request('/api/user/update', {
            user_id: userId,
            ...updates
        });
    },

    // ==================== ИГРЫ ====================
    async playSlots(userId, betAmount) {
        return this.request('/api/game/slots', {
            user_id: userId,
            bet_amount: betAmount
        });
    },

    async playDice(userId, betAmount, prediction) {
        return this.request('/api/game/dice', {
            user_id: userId,
            bet_amount: betAmount,
            prediction: prediction
        });
    },

    async playCrash(userId, betAmount, action, multiplier = null) {
        return this.request('/api/game/crash', {
            user_id: userId,
            bet_amount: betAmount,
            action: action,
            multiplier: multiplier
        });
    },

    async getGameHistory(userId, limit = 20) {
        return this.request('/api/user/games', {
            user_id: userId,
            limit: limit
        });
    },

    // ==================== МАГАЗИН ====================
    async getShopItems() {
        return this.request('/api/shop/items', {}, 'GET');
    },

    async purchaseItem(userId, itemId) {
        return this.request('/api/shop/purchase', {
            user_id: userId,
            item_id: itemId
        });
    },

    async getUserInventory(userId) {
        return this.request('/api/user/inventory', {
            user_id: userId
        });
    },

    async equipItem(userId, itemId, itemType) {
        return this.request('/api/profile/equip', {
            user_id: userId,
            item_id: itemId,
            item_type: itemType
        });
    },

    async unequipItem(userId, itemType) {
        return this.request('/api/profile/unequip', {
            user_id: userId,
            item_type: itemType
        });
    },

    // ==================== ВАЛЮТА ====================
    async exchangeCurrency(userId, amountNC) {
        return this.request('/api/exchange/nc-to-nd', {
            user_id: userId,
            amount_nc: amountNC
        });
    },

    async activatePromocode(userId, code) {
        return this.request('/api/promocode/activate', {
            user_id: userId,
            code: code
        });
    },

    // ==================== СОЦИАЛЬНОЕ ====================
    async getFriends(userId) {
        return this.request('/api/friends/list', {
            user_id: userId
        });
    },

    async getFriendRequests(userId) {
        return this.request('/api/friends/requests', {
            user_id: userId
        });
    },

    async sendFriendRequest(userId, friendId, message = '') {
        return this.request('/api/friends/request', {
            user_id: userId,
            friend_id: friendId,
            message: message
        });
    },

    async acceptFriendRequest(userId, friendId) {
        return this.request('/api/friends/accept', {
            user_id: userId,
            friend_id: friendId
        });
    },

    async declineFriendRequest(userId, friendId) {
        return this.request('/api/friends/decline', {
            user_id: userId,
            friend_id: friendId
        });
    },

    async searchFriends(userId, query) {
        return this.request('/api/friends/search', {
            user_id: userId,
            query: query
        });
    },

    async getRecommendedFriends(userId) {
        return this.request('/api/friends/recommended', {
            user_id: userId
        });
    },

    // ==================== ЧАТ ====================
    async getChatHistory(limit = 50) {
        return this.request('/api/chat/history', { limit: limit });
    },

    // ==================== АДМИН ====================
    async getAdminStats(adminId) {
        return this.request('/api/admin/stats', {
            admin_id: adminId
        });
    },

    async getAdminUsers(adminId) {
        return this.request('/api/admin/users', {
            admin_id: adminId
        });
    },

    async getAdminPromocodes(adminId) {
        return this.request('/api/admin/promocodes', {
            admin_id: adminId
        });
    },

    async getAdminLogs(adminId, limit = 50) {
        return this.request('/api/admin/logs', {
            admin_id: adminId,
            limit: limit
        });
    },

    async addUserBalance(adminId, userId, amountNC, amountND, reason = '') {
        return this.request('/api/admin/balance/add', {
            admin_id: adminId,
            user_id: userId,
            amount_nc: amountNC,
            amount_nd: amountND,
            reason: reason
        });
    },

    async createPromocode(adminId, code, amountNC, amountND, maxUses, expiresAt = null) {
        return this.request('/api/admin/promocode/create', {
            admin_id: adminId,
            code: code,
            amount_nc: amountNC,
            amount_nd: amountND,
            max_uses: maxUses,
            expires_at: expiresAt
        });
    },

    async deletePromocode(adminId, code) {
        return this.request('/api/admin/promocode/delete', {
            admin_id: adminId,
            code: code
        });
    },

    async banUser(adminId, userId, reason = '') {
        return this.request('/api/admin/ban', {
            admin_id: adminId,
            user_id: userId,
            reason: reason
        });
    },

    async unbanUser(adminId, userId) {
        return this.request('/api/admin/unban', {
            admin_id: adminId,
            user_id: userId
        });
    },

    // ==================== СИСТЕМА ====================
    async getSystemStats() {
        return this.request('/health', {}, 'GET');
    },

    async getLeaderboard(limit = 100) {
        return this.request('/api/leaderboard', { limit: limit }, 'GET');
    },

    async getAchievements() {
        return this.request('/api/achievements', {}, 'GET');
    },

    // ==================== УТИЛИТЫ ====================
    async uploadImage(file) {
        const formData = new FormData();
        formData.append('image', file);

        const response = await fetch(`${this.baseURL}/api/upload/image`, {
            method: 'POST',
            body: formData
        });

        return response.json();
    },

    async getServerTime() {
        const response = await fetch(`${this.baseURL}/health`, { method: 'GET' });
        const data = await response.json();
        return new Date(data.timestamp);
    }
};

// Создаем глобальный объект для обратной совместимости
window.NexusAPI = API;
