/* ============================================
   Логика экранов — сайт-поздравление
   ============================================ */

/* ============================================
   Плавающие эмодзи-частицы на фоне
   ============================================ */
(function initParticles() {
  const EMOJIS = ['🌸', '🐸', '💖', '🎵', '💋'];
  const MAX_PARTICLES = 25; // лимит одновременных частиц

  function spawnParticle() {
    // Не плодим слишком много DOM-элементов
    if (document.querySelectorAll('.emoji-particle').length >= MAX_PARTICLES) return;

    const el = document.createElement('span');
    el.classList.add('emoji-particle');
    el.textContent = EMOJIS[Math.floor(Math.random() * EMOJIS.length)];

    // Случайные параметры
    const size = 1.2 + Math.random() * 1.8;         // 1.2rem .. 3rem
    const opacity = 0.25 + Math.random() * 0.4;        // 0.25 .. 0.65
    const left = Math.random() * 100;                // 0%..100% по горизонтали
    const floatDur = 7 + Math.random() * 9;             // 7s..16s — скорость подъёма
    const swayDur = 2 + Math.random() * 3;             // 2s..5s — покачивание

    el.style.left = left + '%';
    el.style.fontSize = size + 'rem';
    el.style.setProperty('--particle-opacity', opacity);
    el.style.setProperty('--float-duration', floatDur + 's');
    el.style.setProperty('--sway-duration', swayDur + 's');
    // Случайная задержка покачивания, чтобы не синхронно
    el.style.animationDelay = '0s, ' + (Math.random() * swayDur).toFixed(1) + 's';

    document.body.appendChild(el);

    // Удалить элемент после окончания анимации всплытия
    el.addEventListener('animationend', (e) => {
      if (e.animationName === 'floatUp') {
        el.remove();
      }
    });
  }

  // Запускаем спавнер с небольшим интервалом
  function scheduleNext() {
    const delay = 600 + Math.random() * 800; // 600..1400ms
    setTimeout(() => {
      spawnParticle();
      scheduleNext();
    }, delay);
  }

  // Стартуем после загрузки страницы
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', scheduleNext);
  } else {
    scheduleNext();
  }
})();

/**
 * Показывает экран с заданным id, скрывая все остальные.
 * @param {string} screenId — id элемента-экрана, который нужно показать
 */
function showScreen(screenId) {
  const screens = document.querySelectorAll('.screen');

  screens.forEach((screen) => {
    screen.classList.remove('active');
  });

  const target = document.getElementById(screenId);
  if (target) {
    target.classList.add('active');
  }

  // Если показываем финальный экран — запускаем fade-in сертификата
  if (screenId === 'screen-final') {
    const cert = document.getElementById('cert-img');
    if (cert) {
      // Сбросить анимацию (если вернулись повторно)
      cert.classList.remove('fade-in');
      // Форсируем reflow, чтобы анимация перезапустилась
      void cert.offsetWidth;
      cert.classList.add('fade-in');
    }
  }
}

