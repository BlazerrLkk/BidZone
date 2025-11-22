
document.addEventListener('DOMContentLoaded', function() {
    
    function updateCountdown(countdownElement) {
        const endTime = new Date(countdownElement.dataset.end).getTime();
        
        function update() {
            const now = new Date().getTime();
            const distance = endTime - now;
            
            if (distance < 0) {
                countdownElement.innerHTML = '<span style="color: var(--gold); font-weight: 700;">Аукціон завершено!</span>';
                return;
            }
            
            const hours = Math.floor(distance / (1000 * 60 * 60));
            const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((distance % (1000 * 60)) / 1000);
            
            const hoursEl = countdownElement.querySelector('[data-hours]');
            const minutesEl = countdownElement.querySelector('[data-minutes]');
            const secondsEl = countdownElement.querySelector('[data-seconds]');
            
            if (hoursEl) hoursEl.textContent = String(hours).padStart(2, '0');
            if (minutesEl) minutesEl.textContent = String(minutes).padStart(2, '0');
            if (secondsEl) secondsEl.textContent = String(seconds).padStart(2, '0');
            
            if (distance < 5 * 60 * 1000) {
                countdownElement.style.animation = 'pulse 1s infinite';
            }
        }
        
        update();
        setInterval(update, 1000);
    }
    
    const countdowns = document.querySelectorAll('.countdown');
    countdowns.forEach(countdown => updateCountdown(countdown));
    
    const style = document.createElement('style');
    style.textContent = `
        @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.7; }
        }
    `;
    document.head.appendChild(style);
    
    
    const favoriteButtons = document.querySelectorAll('.btn-favorite');
    
    favoriteButtons.forEach(button => {
        button.addEventListener('click', function() {
            if (this.textContent === '♡') {
                this.textContent = '♥';
                this.style.color = '#D32F2F';
                this.style.transform = 'scale(1.2)';
            } else {
                this.textContent = '♡';
                this.style.color = '';
                this.style.transform = '';
            }
        });
    });
    
    const toggleButtons = document.querySelectorAll('.toggle-btn');
    const auctionGrid = document.getElementById('auctionGrid');
    
    toggleButtons.forEach(button => {
        button.addEventListener('click', function() {
            toggleButtons.forEach(btn => btn.classList.remove('active'));
            this.classList.add('active');
            
            const view = this.dataset.view;
            
            if (view === 'list') {
                auctionGrid.style.gridTemplateColumns = '1fr';
                auctionGrid.querySelectorAll('.auction-card').forEach(card => {
                    card.style.display = 'flex';
                    card.style.flexDirection = 'row';
                    const img = card.querySelector('.auction-image');
                    if (img) img.style.width = '200px';
                    if (img) img.style.height = 'auto';
                });
            } else {
                auctionGrid.style.gridTemplateColumns = '';
                auctionGrid.querySelectorAll('.auction-card').forEach(card => {
                    card.style.display = '';
                    card.style.flexDirection = '';
                    const img = card.querySelector('.auction-image');
                    if (img) img.style.width = '';
                    if (img) img.style.height = '';
                });
            }
        });
    });
    

    const categoryCheckboxes = document.querySelectorAll('.category-item input[type="checkbox"]');
    const allCategoriesCheckbox = categoryCheckboxes[0];
    
    categoryCheckboxes.forEach((checkbox, index) => {
        checkbox.addEventListener('change', function() {
            if (index === 0 && this.checked) {
                categoryCheckboxes.forEach((cb, i) => {
                    if (i !== 0) cb.checked = false;
                });
            } else if (index !== 0 && this.checked) {
                allCategoriesCheckbox.checked = false;
            }
            
            const anyChecked = Array.from(categoryCheckboxes).some(cb => cb.checked);
            if (!anyChecked) {
                allCategoriesCheckbox.checked = true;
            }
        });
    });
    
    const priceSlider = document.querySelector('.price-slider input[type="range"]');
    const maxPriceInput = document.querySelectorAll('.price-inputs input')[1];
    
    if (priceSlider && maxPriceInput) {
        priceSlider.addEventListener('input', function() {
            maxPriceInput.value = this.value;
        });
        
        maxPriceInput.addEventListener('input', function() {
            priceSlider.value = this.value;
        });
    }
    
    (function() {
        const wonModal = document.getElementById('won-modal');
        if (!wonModal) {
          console.warn('Won modal element #won-modal not found in DOM.');
          return;
        }
      
        const modalClose = wonModal.querySelector('.modal-close');
      
        let wonBtn = document.querySelector('.open-won-modal');
        if (!wonBtn) {
          const navLinks = document.querySelectorAll('.nav-links a, a');
          for (const a of navLinks) {
            if (a.textContent && a.textContent.trim() === 'Виграні') {
              wonBtn = a;
              break;
            }
          }
        }
      
        function openWonModal() {
          wonModal.classList.add('open');
          wonModal.setAttribute('aria-hidden', 'false');
          document.documentElement.style.overflow = 'hidden';
        }
      
        function closeWonModal() {
          wonModal.classList.remove('open');
          wonModal.setAttribute('aria-hidden', 'true');
          document.documentElement.style.overflow = '';
        }
      
        if (wonBtn) {
          wonBtn.addEventListener('click', function(e) {
            e.preventDefault();
            openWonModal();
          });
        } else {
          console.warn('Кнопка "Виграні" не найдена (нет .open-won-modal и нет ссылки с текстом "Виграні").');
        }
      
        if (modalClose) {
          modalClose.addEventListener('click', closeWonModal);
        }
      
        wonModal.addEventListener('click', function(e) {
          if (e.target === wonModal) closeWonModal();
        });
      
        document.addEventListener('keydown', function(e) {
          if (e.key === 'Escape' && wonModal.classList.contains('open')) {
            closeWonModal();
          }
        });
      
      })();

});
