# Швидкий Деплой - Покрокова Інструкція

## 🚀 За 5 хвилин до запуску

### Крок 1: Підготовка (1 хвилина)

```bash
# На VPS сервері
sudo apt update && sudo apt upgrade -y
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs nginx certbot python3-certbot-nginx
sudo npm install -g pm2
```

### Крок 2: Завантаження коду (1 хвилина)

```bash
# Створити директорію
sudo mkdir -p /var/www/videochat
sudo chown -R $USER:$USER /var/www/videochat
cd /var/www/videochat

# Завантажити всі файли проекту сюди
# Можна використати git clone, scp, rsync тощо

# Встановити залежності
npm install --production
```

### Крок 3: Конфігурація (2 хвилини)

```bash
# 1. Створити .env
cp .env.example .env
nano .env  # Замінити your-domain.com на ваш домен

# 2. Створити директорію для логів
mkdir -p logs

# 3. Запустити через PM2
pm2 start ecosystem.config.js --env production
pm2 startup
pm2 save

# 4. Налаштувати Nginx
sudo cp nginx.conf.example /etc/nginx/sites-available/videochat
sudo nano /etc/nginx/sites-available/videochat  # Замінити your-domain.com
sudo ln -s /etc/nginx/sites-available/videochat /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl restart nginx
```

### Крок 4: SSL сертифікат (1 хвилина)

```bash
# Отримати Let's Encrypt SSL
sudo certbot --nginx -d your-domain.com -d www.your-domain.com

# Слідувати інструкціям Certbot
# Email, Agree to Terms, No to sharing email
```

### Крок 5: Фаєрвол та Запуск

```bash
# Налаштувати фаєрвол
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw --force enable

# Перевірити статус
pm2 status
sudo systemctl status nginx

# Відкрити в браузері
# https://your-domain.com
```

---

## 📋 Чеклист деплою

- [ ] Node.js встановлено
- [ ] PM2 встановлено
- [ ] Nginx встановлено
- [ ] Certbot встановлено
- [ ] Код завантажено на сервер
- [ ] npm install виконано
- [ ] .env створено та налаштовано
- [ ] PM2 запущено (`pm2 status`)
- [ ] Nginx налаштовано
- [ ] SSL сертифікат отримано
- [ ] Фаєрвол налаштовано
- [ ] Сайт доступний через HTTPS

---

## 🔧 Швидкі команди

### Перевірка статусу

```bash
pm2 status                    # Статус додатку
pm2 logs videochat           # Логи в реальному часі
sudo systemctl status nginx  # Статус Nginx
sudo ufw status             # Статус фаєрволу
```

### Перезапуск

```bash
pm2 restart videochat        # Перезапуск додатку
sudo systemctl restart nginx # Перезапуск Nginx
```

### Оновлення коду

```bash
cd /var/www/videochat
git pull                     # Якщо використовуєте git
npm install --production     # Оновити залежності
pm2 restart videochat       # Перезапустити
```

---

## ⚡ Локальний запуск (для тестування)

```bash
# У директорії проекту
npm install
npm run dev

# Відкрити http://localhost:1245
```

---

## 🆘 Усунення проблем

### Проблема 1: PM2 не запускається

```bash
pm2 delete videochat
pm2 start ecosystem.config.js --env production
pm2 logs videochat
```

### Проблема 2: Nginx помилки

```bash
sudo nginx -t               # Перевірити конфігурацію
sudo systemctl restart nginx
sudo tail -f /var/log/nginx/videochat_error.log
```

### Проблема 3: Порт зайнятий

```bash
sudo lsof -i :1245          # Подивитися що використовує порт
pm2 stop videochat
pm2 start videochat
```

### Проблема 4: SSL не працює

```bash
sudo certbot certificates   # Перевірити сертифікати
sudo certbot renew         # Оновити
sudo systemctl restart nginx
```

---

## 📊 Моніторинг

```bash
# Системні ресурси
htop

# PM2 моніторинг
pm2 monit

# Логи Nginx
sudo tail -f /var/log/nginx/videochat_access.log
sudo tail -f /var/log/nginx/videochat_error.log

# Логи PM2
pm2 logs videochat --lines 100
```

---

## 🎯 Тестування після деплою

1. ✅ Відкрити `https://your-domain.com`
2. ✅ Перевірити перемикання мови (🇺🇦/🇷🇺)
3. ✅ Створити кімнату
4. ✅ Відкрити в іншому вікні/пристрої
5. ✅ Приєднатися до кімнати
6. ✅ Перевірити відео/аудіо
7. ✅ Перевірити спільний доступ до екрана
8. ✅ Перевірити чат

---

**Готово! 🎉**

Ваш відеочат працює на `https://your-domain.com` з підтримкою української та російської мов!
