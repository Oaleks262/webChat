# WebRTC Відео-чат з Мультимовністю

Повнофункціональний відеочат на базі WebRTC з підтримкою української та російської мов.

## Особливості

- ✅ **WebRTC** - Peer-to-peer відео та аудіо зв'язок
- ✅ **Socket.IO** - Надійний сигналінг між користувачами
- ✅ **Мультимовність** - Українська та російська мови з перемиканням на льоту
- ✅ **Спільний доступ до екрана** - Можливість показати свій екран
- ✅ **Чат** - Текстові повідомлення під час виклику
- ✅ **Адаптивний дизайн** - Працює на всіх пристроях
- ✅ **Готовий до продакшену** - Конфігурація для PM2 та Nginx

## Вимоги

- Node.js >= 14.x
- npm або yarn
- VPS сервер (для деплою)
- Домен з SSL сертифікатом (для продакшену)

## Швидкий старт (локально)

### 1. Встановлення залежностей

```bash
npm install
```

### 2. Запуск в режимі розробки

```bash
npm run dev
```

Додаток буде доступний за адресою: `http://localhost:1245`

### 3. Запуск в продакшені

```bash
npm start
```

## Деплой на VPS сервер

### Крок 1: Підготовка сервера

```bash
# Оновити систему (Ubuntu/Debian)
sudo apt update && sudo apt upgrade -y

# Встановити Node.js 18.x
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Встановити PM2 глобально
sudo npm install -g pm2

# Встановити Nginx
sudo apt install -y nginx

# Встановити Certbot для SSL
sudo apt install -y certbot python3-certbot-nginx
```

### Крок 2: Завантажити код на сервер

```bash
# Створити директорію для проекту
sudo mkdir -p /var/www/videochat
sudo chown -R $USER:$USER /var/www/videochat

# Клонувати проект або завантажити файли
cd /var/www/videochat

# Встановити залежності
npm install --production
```

### Крок 3: Налаштувати змінні оточення

```bash
# Створити .env файл
cp .env.example .env

# Редагувати .env
nano .env
```

Вміст `.env`:
```env
PORT=1245
HOST=0.0.0.0
NODE_ENV=production
DOMAIN=your-domain.com
```

### Крок 4: Налаштувати PM2

```bash
# Створити директорію для логів
mkdir -p logs

# Запустити додаток через PM2
pm2 start ecosystem.config.js --env production

# Налаштувати автозапуск PM2
pm2 startup
pm2 save

# Перевірити статус
pm2 status
pm2 logs videochat
```

### Крок 5: Налаштувати Nginx

```bash
# Копіювати конфігурацію Nginx
sudo cp nginx.conf.example /etc/nginx/sites-available/videochat

# Відредагувати конфігурацію (замінити your-domain.com на ваш домен)
sudo nano /etc/nginx/sites-available/videochat

# Створити символічне посилання
sudo ln -s /etc/nginx/sites-available/videochat /etc/nginx/sites-enabled/

# Видалити дефолтну конфігурацію (опціонально)
sudo rm /etc/nginx/sites-enabled/default

# Перевірити конфігурацію
sudo nginx -t

# Перезапустити Nginx
sudo systemctl restart nginx
```

### Крок 6: Отримати SSL сертифікат

```bash
# Отримати сертифікат Let's Encrypt
sudo certbot --nginx -d your-domain.com -d www.your-domain.com

# Certbot автоматично налаштує SSL в Nginx
# Сертифікат автоматично оновлюватиметься

# Перевірити автооновлення
sudo certbot renew --dry-run
```

### Крок 7: Налаштувати фаєрвол

```bash
# Дозволити необхідні порти
sudo ufw allow 22/tcp   # SSH
sudo ufw allow 80/tcp   # HTTP
sudo ufw allow 443/tcp  # HTTPS
sudo ufw allow 1245/tcp # Додаток (опціонально, якщо хочете прямий доступ)

# Увімкнути фаєрвол
sudo ufw enable

# Перевірити статус
sudo ufw status
```

## Управління PM2

```bash
# Запустити додаток
pm2 start ecosystem.config.js --env production

# Зупинити додаток
pm2 stop videochat

# Перезапустити додаток
pm2 restart videochat

# Перезапустити з нуля (видалити з пам'яті та запустити знову)
pm2 reload videochat

# Переглянути логи
pm2 logs videochat

# Переглянути логи в реальному часі
pm2 logs videochat --lines 100

# Очистити логи
pm2 flush

# Моніторинг
pm2 monit

# Видалити з PM2
pm2 delete videochat
```

