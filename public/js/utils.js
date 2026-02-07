// ==================== NEXUS GAME - УТИЛИТЫ ====================

window.Utils = {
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

    // Форматирование времени
    formatTimeAgo(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diff = now - date;
        
        const seconds = Math.floor(diff / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);
        
        if (days > 0) return `${days} дн назад`;
        if (hours > 0) return `${hours} ч назад`;
        if (minutes > 0) return `${minutes} мин назад`;
        return 'только что';
    },

    // Генерация случайного цвета
    getRandomColor() {
        const colors = [
            '#6c5ce7', '#00b894', '#fd79a8', '#fdcb6e',
            '#0984e3', '#a29bfe', '#00cec9', '#e17055'
        ];
        return colors[Math.floor(Math.random() * colors.length)];
    },

    // Проверка мобильного устройства
    isMobile() {
        return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    },

    // Проверка темной темы
    isDarkMode() {
        return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    },

    // Сохранение в localStorage
    saveToStorage(key, value) {
        try {
            localStorage.setItem(`nexus_${key}`, JSON.stringify(value));
            return true;
        } catch (error) {
            console.error('Ошибка сохранения в localStorage:', error);
            return false;
        }
    },

    // Загрузка из localStorage
    loadFromStorage(key, defaultValue = null) {
        try {
            const item = localStorage.getItem(`nexus_${key}`);
            return item ? JSON.parse(item) : defaultValue;
        } catch (error) {
            console.error('Ошибка загрузки из localStorage:', error);
            return defaultValue;
        }
    },

    // Удаление из localStorage
    removeFromStorage(key) {
        localStorage.removeItem(`nexus_${key}`);
    },

    // Копирование текста в буфер обмена
    copyToClipboard(text) {
        return new Promise((resolve, reject) => {
            if (navigator.clipboard) {
                navigator.clipboard.writeText(text)
                    .then(() => resolve(true))
                    .catch(() => {
                        // Fallback для старых браузеров
                        this.copyToClipboardFallback(text) ? resolve(true) : reject(false);
                    });
            } else {
                this.copyToClipboardFallback(text) ? resolve(true) : reject(false);
            }
        });
    },

    // Fallback для копирования
    copyToClipboardFallback(text) {
        try {
            const textArea = document.createElement('textarea');
            textArea.value = text;
            textArea.style.position = 'fixed';
            textArea.style.left = '-999999px';
            textArea.style.top = '-999999px';
            document.body.appendChild(textArea);
            textArea.focus();
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            return true;
        } catch (error) {
            console.error('Ошибка копирования:', error);
            return false;
        }
    },

    // Валидация email
    validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    },

    // Валидация пароля
    validatePassword(password) {
        return password.length >= 6;
    },

    // Генерация случайного ID
    generateId(length = 8) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let result = '';
        for (let i = 0; i < length; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    },

    // Форматирование даты
    formatDate(date, format = 'dd.mm.yyyy') {
        const d = new Date(date);
        const day = d.getDate().toString().padStart(2, '0');
        const month = (d.getMonth() + 1).toString().padStart(2, '0');
        const year = d.getFullYear();
        const hours = d.getHours().toString().padStart(2, '0');
        const minutes = d.getMinutes().toString().padStart(2, '0');
        
        switch (format) {
            case 'dd.mm.yyyy':
                return `${day}.${month}.${year}`;
            case 'yyyy-mm-dd':
                return `${year}-${month}-${day}`;
            case 'dd.mm.yyyy HH:MM':
                return `${day}.${month}.${year} ${hours}:${minutes}`;
            default:
                return d.toLocaleDateString();
        }
    },

    // Дебаунс функция
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    // Троттлинг функция
    throttle(func, limit) {
        let inThrottle;
        return function() {
            const args = arguments;
            const context = this;
            if (!inThrottle) {
                func.apply(context, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    },

    // Анимация плавного скролла
    smoothScrollTo(element, duration = 300) {
        const target = typeof element === 'string' ? document.querySelector(element) : element;
        if (!target) return;
        
        const targetPosition = target.getBoundingClientRect().top + window.pageYOffset;
        const startPosition = window.pageYOffset;
        const distance = targetPosition - startPosition;
        let startTime = null;
        
        function animation(currentTime) {
            if (startTime === null) startTime = currentTime;
            const timeElapsed = currentTime - startTime;
            const run = easeInOutQuad(timeElapsed, startPosition, distance, duration);
            window.scrollTo(0, run);
            if (timeElapsed < duration) requestAnimationFrame(animation);
        }
        
        function easeInOutQuad(t, b, c, d) {
            t /= d / 2;
            if (t < 1) return c / 2 * t * t + b;
            t--;
            return -c / 2 * (t * (t - 2) - 1) + b;
        }
        
        requestAnimationFrame(animation);
    },

    // Проверка онлайн статуса
    checkOnlineStatus() {
        return navigator.onLine;
    },

    // Отслеживание изменения онлайн статуса
    onOnlineStatusChange(callback) {
        window.addEventListener('online', () => callback(true));
        window.addEventListener('offline', () => callback(false));
    }
};

// Экспорт глобальных функций
window.formatNumber = Utils.formatNumber;
window.formatTimeAgo = Utils.formatTimeAgo;
window.copyToClipboard = Utils.copyToClipboard;
