document.addEventListener('DOMContentLoaded', () => {
    const pathParts = window.location.pathname.split('/').filter(Boolean);
    const lotId = pathParts[pathParts.length - 1];
    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const socket = new WebSocket(`${protocol}://${window.location.host}/ws/lot/${lotId}/`);

    const bidInput = document.getElementById('bidInput');
    const placeBidBtn = document.getElementById('placeBidBtn');
    const bidsList = document.getElementById('bidsList');
    const currentPriceEl = document.getElementById('currentPrice');
    const messagesEl = document.getElementById('messages');
    const countdownEl = document.getElementById('countdown');

    const currentUser = window.CURRENT_USER || null;
    const lotOwner = window.LOT_OWNER || null;

    function showMessage(text, type='info') {
        const color = type === 'error' ? '#ffdede' : '#fff7e6';
        const border = type === 'error' ? '#ff8a8a' : '#f0d9a6';
        messagesEl.innerHTML = `<div style="padding:0.6rem;border-radius:6px;margin-bottom:8px;background:${color};border:1px solid ${border};">${text}</div>`;
        setTimeout(()=>{ messagesEl.innerHTML = ''; }, 5000);
    }

    function showNotif(title, body) {
        if (!('Notification' in window)) return;
        if (Notification.permission === 'granted') {
            new Notification(title, { body });
        } else if (Notification.permission !== 'denied') {
            Notification.requestPermission().then(p => {
                if (p === 'granted') new Notification(title, { body });
            });
        }
    }

    socket.onopen = () => console.log('✅ WebSocket connected');
    socket.onclose = () => showMessage('З\'єднання втрачено. Спробуйте оновити сторінку.', 'error');
    socket.onerror = (err) => console.error('❌ WS error', err);

    socket.onmessage = (e) => {
        const data = JSON.parse(e.data);

        if (data.type === 'init') {
            if (data.lot?.bids) {
                bidsList.innerHTML = '';
                data.lot.bids.forEach(b => {
                    const li = document.createElement('li');
                    li.style.padding = '0.5rem 0';
                    li.style.borderBottom = '1px solid #eee';
                    li.innerHTML = `<strong>${b.username}</strong> — ₴${b.amount} <small style="color:#999;">${new Date(b.timestamp).toLocaleString()}</small>`;
                    bidsList.appendChild(li);
                });
                currentPriceEl.textContent = `₴${data.lot.current_price}`;
            }
            if (data.lot?.end_time) startCountdown(data.lot.end_time);
        }

        if (data.type === 'new_bid') {
            const li = document.createElement('li');
            li.style.padding = '0.5rem 0';
            li.style.borderBottom = '1px solid #eee';
            li.innerHTML = `<strong>${data.username}</strong> — ₴${data.amount} <small style="color:#999;">${new Date(data.timestamp).toLocaleString()}</small>`;
            bidsList.insertBefore(li, bidsList.firstChild);
            currentPriceEl.textContent = `₴${data.amount}`;
            showMessage(`Нова ставка від ${data.username}: ₴${data.amount}`);
            showNotif('Нова ставка', `${data.username}: ₴${data.amount}`);
        }

        if (data.type === 'error') showMessage(data.message || 'Помилка', 'error');

        if (data.type === 'auction_ended') {
            showMessage(`Аукціон завершено. Переможець: ${data.winner} (₴${data.amount})`);
            showNotif('Аукціон завершено', `Переможець: ${data.winner} — ₴${data.amount}`);
            placeBidBtn?.setAttribute('disabled', true);
            bidInput?.setAttribute('disabled', true);
        }
    };

    placeBidBtn?.addEventListener('click', () => {
        if (!bidInput) return;
        if (!currentUser) {
            showMessage('Щоб зробити ставку, увійдіть у свій акаунт', 'error');
            return;
        }

        if (currentUser === lotOwner) {
            showMessage('Ви не можете робити ставки на власний лот!', 'error');
            return;
        }

        let amount = bidInput.value;
        if (!amount) {
            showMessage('Введіть суму ставки');
            return;
        }

        const normalizedAmount = amount.toString().replace(',', '.').trim();

        if (isNaN(normalizedAmount) || Number(normalizedAmount) <= 0) {
            showMessage('Некоректна сума ставки', 'error');
            return;
        }

        socket.send(JSON.stringify({
            action: 'place_bid',
            amount: normalizedAmount
        }));

        bidInput.value = '';
    });

    function startCountdown(endIso) {
        const end = new Date(endIso);
        function tick() {
            const now = new Date();
            const diff = end - now;
            if (diff <= 0) {
                document.querySelectorAll('#countdown .time').forEach(t => t.textContent = '00');
                showMessage('Аукціон завершився');
                placeBidBtn?.setAttribute('disabled', true);
                bidInput?.setAttribute('disabled', true);
                return;
            }
            const seconds = Math.floor(diff / 1000) % 60;
            const minutes = Math.floor(diff / (1000 * 60)) % 60;
            const hours = Math.floor(diff / (1000 * 60 * 60)) % 24;
            const days = Math.floor(diff / (1000 * 60 * 60 * 24));

            const dd = document.querySelector('#countdown [data-days]');
            const hh = document.querySelector('#countdown [data-hours]');
            const mm = document.querySelector('#countdown [data-minutes]');
            const ss = document.querySelector('#countdown [data-seconds]');

            if (dd) dd.textContent = String(days).padStart(2, '0');
            if (hh) hh.textContent = String(hours).padStart(2, '0');
            if (mm) mm.textContent = String(minutes).padStart(2, '0');
            if (ss) ss.textContent = String(seconds).padStart(2, '0');

            requestAnimationFrame(() => setTimeout(tick, 1000));
        }
        tick();
    }
});