## Структура проекту

```
webchat/
├── public/
│   ├── index.html      # Головна HTML сторінка
│   ├── style.css       # Стилі
│   └── script.js       # Клієнтська логіка (WebRTC, переклади)
├── logs/               # Логи PM2
├── server.js           # Express + Socket.IO сервер
├── package.json        # Залежності
├── ecosystem.config.js # Конфігурація PM2
├── nginx.conf.example  # Приклад конфігурації Nginx
├── .env.example        # Приклад змінних оточення
└── README.md          # Документація
```

## Мультимовність

### Як це працює

1. **Переклади зберігаються в `public/script.js`** у об'єкті `translations`
2. **Мова зберігається в localStorage** для збереження вибору користувача
3. **Перемикання мови** - кнопка з прапором у header (🇺🇦/🇷🇺)
4. **Всі тексти перекладаються** через атрибути `data-i18n` та `data-i18n-placeholder`

### Додавання нових перекладів

1. Відкрити `public/script.js`
2. Знайти об'єкт `translations`
3. Додати новий ключ з перекладами для обох мов:

```javascript
const translations = {
  uk: {
    newKey: "Новий текст українською"
  },
  ru: {
    newKey: "Новый текст на русском"
  }
};
```

4. Використати в HTML:
```html
<button data-i18n="newKey">Новий текст українською</button>
```

## Тестування

### Локальне тестування

1. Відкрити `http://localhost:1245` у двох різних вікнах браузера
2. Згенерувати ID кімнати в першому вікні
3. Скопіювати ID та приєднатися з другого вікна
4. Дозволити доступ до камери/мікрофона в обох вікнах

### Тестування на VPS

1. Відкрити `https://your-domain.com`
2. Виконати ті ж кроки, що й для локального тестування
3. Можна тестувати з різних пристроїв/мереж

## Усунення несправностей

### Проблема: Не підключається до сервера

**Рішення:**
```bash
# Перевірити чи запущений сервер
pm2 status

# Перевірити логи
pm2 logs videochat

# Перевірити чи слухає порт
sudo netstat -tlnp | grep 1245

# Перезапустити
pm2 restart videochat
```

### Проблема: Не працює відео/аудіо

**Рішення:**
- Переконайтеся, що використовується HTTPS (WebRTC вимагає безпечне з'єднання)
- Перевірте дозволи браузера на доступ до камери/мікрофона
- Перевірте консоль браузера на наявність помилок

### Проблема: Socket.IO не підключається через Nginx

**Рішення:**
```bash
# Перевірити конфігурацію Nginx
sudo nginx -t

# Переконайтеся, що є секція для /socket.io/
# Перезапустити Nginx
sudo systemctl restart nginx
```

### Проблема: SSL сертифікат не працює

**Рішення:**
```bash
# Перевірити статус сертифіката
sudo certbot certificates

# Оновити сертифікат вручну
sudo certbot renew

# Перезапустити Nginx
sudo systemctl restart nginx
```

## Продуктивність та масштабування

### Рекомендації для продакшену

1. **Використовуйте TURN сервер** для користувачів за NAT/фаєрволом
2. **Налаштуйте CDN** для статичних файлів
3. **Використовуйте Redis** для масштабування Socket.IO
4. **Налаштуйте моніторинг** (PM2 Plus, Prometheus)
5. **Налаштуйте бекапи** та логування

### Додавання TURN сервера

Відредагуйте `iceServers` в `public/script.js`:

```javascript
this.iceServers = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    {
      urls: 'turn:your-turn-server.com:3478',
      username: 'username',
      credential: 'password'
    }
  ]
};
```

## Безпека

### Рекомендації

1. ✅ Завжди використовуйте HTTPS
2. ✅ Налаштуйте фаєрвол (ufw/iptables)
3. ✅ Регулярно оновлюйте залежності (`npm audit`)
4. ✅ Використовуйте змінні оточення для секретів
5. ✅ Обмежте кількість з'єднань на IP (rate limiting)
6. ✅ Налаштуйте Content Security Policy
7. ✅ Відключіть непотрібні функції Nginx

## Ліцензія

MIT

## Підтримка

Якщо виникли питання або проблеми, створіть issue або звертайтеся до документації WebRTC та Socket.IO.

---

**Версія:** 1.0.0
**Порт:** 1245
**Мови:** Українська 🇺🇦 | Російська 🇷🇺