/* ============================================
   Убегающая красная кнопка
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {
  // Показываем главный экран
  showScreen('screen-main');

  const btnReject = document.getElementById('btn-reject');
  if (!btnReject) return;

  let dodgeCount = 0;          // счётчик уклонений
  const MAX_DODGES = 5;        // после скольких попыток кнопка «сдаётся»

  /**
   * Перемещает кнопку в случайную позицию строго внутри видимого окна.
   * Используем CSS vw/vh единицы — они ВСЕГДА равны 1% viewport
   * и не зависят от devicePixelRatio.
   */
  function dodgeButton() {
    if (dodgeCount >= MAX_DODGES) return;

    dodgeCount++;

    // Применяем fixed-позиционирование
    btnReject.style.position = 'fixed';
    btnReject.style.zIndex = '1000';
    btnReject.style.margin = '0';
    btnReject.style.right = 'auto';
    btnReject.style.bottom = 'auto';
    btnReject.classList.add('dodging');

    // Случайные координаты в процентах viewport
    // Уменьшенный диапазон гарантирует, что кнопка целиком видна
    const randomLeftVw = 5 + Math.floor(Math.random() * 50);  // 5vw..55vw
    const randomTopVh = 5 + Math.floor(Math.random() * 55);  // 5vh..60vh

    btnReject.style.left = randomLeftVw + 'vw';
    btnReject.style.top = randomTopVh + 'vh';

    // Если достигли лимита — снимаем обработчики уклонения
    if (dodgeCount >= MAX_DODGES) {
      btnReject.removeEventListener('mouseover', handleDodge);
      btnReject.removeEventListener('touchstart', handleDodge);
    }
  }

  /**
   * Обработчик уклонения (общий для mouse и touch).
   */
  function handleDodge(e) {
    e.preventDefault();
    e.stopPropagation();
    dodgeButton();
  }

  // --- Десктоп: mouseover ---
  btnReject.addEventListener('mouseover', handleDodge);

  // --- Мобильные: touchstart ---
  btnReject.addEventListener('touchstart', handleDodge, { passive: false });

  // --- Клик: работает только когда кнопка перестала убегать ---
  btnReject.addEventListener('click', () => {
    if (dodgeCount >= MAX_DODGES) {
      // Сброс стилей убегания перед переходом
      btnReject.classList.remove('dodging');
      btnReject.style.position = '';
      btnReject.style.zIndex = '';
      btnReject.style.left = '';
      btnReject.style.top = '';
      btnReject.style.right = '';
      btnReject.style.bottom = '';
      btnReject.style.margin = '';
      showScreen('screen-reject');
    }
  });

  /* ============================================
     Аудио-плеер на финальном экране
     ============================================ */
  const btnPlay = document.getElementById('btn-play');
  const audio = document.getElementById('final-audio');
  const seekBar = document.getElementById('audio-seek');
  const timeCurrent = document.getElementById('audio-current');
  const timeDuration = document.getElementById('audio-duration');

  /**
   * Форматирует секунды в «m:ss».
   */
  function formatTime(sec) {
    if (isNaN(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  /**
   * Обновляет CSS-градиент полоски, чтобы показывать прогресс.
   */
  function updateSeekStyle(pct) {
    if (seekBar) {
      seekBar.style.background =
        'linear-gradient(90deg, #f06292 ' + pct + '%, #e0e0e0 ' + pct + '%)';
    }
  }

  if (btnPlay && audio) {
    // --- Play / Pause ---
    btnPlay.addEventListener('click', () => {
      if (audio.paused) {
        audio.play();
        btnPlay.textContent = '⏸ Пауза';
        btnPlay.classList.add('playing');
      } else {
        audio.pause();
        btnPlay.textContent = '🎵 Включить песню от полковника';
        btnPlay.classList.remove('playing');
      }
    });

    // --- Показать длительность трека, когда она известна ---
    audio.addEventListener('loadedmetadata', () => {
      if (timeDuration) timeDuration.textContent = formatTime(audio.duration);
      if (seekBar) seekBar.max = audio.duration;
    });

    // --- Синхронизировать ползунок во время воспроизведения ---
    audio.addEventListener('timeupdate', () => {
      if (seekBar && !seekBar.dataset.seeking) {
        seekBar.value = audio.currentTime;
        const pct = (audio.currentTime / audio.duration) * 100 || 0;
        updateSeekStyle(pct);
      }
      if (timeCurrent) timeCurrent.textContent = formatTime(audio.currentTime);
    });

    // --- Перемотка: пользователь тянет ползунок ---
    if (seekBar) {
      seekBar.addEventListener('input', () => {
        seekBar.dataset.seeking = '1';
        audio.currentTime = parseFloat(seekBar.value);
        const pct = (seekBar.value / audio.duration) * 100 || 0;
        updateSeekStyle(pct);
        if (timeCurrent) timeCurrent.textContent = formatTime(seekBar.value);
      });

      seekBar.addEventListener('change', () => {
        delete seekBar.dataset.seeking;
      });
    }

    // --- Когда трек закончился — сбрасываем ---
    audio.addEventListener('ended', () => {
      btnPlay.textContent = '🎵 Включить песню от полковника';
      btnPlay.classList.remove('playing');
      if (seekBar) seekBar.value = 0;
      updateSeekStyle(0);
      if (timeCurrent) timeCurrent.textContent = '0:00';
    });
  }
});
