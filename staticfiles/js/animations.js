document.addEventListener('DOMContentLoaded', function() {
    
  const observerOptions = {
      threshold: 0.1,
      rootMargin: '0px 0px -100px 0px'
  };

  const observer = new IntersectionObserver(function(entries) {
      entries.forEach(entry => {
          if (entry.isIntersecting) {
              entry.target.classList.add('fade-in');
              observer.unobserve(entry.target);
          }
      });
  }, observerOptions);

  const elementsToAnimate = document.querySelectorAll(
      '.feature-card, .lot-card, .stat, .auth-container'
  );
  
  elementsToAnimate.forEach(el => {
      el.style.opacity = '0';
      observer.observe(el);
  });

  const buttons = document.querySelectorAll('.btn-primary, .btn-outline, .btn-bid, .btn-nav');
  
  buttons.forEach(button => {
      button.addEventListener('click', function(e) {
          const ripple = document.createElement('span');
          const rect = this.getBoundingClientRect();
          const size = Math.max(rect.width, rect.height);
          const x = e.clientX - rect.left - size / 2;
          const y = e.clientY - rect.top - size / 2;
          
          ripple.style.width = ripple.style.height = size + 'px';
          ripple.style.left = x + 'px';
          ripple.style.top = y + 'px';
          ripple.classList.add('ripple');
          
          this.appendChild(ripple);
          
          setTimeout(() => {
              ripple.remove();
          }, 600);
      });
  });

  const style = document.createElement('style');
  style.textContent = `
      .btn-primary, .btn-outline, .btn-bid, .btn-nav {
          position: relative;
          overflow: hidden;
      }
      
      .ripple {
          position: absolute;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.6);
          transform: scale(0);
          animation: ripple-animation 0.6s ease-out;
          pointer-events: none;
      }
      
      @keyframes ripple-animation {
          to {
              transform: scale(2);
              opacity: 0;
          }
      }
  `;
  document.head.appendChild(style);

  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
      anchor.addEventListener('click', function(e) {
          const href = this.getAttribute('href');
          if (href !== '#' && document.querySelector(href)) {
              e.preventDefault();
              document.querySelector(href).scrollIntoView({
                  behavior: 'smooth',
                  block: 'start'
              });
          }
      });
  });

  const cards = document.querySelectorAll('.lot-card, .feature-card');
  
  cards.forEach((card, index) => {
      card.style.animationDelay = `${index * 0.1}s`;
  });

  const formInputs = document.querySelectorAll('.form-group input, .form-group textarea, .form-group select');
  
  formInputs.forEach(input => {
      input.addEventListener('focus', function() {
          this.parentElement.classList.add('focused');
      });
      
      input.addEventListener('blur', function() {
          if (!this.value) {
              this.parentElement.classList.remove('focused');
          }
      });

      const errors = input.parentElement.querySelector('.errorlist');
      if (errors) {
          input.classList.add('error-shake');
      }
  });

  const shakeStyle = document.createElement('style');
  shakeStyle.textContent = `
      @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-10px); }
          75% { transform: translateX(10px); }
      }
      
      .error-shake {
          animation: shake 0.5s ease-in-out;
          border-color: #D32F2F !important;
      }
  `;
  document.head.appendChild(shakeStyle);

  const hero = document.querySelector('.hero');
  if (hero) {
      window.addEventListener('scroll', function() {
          const scrolled = window.pageYOffset;
          const parallax = hero.querySelector('.hero-inner');
          if (parallax) {
              parallax.style.transform = `translateY(${scrolled * 0.3}px)`;
          }
      });
  }

  const navbar = document.querySelector('.navbar');
  let lastScroll = 0;
  
  window.addEventListener('scroll', function() {
      const currentScroll = window.pageYOffset;
      
      if (currentScroll > 100) {
          navbar.style.padding = '0.5rem 0';
          navbar.style.boxShadow = '0 6px 20px rgba(0, 0, 0, 0.25)';
      } else {
          navbar.style.padding = '1rem 0';
          navbar.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
      }
      
      lastScroll = currentScroll;
  });

  const stats = document.querySelectorAll('.stat h3');
  
  const animateCounter = (element) => {
      const text = element.textContent;
      const number = parseInt(text);
      
      if (!isNaN(number)) {
          let current = 0;
          const increment = number / 50;
          const timer = setInterval(() => {
              current += increment;
              if (current >= number) {
                  element.textContent = text;
                  clearInterval(timer);
              } else {
                  element.textContent = Math.floor(current);
              }
          }, 30);
      }
  };

  const statObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
          if (entry.isIntersecting) {
              animateCounter(entry.target);
              statObserver.unobserve(entry.target);
          }
      });
  }, { threshold: 0.5 });

  stats.forEach(stat => statObserver.observe(stat));

  const images = document.querySelectorAll('img[data-src]');
  
  const imageObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
          if (entry.isIntersecting) {
              const img = entry.target;
              img.src = img.dataset.src;
              img.removeAttribute('data-src');
              imageObserver.unobserve(img);
          }
      });
  });

  images.forEach(img => imageObserver.observe(img));

  const glowElements = document.querySelectorAll('.lot-card, .feature-card, .stat');
  
  glowElements.forEach(element => {
      element.addEventListener('mousemove', function(e) {
          const rect = this.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          
          this.style.setProperty('--mouse-x', `${x}px`);
          this.style.setProperty('--mouse-y', `${y}px`);
      });
  });

  const glowStyle = document.createElement('style');
  glowStyle.textContent = `
      .lot-card::before,
      .feature-card::before {
          content: '';
          position: absolute;
          width: 200px;
          height: 200px;
          background: radial-gradient(circle, rgba(212, 175, 55, 0.15) 0%, transparent 70%);
          border-radius: 50%;
          left: var(--mouse-x, 50%);
          top: var(--mouse-y, 50%);
          transform: translate(-50%, -50%);
          opacity: 0;
          transition: opacity 0.3s ease;
          pointer-events: none;
      }
      
      .lot-card:hover::before,
      .feature-card:hover::before {
          opacity: 1;
      }
      
      .lot-card,
      .feature-card {
          position: relative;
      }
  `;
  document.head.appendChild(glowStyle);

  console.log('🎨 BidZone animations loaded successfully!');
});