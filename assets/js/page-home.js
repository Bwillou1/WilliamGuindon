/**
 * page-home.js — William Guindon (williamguindon.me)
 * Module spécifique à la page d'accueil (index.html) :
 * Carrousel de presse interactif, compteurs animés, aperçu des articles et photos.
 */
(function () {
  'use strict';

  const DEBUG = false;

  function initHomePage() {
    // 1. Compteurs animés avec IntersectionObserver
    const counters = document.querySelectorAll('.counter-num');
    
    function animateCounter(el) {
      const targetVal = el.getAttribute('data-target');
      if (!targetVal) return;
      const target = parseInt(targetVal, 10);
      if (isNaN(target)) return;
      
      const suffix = el.getAttribute('data-suffix') || '';
      const isM2 = el.getAttribute('data-format') === 'k' || el.textContent.includes('m²') || target >= 1000;
      const duration = 1200;
      let startTime = null;
      
      function step(timestamp) {
        if (!startTime) startTime = timestamp;
        const progress = Math.min((timestamp - startTime) / duration, 1);
        const current = Math.floor(progress * target);
        
        const unit = isM2 ? ' m²' : suffix;
        (window.WGIcons ? window.WGIcons.setLabel(el, current.toLocaleString('fr-CA').replace(/\s/g, ' ') + unit) : el.textContent = current.toLocaleString('fr-CA').replace(/\s/g, ' ') + unit);
        
        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
          (window.WGIcons ? window.WGIcons.setLabel(el, target.toLocaleString('fr-CA').replace(/\s/g, ' ') + unit) : el.textContent = target.toLocaleString('fr-CA').replace(/\s/g, ' ') + unit);
        }
      }
      
      requestAnimationFrame(step);
    }

    if (counters.length > 0) {
      const counterObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const numEl = entry.target;
            if (!numEl.classList.contains('animated')) {
              numEl.classList.add('animated');
              animateCounter(numEl);
            }
            counterObserver.unobserve(numEl);
          }
        });
      }, { threshold: 0.1 });

      counters.forEach(c => counterObserver.observe(c));
    }

    // 2. Carrousel de presse
    const carouselWrapper = document.querySelector('.press-carousel-wrapper');
    const carouselContainer = document.querySelector('.press-carousel-container');
    const prevBtn = document.querySelector('.js-carousel-prev');
    const nextBtn = document.querySelector('.js-carousel-next');
    const dots = document.querySelectorAll('.carousel-dot');
    const cards = carouselContainer ? carouselContainer.querySelectorAll('.press-card') : [];

    if (carouselContainer && cards.length > 0) {
      let currentIndex = 0;
      let autoPlayTimer = null;
      const getGap = () => 24;

      // Calcul mis en cache et optimisé pour éliminer le layout thrashing
      let cachedCardWidth = 350;
      let cachedWrapWidth = 0;

      const measureDimensions = () => {
        if (cards[0]) {
          cachedCardWidth = cards[0].offsetWidth || 350;
        }
        if (carouselWrapper) {
          cachedWrapWidth = carouselWrapper.offsetWidth || window.innerWidth;
        }
      };

      measureDimensions();

      const getVisibleCards = () => {
        const wrapW = cachedWrapWidth || window.innerWidth;
        return Math.max(1, Math.floor(wrapW / (cachedCardWidth + getGap())));
      };

      const getMaxIndex = () => {
        const visible = getVisibleCards();
        return Math.max(0, cards.length - visible);
      };

      const updateSlider = (index, smooth = true) => {
        const maxIdx = getMaxIndex();
        currentIndex = Math.max(0, Math.min(index, maxIdx));

        const gap = getGap();
        const offset = currentIndex * (cachedCardWidth + gap);

        carouselContainer.style.transition = smooth ? 'transform 0.45s cubic-bezier(0.2, 0.9, 0.3, 1)' : 'none';
        carouselContainer.style.transform = `translateX(-${offset}px)`;

        dots.forEach((dot, i) => {
          const isActive = (i === currentIndex);
          dot.classList.toggle('active', isActive);
          if (isActive) {
            dot.setAttribute('aria-current', 'true');
          } else {
            dot.removeAttribute('aria-current');
          }
          dot.setAttribute('aria-label', `Diapositive ${i + 1} sur ${dots.length}`);
        });

        if (prevBtn) {
          prevBtn.style.opacity = currentIndex === 0 ? '0.45' : '1';
          prevBtn.style.cursor = currentIndex === 0 ? 'default' : 'pointer';
        }
        if (nextBtn) {
          nextBtn.style.opacity = currentIndex >= maxIdx ? '0.45' : '1';
        }
      };

      if (prevBtn) {
        prevBtn.addEventListener('click', (e) => {
          e.preventDefault();
          if (currentIndex > 0) {
            updateSlider(currentIndex - 1);
          }
          startAutoPlay();
        });
      }

      if (nextBtn) {
        nextBtn.addEventListener('click', (e) => {
          e.preventDefault();
          const maxIdx = getMaxIndex();
          if (currentIndex < maxIdx) {
            updateSlider(currentIndex + 1);
          } else {
            updateSlider(0);
          }
          startAutoPlay();
        });
      }

      window.__wg_slidePress = (action) => {
        if (typeof action === 'number') {
          updateSlider(action);
        } else if (action === 'prev') {
          if (currentIndex > 0) updateSlider(currentIndex - 1);
        } else if (action === 'next') {
          const maxIdx = getMaxIndex();
          if (currentIndex < maxIdx) updateSlider(currentIndex + 1);
          else updateSlider(0);
        }
        startAutoPlay();
      };

      dots.forEach((dot, idx) => {
        dot.addEventListener('click', (e) => {
          e.preventDefault();
          updateSlider(idx);
          startAutoPlay();
        });
      });

      let touchStartX = 0;
      let touchCurrentX = 0;
      let isTouching = false;

      carouselContainer.addEventListener('touchstart', (e) => {
        stopAutoPlay();
        isTouching = true;
        touchStartX = e.touches[0].clientX;
        touchCurrentX = touchStartX;
        carouselContainer.style.transition = 'none';
      }, { passive: true });

      carouselContainer.addEventListener('touchmove', (e) => {
        if (!isTouching) return;
        touchCurrentX = e.touches[0].clientX;
        const diff = touchCurrentX - touchStartX;
        const cardW = getCardWidth();
        const gap = getGap();
        const baseOffset = currentIndex * (cardW + gap);
        carouselContainer.style.transform = `translateX(${-baseOffset + diff}px)`;
      }, { passive: true });

      carouselContainer.addEventListener('touchend', () => {
        if (!isTouching) return;
        isTouching = false;
        const diff = touchCurrentX - touchStartX;
        const threshold = 45;
        const maxIdx = getMaxIndex();

        if (diff < -threshold && currentIndex < maxIdx) {
          updateSlider(currentIndex + 1);
        } else if (diff > threshold && currentIndex > 0) {
          updateSlider(currentIndex - 1);
        } else {
          updateSlider(currentIndex);
        }
        setTimeout(startAutoPlay, 3500);
      }, { passive: true });

      const isMediaPlayingInCarousel = () => {
        if (!carouselWrapper) return false;
        if (isTouching) return true;
        if (carouselWrapper.querySelector('spotify-audio, .cbc-spotify-embed')) return true;
        const medias = carouselWrapper.querySelectorAll('video, audio');
        for (let i = 0; i < medias.length; i++) {
          if (!medias[i].paused && !medias[i].ended) return true;
        }
        return false;
      };

      const startAutoPlay = () => {
        stopAutoPlay();
        autoPlayTimer = setInterval(() => {
          if (isMediaPlayingInCarousel()) return;
          const maxIdx = getMaxIndex();
          if (currentIndex >= maxIdx) {
            updateSlider(0);
          } else {
            updateSlider(currentIndex + 1);
          }
        }, 3000);
      };

      const stopAutoPlay = () => {
        if (autoPlayTimer) {
          clearInterval(autoPlayTimer);
          autoPlayTimer = null;
        }
      };

      window.addEventListener('resize', () => {
        updateSlider(currentIndex, false);
      }, { passive: true });

      updateSlider(0, false);
      startAutoPlay();

      const audioBtns = document.querySelectorAll('.js-press-audio-btn');
      audioBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          const isPlaying = btn.getAttribute('data-playing') === 'true';
          const playSvg = '<svg class="svg-icon wg-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true" data-wg-icon="play" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" focusable="false"><polygon points="6 3 20 12 6 21 6 3"/></svg>';
          const pauseSvg = '<svg class="svg-icon wg-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true" data-wg-icon="pause" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" focusable="false"><rect width="4" height="16" x="6" y="4"/><rect width="4" height="16" x="14" y="4"/></svg>';
          audioBtns.forEach(b => {
            b.setAttribute('data-playing', 'false');
            b.innerHTML = playSvg;
          });
          if (!isPlaying) {
            btn.setAttribute('data-playing', 'true');
            btn.innerHTML = pauseSvg;
            const targetUrl = btn.getAttribute('data-target-url');
            if (targetUrl) {
              setTimeout(() => {
                window.open(targetUrl, '_blank', 'noopener,noreferrer');
                btn.setAttribute('data-playing', 'false');
                btn.innerHTML = playSvg;
              }, 1200);
            }
          }
        });
      });
    }

    // 3. Chargement asynchrone des aperçus du blog et des photos avec tri chronologique & contrôles
    const blogTrack = document.getElementById('home-blog-track');
    const photosTrack = document.getElementById('home-photos-track');
    if (blogTrack || photosTrack) {
      const pageLang = (document.documentElement.lang || 'fr').toLowerCase();
      const isEn = pageLang.startsWith('en');
      const isEs = pageLang.startsWith('es');
      const langPrefix = isEn ? '/en/' : (isEs ? '/es/' : '/');

      function resolveUrl(url) {
        if (!url) return '';
        if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:') || url.startsWith('#')) return url;
        return url.startsWith('/') ? url : '/' + url;
      }

      function loadPhotosIfEmpty() {
        if (photosTrack && photosTrack.children.length === 0) {
          fetch('/data/photos.json')
            .then(res => res.json())
            .then(photos => {
              if (!photos || photos.length === 0) return;
              photos.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
              photosTrack.innerHTML = photos.map(ph => {
                const title = isEn ? (ph.title_en || ph.title) : (isEs ? (ph.title_es || ph.title) : ph.title);
                const desc = isEn ? (ph.description_en || ph.description || '') : (isEs ? (ph.description_es || ph.description || '') : (ph.description || ''));
                const cat = isEn ? (ph.category_en || ph.category || 'Field') : (isEs ? (ph.category_es || ph.category || 'Campo') : (ph.category || 'Terrain'));
                const viewTxt = isEn ? 'View full size ↗' : (isEs ? 'Ver en grande ↗' : 'Voir en grand ↗');
                const photoLink = isEn ? '/en/photos' : (isEs ? '/es/photos' : '/photos');
                const imgSrc = resolveUrl(ph.imageUrl);
                return `
                <article class="blog-preview-card">
                  <div class="blog-preview-thumb">
                    <img src="${imgSrc}" alt="${title || 'Photographie'}" loading="lazy" decoding="async" width="380" height="215" onerror="this.onerror=null; this.src='/tourbiere.jpg';">
                    <span class="blog-preview-category">${cat}</span>
                  </div>
                  <div class="blog-preview-body">
                    <time class="blog-preview-date">${ph.date || ''} ${ph.location ? '· ' + ph.location : ''}</time>
                    <h3 class="blog-preview-title">${title}</h3>
                    <p class="blog-preview-excerpt">${desc}</p>
                    <div class="blog-preview-footer">
                      <a href="${photoLink}" class="blog-preview-link" aria-label="${viewTxt}: ${title}">${viewTxt}</a>
                    </div>
                  </div>
                </article>
              `;
              }).join('');

              if (window.location.hash && typeof window.__wg_scrollToHash === 'function') {
                setTimeout(() => window.__wg_scrollToHash(window.location.hash, false), 50);
              }
            })
            .catch(err => { if (DEBUG) console.warn('Photos preview load:', err); });
        }
      }

      function loadBlogFeed() {
        if (blogTrack) {
          fetch('/data/blog.json')
            .then(res => res.json())
            .then(posts => {
              if (!posts || posts.length === 0) return;
              posts.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
              blogTrack.innerHTML = posts.map(p => {
                const title = isEn ? (p.title_en || p.title) : (isEs ? (p.title_es || p.title) : p.title);
                const summary = isEn ? (p.summary_en || p.summary || (p.content_en || p.content || '').substring(0, 120) + '...') :
                                (isEs ? (p.summary_es || p.summary || (p.content_es || p.content || '').substring(0, 120) + '...') :
                                (p.summary || (p.content || '').substring(0, 120) + '...'));
                const cat = isEn ? (p.category_en || p.category || 'News') : (isEs ? (p.category_es || p.category || 'Actualidad') : (p.category || 'Actualité'));
                const byTxt = isEn ? 'By' : (isEs ? 'Por' : 'Par');
                const readTxt = isEn ? 'Read full article ↗' : (isEs ? 'Leer artículo completo ↗' : 'Lire l\'article complet ↗');
                const targetLink = p.externalUrl ? p.externalUrl : (isEn ? `/en/blog#${p.slug || p.id}` : (isEs ? `/es/blog#${p.slug || p.id}` : `/blog#${p.slug || p.id}`));
                const imgSrc = resolveUrl(p.coverImage || 'tourbiere-thumb.webp');
                return `
                <article class="blog-preview-card ${p.category === 'Preuve CCE' || p.category === 'Spécial' ? 'special-card' : ''}">
                  <div class="blog-preview-thumb">
                    <img src="${imgSrc}" alt="${title || 'Article'}" loading="lazy" decoding="async" width="380" height="215" onerror="this.onerror=null; this.src='/tourbiere.jpg';">
                    <span class="blog-preview-category ${p.category === 'Preuve CCE' || p.category === 'Spécial' ? 'special' : ''}">${cat}</span>
                  </div>
                  <div class="blog-preview-body">
                    <time class="blog-preview-date">${p.date} · ${byTxt} ${p.author || 'William Guindon'}</time>
                    <h3 class="blog-preview-title">${title}</h3>
                    <p class="blog-preview-excerpt">${summary}</p>
                    <div class="blog-preview-footer">
                      <a href="${targetLink}" class="blog-preview-link" aria-label="${readTxt}: ${title}">${readTxt}</a>
                    </div>
                  </div>
                </article>
              `;
              }).join('');

              if (window.location.hash && typeof window.__wg_scrollToHash === 'function') {
                setTimeout(() => window.__wg_scrollToHash(window.location.hash, false), 50);
              }
            })
            .catch(err => { if (DEBUG) console.warn('Blog preview load:', err); });
        }
      }

      loadBlogFeed();

      const btnBlogTab = document.getElementById('btn-tab-blog-posts');
      const btnPhotosTab = document.getElementById('btn-tab-blog-photos');
      if (btnBlogTab) btnBlogTab.addEventListener('click', () => window.switchHomeTab('blog'));
      if (btnPhotosTab) btnPhotosTab.addEventListener('click', () => window.switchHomeTab('photos'));

      window.switchHomeTab = function(tab) {
        const btnBlog = document.getElementById('btn-tab-blog-posts');
        const btnPhotos = document.getElementById('btn-tab-blog-photos');
        const carouselBlog = document.getElementById('home-blog-carousel');
        const carouselPhotos = document.getElementById('home-photos-carousel');

        if (tab === 'blog') {
          if (btnBlog) btnBlog.classList.add('active');
          if (btnPhotos) btnPhotos.classList.remove('active');
          if (carouselBlog) carouselBlog.style.display = 'block';
          if (carouselPhotos) carouselPhotos.style.display = 'none';
        } else {
          if (btnPhotos) btnPhotos.classList.add('active');
          if (btnBlog) btnBlog.classList.remove('active');
          if (carouselPhotos) carouselPhotos.style.display = 'block';
          if (carouselBlog) carouselBlog.style.display = 'none';
          loadPhotosIfEmpty();
        }
      };

      // Contrôles de navigation fléchés
      const btnPrevFeed = document.querySelector('.js-home-feed-prev');
      const btnNextFeed = document.querySelector('.js-home-feed-next');

      function getActiveTrack() {
        const carouselPhotos = document.getElementById('home-photos-carousel');
        if (carouselPhotos && carouselPhotos.style.display !== 'none') {
          return photosTrack;
        }
        return blogTrack;
      }

      if (btnPrevFeed) {
        btnPrevFeed.addEventListener('click', () => {
          const track = getActiveTrack();
          if (track) {
            const scrollAmount = track.clientWidth * 0.9;
            track.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
          }
        });
      }

      if (btnNextFeed) {
        btnNextFeed.addEventListener('click', () => {
          const track = getActiveTrack();
          if (track) {
            const scrollAmount = track.clientWidth * 0.9;
            track.scrollBy({ left: scrollAmount, behavior: 'smooth' });
          }
        });
      }
    }

    // 6. Lecteur Audio Biographie Synchronisé (Karaoké Citoyen)
    const btnAudioRead = document.getElementById('btn-audio-read');
    if (btnAudioRead) {
      let audio = null;
      let cues = null;
      let floatingPlayer = null;
      let playPauseBtn = null;
      let timerEl = null;
      let currentActiveCueEl = null;

      function formatTime(seconds) {
        const m = Math.floor(seconds / 60);
        const s = Math.floor(seconds % 60);
        return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
      }

      function createFloatingPlayer() {
        if (floatingPlayer) return floatingPlayer;
        floatingPlayer = document.createElement('div');
        floatingPlayer.id = 'bio-floating-player';
        floatingPlayer.className = 'bio-floating-player';
        floatingPlayer.setAttribute('role', 'region');
        floatingPlayer.setAttribute('aria-label', 'Lecteur audio biographique');

        floatingPlayer.innerHTML = `
          <button type="button" class="bio-player-btn-circle" id="bio-audio-rewind" aria-label="Reculer de 10 secondes"><svg class="wg-inline-icon wg-icon" data-wg-icon="undo" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg> 10s</button>
          <button type="button" class="bio-player-btn-circle bio-player-btn-main" id="bio-audio-play-pause" aria-label="Pause"><svg class="wg-inline-icon wg-icon" data-wg-icon="pause" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect width="4" height="16" x="6" y="4"/><rect width="4" height="16" x="14" y="4"/></svg></button>
          <button type="button" class="bio-player-btn-circle" id="bio-audio-forward" aria-label="Avancer de 10 secondes">10s <svg class="wg-inline-icon wg-icon" data-wg-icon="refresh" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg></button>
          <div class="bio-player-info">
            <span class="bio-player-title"><span class="bio-player-live-dot"></span> Biographie audio</span>
            <span class="bio-player-timer" id="bio-audio-time">00:00 / 06:10</span>
          </div>
          <button type="button" class="bio-player-close" id="bio-audio-close" aria-label="Fermer le lecteur audio"><svg class="wg-inline-icon wg-icon" data-wg-icon="close" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
        `;
        document.body.appendChild(floatingPlayer);

        playPauseBtn = floatingPlayer.querySelector('#bio-audio-play-pause');
        timerEl = floatingPlayer.querySelector('#bio-audio-time');

        floatingPlayer.querySelector('#bio-audio-rewind').addEventListener('click', () => {
          if (audio) audio.currentTime = Math.max(0, audio.currentTime - 10);
        });

        floatingPlayer.querySelector('#bio-audio-forward').addEventListener('click', () => {
          if (audio) audio.currentTime = Math.min(audio.duration || 370, audio.currentTime + 10);
        });

        playPauseBtn.addEventListener('click', () => {
          if (!audio) return;
          if (audio.paused) {
            audio.play().catch(() => {});
          } else {
            audio.pause();
          }
        });

        floatingPlayer.querySelector('#bio-audio-close').addEventListener('click', stopAudioReading);

        return floatingPlayer;
      }

      function highlightCue(time) {
        if (!cues || !cues.length) return;
        const activeCue = cues.find(c => time >= c.start && time < c.end);
        
        if (activeCue) {
          const targetEl = document.querySelector(activeCue.selector);
          if (targetEl && targetEl !== currentActiveCueEl) {
            if (currentActiveCueEl) currentActiveCueEl.classList.remove('active-speech-cue');
            targetEl.classList.add('active-speech-cue');
            currentActiveCueEl = targetEl;
            targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        } else if (currentActiveCueEl) {
          currentActiveCueEl.classList.remove('active-speech-cue');
          currentActiveCueEl = null;
        }
      }

      function stopAudioReading() {
        if (audio) {
          audio.pause();
          audio.currentTime = 0;
        }
        document.body.classList.remove('bio-reading-active');
        if (floatingPlayer) floatingPlayer.classList.remove('visible');
        if (currentActiveCueEl) {
          currentActiveCueEl.classList.remove('active-speech-cue');
          currentActiveCueEl = null;
        }
        btnAudioRead.innerHTML = `
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" class="wg-icon" data-wg-icon="volume" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>
          <span>Écouter la biographie</span>
        `;
      }

      async function startOrToggleAudio() {
        if (!audio) {
          audio = document.createElement('audio');
          audio.src = 'assets/Audio/biographie-complete.mp3';
          audio.preload = 'metadata';
          createFloatingPlayer();
          if (floatingPlayer) {
            const aPlayer = document.createElement('audio-player');
            aPlayer.style.cssText = 'display:block;width:100%;margin-top:6px;';
            const aSkin = document.createElement('audio-skin');
            aSkin.style.cssText = 'display:block;width:100%;border-radius:10px;';
            aSkin.appendChild(audio);
            aPlayer.appendChild(aSkin);
            (floatingPlayer.querySelector('.bio-floating-player-content') || floatingPlayer).appendChild(aPlayer);
          }

          try {
            const res = await fetch('/data/biographie-audio-cues.json');
            const data = await res.json();
            cues = data.cues;
          } catch (_) {
            cues = [];
          }

          audio.addEventListener('play', () => {
            document.body.classList.add('bio-reading-active');
            floatingPlayer.classList.add('visible');
            if (playPauseBtn) (window.WGIcons ? window.WGIcons.setLabel(playPauseBtn, '⏸') : playPauseBtn.textContent = '⏸');
            btnAudioRead.innerHTML = `
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" class="wg-icon" data-wg-icon="pause" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><rect width="4" height="16" x="6" y="4"/><rect width="4" height="16" x="14" y="4"/></svg>
              <span>Pause audio</span>
            `;
          });

          audio.addEventListener('pause', () => {
            if (playPauseBtn) (window.WGIcons ? window.WGIcons.setLabel(playPauseBtn, '▶') : playPauseBtn.textContent = '▶');
            btnAudioRead.innerHTML = `
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" class="wg-icon" data-wg-icon="play" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3"/></svg>
              <span>Reprendre la lecture</span>
            `;
          });

          audio.addEventListener('timeupdate', () => {
            if (timerEl) {
              const cur = formatTime(audio.currentTime);
              const dur = formatTime(audio.duration || 370);
              timerEl.textContent = `${cur} / ${dur}`;
            }
            highlightCue(audio.currentTime);
          });

          audio.addEventListener('ended', stopAudioReading);
        }

        if (audio.paused) {
          audio.play().catch(e => {
            if (DEBUG) console.warn('Audio play error:', e);
          });
        } else {
          audio.pause();
        }
      }

      btnAudioRead.addEventListener('click', (e) => {
        e.preventDefault();
        startOrToggleAudio();
      });
    }

    // 5. Gestionnaire d'onglets pour les flux officiels (Facebook / YouTube / LinkedIn)
    const tabFb = document.getElementById('tab-facebook');
    const tabYt = document.getElementById('tab-youtube');
    const tabLinkedin = document.getElementById('tab-linkedin');
    const panelFb = document.getElementById('social-panel-facebook');
    const panelYt = document.getElementById('social-panel-youtube');
    const panelLinkedin = document.getElementById('social-panel-linkedin');

    function selectSocialTab(target) {
      const elTabFb = document.getElementById('tab-facebook');
      const elTabYt = document.getElementById('tab-youtube');
      const elTabLinkedin = document.getElementById('tab-linkedin');
      const elPanelFb = document.getElementById('social-panel-facebook');
      const elPanelYt = document.getElementById('social-panel-youtube');
      const elPanelLinkedin = document.getElementById('social-panel-linkedin');

      const tabs = [
        { key: 'facebook', tab: elTabFb, panel: elPanelFb },
        { key: 'youtube', tab: elTabYt, panel: elPanelYt },
        { key: 'linkedin', tab: elTabLinkedin, panel: elPanelLinkedin }
      ];

      tabs.forEach(item => {
        if (!item.tab || !item.panel) return;
        if (item.key === target) {
          item.tab.classList.add('active');
          item.tab.setAttribute('aria-selected', 'true');
          item.panel.removeAttribute('hidden');
          item.panel.classList.add('active');
        } else {
          item.tab.classList.remove('active');
          item.tab.setAttribute('aria-selected', 'false');
          item.panel.setAttribute('hidden', '');
          item.panel.classList.remove('active');
        }
      });
    }
    window.selectSocialTab = selectSocialTab;

    if (tabFb) tabFb.addEventListener('click', () => selectSocialTab('facebook'));
    if (tabYt) tabYt.addEventListener('click', () => selectSocialTab('youtube'));
    if (tabLinkedin) tabLinkedin.addEventListener('click', () => selectSocialTab('linkedin'));

    // 6. Gestionnaire de consentement 2-clics pour le fil Facebook (sessionStorage uniquement, zéro traceur sans clic)
    const btnLoadFb = document.getElementById('btn-load-fb-embed');

    function loadFacebookEmbed() {
      const container = document.getElementById('fb-embed-container');
      if (!container) return;
      try {
        sessionStorage.setItem('wg_fb_consent', 'granted');
      } catch (e) {}
      container.innerHTML = `
        <iframe src="https://www.facebook.com/plugins/page.php?href=https%3A%2F%2Fwww.facebook.com%2Fwilliamguindon.officiel&amp;tabs=timeline&amp;width=500&amp;height=580&amp;small_header=false&amp;adapt_container_width=true&amp;hide_cover=false&amp;show_facepile=true" 
                width="500" 
                height="580" 
                style="border:none;overflow:hidden;width:100%;max-width:500px;min-height:580px;border-radius:8px;display:block;" 
                scrolling="yes" 
                allowfullscreen="true" 
                allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                loading="eager"
                credentialless="true"
                referrerpolicy="no-referrer"
                sandbox="allow-scripts allow-same-origin allow-presentation"
                title="Fil d'actualité officiel de William Guindon sur Facebook">
        </iframe>`;
    }
    window.loadFacebookEmbed = loadFacebookEmbed;

    if (btnLoadFb) {
      btnLoadFb.addEventListener('click', loadFacebookEmbed);
    }

    // 6b. Gestionnaire de consentement 2-clics pour le Reel d'alerte hero (sessionStorage uniquement)
    const btnLoadHeroReel = document.getElementById('btn-load-hero-reel');
    function loadHeroReel() {
      const container = document.getElementById('hero-reel-container');
      if (!container) return;
      try {
        sessionStorage.setItem('wg_fb_consent', 'granted');
      } catch (e) {}
      container.style.background = '#000000';
      container.style.backgroundImage = 'none';
      container.style.backgroundColor = '#000000';
      container.style.padding = '0';
      container.style.cursor = 'default';
      container.style.boxShadow = '0 10px 30px rgba(0,0,0,0.85)';
      container.style.border = '2px solid rgba(0,0,0,0.85)';
      container.removeAttribute('role');
      container.removeAttribute('tabindex');
      container.removeAttribute('aria-label');
      container.removeAttribute('onclick');
      container.removeAttribute('onkeydown');
      container.innerHTML = `
        <iframe 
          src="https://www.facebook.com/plugins/video.php?height=476&amp;href=https%3A%2F%2Fwww.facebook.com%2Freel%2F1796254438299162%2F&amp;show_text=false&amp;width=267&amp;t=0" 
          width="267" 
          height="476" 
          style="border:none;overflow:hidden;width:100%;height:100%;max-width:100%;border-radius:12px;display:block;background:#000000;" 
          scrolling="no" 
          frameborder="0" 
          allowfullscreen="true" 
          allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share" 
          loading="eager"
          title="Réponse vidéo de William Guindon (Facebook Reel)">
        </iframe>`;
    }
    window.loadHeroReel = loadHeroReel;

    if (btnLoadHeroReel) {
      btnLoadHeroReel.addEventListener('click', loadHeroReel);
    }

    // 6c. Gestionnaire de consentement 2-clics pour le fil YouTube (sessionStorage uniquement, zéro traceur sans clic)
    const btnLoadYt = document.getElementById('btn-load-yt-embed');
    function loadYouTubeEmbed() {
      const container = document.getElementById('yt-embed-container');
      if (!container) return;
      try {
        sessionStorage.setItem('wg_yt_consent', 'granted');
      } catch (e) {}
      container.innerHTML = `
        <div style="width: 100%; display: flex; flex-direction: column; align-items: stretch;">
          <div class="youtube-player-wrap" style="position: relative; aspect-ratio: 16/9; min-height: 240px; width: 100%; background: #000; border-radius: 8px; overflow: hidden;">
            <iframe src="https://www.youtube-nocookie.com/embed/videoseries?list=UUwyMQWt9CHN12kkWmzIiogw&amp;autoplay=1"
                    title="Dernière vidéo officielle — Chaîne YouTube William Guindon"
                    width="560"
                    height="315"
                    style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: none;"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowfullscreen
                    credentialless="true"
                    referrerpolicy="no-referrer"
                    sandbox="allow-scripts allow-same-origin allow-presentation"
                    loading="eager">
            </iframe>
          </div>
          <div class="yt-info-card" style="width: 100%; margin-top: 14px; text-align: left;">
            <div class="yt-info-title">Prises de parole citoyennes &amp; entrevues</div>
            <p class="yt-info-text">Retrouvez les vidéos documentaires, prises de parole publiques et entrevues consacrées au dossier SEM-26-003 et à la préservation de la Grande Tourbière de Blainville.</p>
            <div class="yt-quick-links">
              <a href="https://youtube.com/shorts/WbJj7S6M4Ic?si=mNZ8IlDWraSfEVkX" target="_blank" rel="noopener noreferrer" class="yt-quick-item" style="border-left: 3px solid #dc2626;">
                <span class="yt-quick-title" style="font-weight: 700; color: #dc2626;"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block; vertical-align:text-bottom; margin-right:4px;" class="wg-icon" data-wg-icon="video-call" focusable="false"><path d="m22 8-6 4 6 4V8Z"/><rect width="14" height="12" x="2" y="6" rx="2"/></svg>Déclaration aux journalistes (Short)</span>
                <span class="yt-quick-arrow" aria-hidden="true"><svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="external-link" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></span>
              </a>
              <a href="https://www.youtube.com/watch?v=lC7uBOXQsQs&amp;t=30s" target="_blank" rel="noopener noreferrer" class="yt-quick-item">
                <span class="yt-quick-title">Entrevue TVBL — Dossier Stablex</span>
                <span class="yt-quick-arrow" aria-hidden="true"><svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="external-link" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></span>
              </a>
              <a href="https://www.youtube.com/watch?v=jegYlVFOW2Y&amp;t=6s" target="_blank" rel="noopener noreferrer" class="yt-quick-item">
                <span class="yt-quick-title">Conseil de Blainville — Période de questions</span>
                <span class="yt-quick-arrow" aria-hidden="true"><svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="external-link" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></span>
              </a>
              <a href="https://www.youtube.com/playlist?list=PLfwkPEn8BO1s" target="_blank" rel="noopener noreferrer" class="yt-quick-item">
                <span class="yt-quick-title">Conseil de Blainville — Playlist complète</span>
                <span class="yt-quick-arrow" aria-hidden="true"><svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="external-link" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></span>
              </a>
            </div>
          </div>
        </div>`;
    }
    window.loadYouTubeEmbed = loadYouTubeEmbed;

    if (btnLoadYt) {
      btnLoadYt.addEventListener('click', loadYouTubeEmbed);
    }

    // 7. Carte interactive SIG locale (Leaflet v1.9.4 + /data/sem-26-003-carte.geojson, chargement automatique au défilement + plein écran)
    const mapFacade = document.getElementById('map-facade');
    const mapPlaceholder = document.getElementById('map-placeholder');
    const btnLoadMap = document.getElementById('btn-load-map');

    if (mapFacade && mapPlaceholder) {
      function ensureLeafletAssets() {
        return new Promise((resolve, reject) => {
          if (window.L && typeof window.L.map === 'function') return resolve(window.L);
          if (!document.getElementById('wg-leaflet-css')) {
            const link = document.createElement('link');
            link.id = 'wg-leaflet-css';
            link.rel = 'stylesheet';
            link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
            link.crossOrigin = '';
            document.head.appendChild(link);
          }
          if (!document.getElementById('wg-leaflet-custom-css')) {
            const st = document.createElement('style');
            st.id = 'wg-leaflet-custom-css';
            st.textContent = `
              .wg-map-stage { position: relative; width: 100%; height: 100%; min-height: 480px; background: #0b1410; }
              .wg-map-stage.wg-map-fullscreen { position: fixed !important; inset: 0 !important; z-index: 99999 !important; width: 100vw !important; height: 100dvh !important; border-radius: 0 !important; }
              .wg-map-canvas { width: 100%; height: 100%; min-height: 480px; z-index: 1; }
              .wg-map-dark .leaflet-tile-pane { filter: invert(92%) hue-rotate(180deg) brightness(95%) contrast(92%) saturate(85%); }
              .wg-map-dark .leaflet-control-attribution { background: rgba(11, 15, 12, 0.78) !important; color: #9eb3a5 !important; }
              .wg-map-dark .leaflet-control-attribution a { color: #4ade80 !important; }
              .wg-map-toolbar { position: absolute; top: 12px; left: 54px; right: 12px; z-index: 450; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; pointer-events: none; }
              .wg-map-toolbar > * { pointer-events: auto; }
              .wg-map-pill { cursor: pointer; font-size: 12px; font-weight: 700; padding: 6px 11px; border-radius: 999px; border: 1px solid rgba(34, 197, 94, 0.38); background: rgba(11, 18, 14, 0.86); color: #f0f4f1; backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); box-shadow: 0 4px 14px rgba(0,0,0,0.32); transition: border-color 0.15s ease, transform 0.15s ease; }
              .wg-map-pill:hover { border-color: #22c55e; transform: translateY(-1px); }
              .wg-map-pill.active { background: #059669; border-color: #34d399; color: #ffffff; }
              .wg-map-legend { position: absolute; bottom: 26px; left: 12px; z-index: 450; max-width: min(320px, calc(100% - 24px)); padding: 10px 12px; border-radius: 12px; background: rgba(11, 18, 14, 0.88); color: #f0f4f1; border: 1px solid rgba(255,255,255,0.14); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); font-size: 12px; line-height: 1.4; box-shadow: 0 10px 26px rgba(0,0,0,0.4); }
              .wg-map-legend-title { font-weight: 800; color: #4ade80; margin-bottom: 4px; font-size: 12px; }
              .wg-popup-card { min-width: 210px; max-width: 280px; font-family: system-ui, -apple-system, sans-serif; }
              .wg-popup-badge { display: inline-block; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; padding: 2px 7px; border-radius: 999px; margin-bottom: 6px; color: #fff; }
              .wg-popup-title { font-size: 14px; font-weight: 800; margin: 0 0 6px; color: #0f172a; line-height: 1.3; }
              .wg-popup-desc { font-size: 12.5px; line-height: 1.45; color: #334155; margin: 0; white-space: pre-line; }
            `;
            document.head.appendChild(st);
          }
          const existing = document.getElementById('wg-leaflet-js');
          if (existing) {
            existing.addEventListener('load', () => resolve(window.L));
            existing.addEventListener('error', reject);
            return;
          }
          const script = document.createElement('script');
          script.id = 'wg-leaflet-js';
          script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
          script.crossOrigin = '';
          script.onload = () => (window.L ? resolve(window.L) : reject(new Error('Leaflet missing')));
          script.onerror = reject;
          document.head.appendChild(script);
        });
      }

      function buildPopupDom(props, color) {
        const wrap = document.createElement('div');
        wrap.className = 'wg-popup-card';
        const groupLabel = props.groupe || props.type_felt || props.city || 'SEM-26-003';
        const badge = document.createElement('span');
        badge.className = 'wg-popup-badge';
        badge.style.background = color || '#059669';
        badge.textContent = String(groupLabel);
        const title = document.createElement('h4');
        title.className = 'wg-popup-title';
        title.textContent = String(props.name || props.title || 'Point d’intérêt SEM-26-003');
        wrap.append(badge, title);
        if (props.description) {
          const cleanDesc = String(props.description)
            .replace(/<br\s*\/?>/gi, '\n')
            .replace(/<[^>]+>/g, '')
            .replace(/\n{3,}/g, '\n\n')
            .trim();
          if (cleanDesc) {
            const desc = document.createElement('p');
            desc.className = 'wg-popup-desc';
            desc.textContent = cleanDesc;
            wrap.appendChild(desc);
          }
        } else if (props.street) {
          const addr = document.createElement('p');
          addr.className = 'wg-popup-desc';
          addr.textContent = [props.housenumber, props.street, props.city, props.state].filter(Boolean).join(', ');
          wrap.appendChild(addr);
        }
        return wrap;
      }

      async function loadLocalGeoJsonMap() {
        if (mapFacade.dataset.mapLoaded === '1') return;
        mapFacade.dataset.mapLoaded = '1';

        mapPlaceholder.style.opacity = '0.75';
        mapPlaceholder.style.pointerEvents = 'none';
        if (btnLoadMap) {
          btnLoadMap.innerHTML = '<span>Chargement de la carte SIG locale...</span>';
        }

        try {
          const [L, geoRes] = await Promise.all([
            ensureLeafletAssets(),
            fetch('/data/sem-26-003-carte.geojson', { cache: 'default' })
          ]);
          if (!geoRes.ok) throw new Error('GeoJSON HTTP ' + geoRes.status);
          const geojson = await geoRes.json();

          const stage = document.createElement('div');
          stage.className = 'wg-map-stage wg-map-dark';
          const canvas = document.createElement('div');
          canvas.className = 'wg-map-canvas';
          const toolbar = document.createElement('div');
          toolbar.className = 'wg-map-toolbar';
          stage.append(canvas, toolbar);
          mapFacade.appendChild(stage);
          if (mapPlaceholder) mapPlaceholder.remove();

          const map = L.map(canvas, {
            center: [45.6872, -73.8545],
            zoom: 13,
            scrollWheelZoom: false
          });

          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '© OpenStreetMap (ODbL) · Dossier SEM-26-003'
          }).addTo(map);

          const groupLayers = new Map();
          const allFeatures = Array.isArray(geojson.features) ? geojson.features : [];

          function getColor(feature) {
            const p = feature.properties || {};
            return p.couleur || (p._umap_options && p._umap_options.color) || '#10b981';
          }

          function getGroupName(feature) {
            const p = feature.properties || {};
            return String(p.groupe || p.type_felt || (feature.geometry && feature.geometry.type === 'Point' ? 'Points clés' : 'Zones & tracés'));
          }

          allFeatures.forEach((feature) => {
            const grp = getGroupName(feature);
            if (!groupLayers.has(grp)) groupLayers.set(grp, []);
            groupLayers.get(grp).push(feature);
          });

          const activeGroups = new Set(groupLayers.keys());
          const geoLayer = L.geoJSON(geojson, {
            filter: (feature) => activeGroups.has(getGroupName(feature)),
            style: (feature) => {
              const color = getColor(feature);
              const isPoly = feature.geometry && feature.geometry.type === 'Polygon';
              return {
                color,
                weight: isPoly ? 2.5 : 3.5,
                opacity: 0.95,
                fillColor: color,
                fillOpacity: isPoly ? 0.22 : 0.1
              };
            },
            pointToLayer: (feature, latlng) => {
              const color = getColor(feature);
              return L.circleMarker(latlng, {
                radius: 8,
                fillColor: color,
                color: '#ffffff',
                weight: 2,
                opacity: 1,
                fillOpacity: 0.92
              });
            },
            onEachFeature: (feature, layer) => {
              const props = feature.properties || {};
              const color = getColor(feature);
              if (props.name) {
                layer.bindTooltip(String(props.name), { direction: 'top', opacity: 0.94 });
              }
              layer.bindPopup(() => buildPopupDom(props, color), { maxWidth: 300 });
              layer.on('mouseover', () => {
                if (typeof layer.setStyle === 'function') {
                  layer.setStyle({ weight: 4, fillOpacity: 0.36 });
                }
              });
              layer.on('mouseout', () => geoLayer.resetStyle(layer));
            }
          }).addTo(map);

          function refreshLayer() {
            geoLayer.clearLayers();
            const filtered = allFeatures.filter((f) => activeGroups.has(getGroupName(f)));
            geoLayer.addData({ type: 'FeatureCollection', features: filtered });
          }

          // Couche satellite Copernicus Sentinel-2 superposée par défaut (avec bouton Masquer/Afficher)
          if (!document.getElementById('wg-sat-overlay-style')) {
            const st = document.createElement('style');
            st.id = 'wg-sat-overlay-style';
            st.textContent = '.wg-sat-overlay{filter:brightness(1.45) contrast(1.08) saturate(1.12);}';
            document.head.appendChild(st);
          }
          const satBounds = [
            [45.670084, -73.88134],
            [45.712173, -73.8115699]
          ];
          const satOverlay = L.imageOverlay('/blainville_latest.png', satBounds, {
            opacity: 1.0,
            interactive: false,
            className: 'wg-sat-overlay'
          }).addTo(map);
          let satVisible = true;
          let pointsVisible = true;

          // Toolbar controls: Center Blainville + Satellite toggle + Points toggle + Fullscreen
          const btnCenter = document.createElement('button');
          btnCenter.type = 'button';
          btnCenter.className = 'wg-map-pill';
          btnCenter.textContent = 'Centrer · Blainville';
          btnCenter.onclick = () => map.setView([45.6872, -73.8545], 13, { animate: true });
          toolbar.appendChild(btnCenter);

          const btnSat = document.createElement('button');
          btnSat.type = 'button';
          btnSat.className = 'wg-map-pill active';
          btnSat.setAttribute('aria-pressed', 'true');
          btnSat.textContent = 'Masquer satellite';
          btnSat.onclick = () => {
            satVisible = !satVisible;
            if (satVisible) {
              satOverlay.addTo(map);
            } else {
              map.removeLayer(satOverlay);
            }
            btnSat.classList.toggle('active', satVisible);
            btnSat.setAttribute('aria-pressed', satVisible ? 'true' : 'false');
            btnSat.textContent = satVisible ? 'Masquer satellite' : 'Afficher satellite';
          };
          toolbar.appendChild(btnSat);

          const btnPoints = document.createElement('button');
          btnPoints.type = 'button';
          btnPoints.className = 'wg-map-pill active';
          btnPoints.setAttribute('aria-pressed', 'true');
          btnPoints.textContent = 'Masquer points';
          btnPoints.onclick = () => {
            pointsVisible = !pointsVisible;
            if (pointsVisible) {
              geoLayer.addTo(map);
            } else {
              map.removeLayer(geoLayer);
            }
            btnPoints.classList.toggle('active', pointsVisible);
            btnPoints.setAttribute('aria-pressed', pointsVisible ? 'true' : 'false');
            btnPoints.textContent = pointsVisible ? 'Masquer points' : 'Afficher points';
          };
          toolbar.appendChild(btnPoints);

          const btnFs = document.createElement('button');
          btnFs.type = 'button';
          btnFs.className = 'wg-map-pill';
          btnFs.textContent = 'Plein écran';
          function syncFsLabel() {
            const isFs = Boolean(document.fullscreenElement === stage || stage.classList.contains('wg-map-fullscreen'));
            btnFs.classList.toggle('active', isFs);
            btnFs.textContent = isFs ? 'Quitter plein écran' : 'Plein écran';
            setTimeout(() => map.invalidateSize(), 120);
          }
          btnFs.onclick = async () => {
            if (document.fullscreenElement === stage) {
              try { await document.exitFullscreen(); } catch (_) {}
              stage.classList.remove('wg-map-fullscreen');
              syncFsLabel();
              return;
            }
            if (stage.classList.contains('wg-map-fullscreen')) {
              stage.classList.remove('wg-map-fullscreen');
              syncFsLabel();
              return;
            }
            if (typeof stage.requestFullscreen === 'function') {
              try {
                await stage.requestFullscreen();
                syncFsLabel();
                return;
              } catch (_) {}
            }
            stage.classList.add('wg-map-fullscreen');
            syncFsLabel();
          };
          document.addEventListener('fullscreenchange', syncFsLabel);
          toolbar.appendChild(btnFs);

          setTimeout(() => map.invalidateSize(), 120);
        } catch (_) {}
      }

      if ('IntersectionObserver' in window) {
        const mapObserver = new IntersectionObserver((entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            mapObserver.disconnect();
            loadLocalGeoJsonMap();
          }
        }, { rootMargin: '400px 0px' });
        mapObserver.observe(mapFacade);
      } else {
        loadLocalGeoJsonMap();
      }

      mapPlaceholder.addEventListener('click', loadLocalGeoJsonMap);
      if (btnLoadMap) {
        btnLoadMap.addEventListener('click', (e) => {
          e.stopPropagation();
          loadLocalGeoJsonMap();
        });
      }
      mapPlaceholder.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          loadLocalGeoJsonMap();
        }
      });
    }



    // 7. Actualisation automatique de la capture satellite en direct
    const satImg = document.getElementById('satellite-live-img');
    const satLabel = document.getElementById('satellite-live-label');
    if (satImg) {
      fetch('/meta.json?_t=' + Date.now())
        .then(res => res.json())
        .then(meta => {
          satImg.src = '/blainville_latest.png?_t=' + Date.now();
          if (meta.updated_at && satLabel) {
            (window.WGIcons ? window.WGIcons.setLabel(satLabel, 'Capture Sentinel-2 · ' + meta.updated_at) : satLabel.textContent = 'Capture Sentinel-2 · ' + meta.updated_at);
          }
        })
        .catch(() => {});
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHomePage);
  } else {
    initHomePage();
  }
})();
