(() => {
  'use strict';

  /* =========================================================
     State
     ========================================================= */
  const state = {
    currentPath: '',
    folders: [],
    files: [],
    searchQuery: '',
    azFilter: 'ALL',
    formatFilter: 'all',
    sortBy: 'az',
    showingFavorites: false,
    favorites: JSON.parse(localStorage.getItem('ringhub_favorites') || '[]'),

    // Player state
    queue: [],
    queueIndex: -1,
    currentTrack: null,
    isPlaying: false,
    shuffle: false,
    repeatMode: 'off', // 'off' | 'all' | 'one'
    playbackRate: 1,
    volume: 0.85,
    muted: false,
  };

  /* =========================================================
     DOM References
     ========================================================= */
  const el = {
    logoHome: document.getElementById('logo-home'),
    globalSearch: document.getElementById('global-search'),
    searchClear: document.getElementById('search-clear'),
    btnFavorites: document.getElementById('btn-favorites'),
    favCount: document.getElementById('fav-count'),
    btnAbout: document.getElementById('btn-about'),

    stepBrand: document.getElementById('step-brand'),
    stepModel: document.getElementById('step-model'),
    stepFolder: document.getElementById('step-folder'),
    stepBrandVal: document.getElementById('step-brand-val'),
    stepModelVal: document.getElementById('step-model-val'),
    stepFolderVal: document.getElementById('step-folder-val'),

    breadcrumbs: document.getElementById('breadcrumbs'),
    brandQuickBar: document.getElementById('brand-quick-bar'),
    azBar: document.getElementById('az-bar'),

    loadingOverlay: document.getElementById('loading-overlay'),
    foldersSection: document.getElementById('folders-section'),
    foldersTitle: document.getElementById('folders-title'),
    foldersCount: document.getElementById('folders-count'),
    foldersGrid: document.getElementById('folders-grid'),

    filesSection: document.getElementById('files-section'),
    filesCount: document.getElementById('files-count'),
    filesList: document.getElementById('files-list'),
    btnPlayAll: document.getElementById('btn-play-all'),
    emptyState: document.getElementById('empty-state'),
    btnResetFilters: document.getElementById('btn-reset-filters'),

    // Player
    audio: document.getElementById('audio-element'),
    playerDock: document.getElementById('player-dock'),
    visualizer: document.getElementById('visualizer-canvas'),
    playerTitle: document.getElementById('player-title'),
    playerSubtitle: document.getElementById('player-subtitle'),
    playerFav: document.getElementById('player-fav'),
    btnPlay: document.getElementById('btn-play'),
    btnPrev: document.getElementById('btn-prev'),
    btnNext: document.getElementById('btn-next'),
    btnShuffle: document.getElementById('btn-shuffle'),
    btnRepeat: document.getElementById('btn-repeat'),
    repeatBadge: document.getElementById('repeat-badge'),
    timeCurrent: document.getElementById('time-current'),
    timeDuration: document.getElementById('time-duration'),
    seekbar: document.getElementById('custom-seekbar'),
    seekFill: document.getElementById('seek-fill'),
    seekThumb: document.getElementById('seek-thumb'),
    seekTooltip: document.getElementById('seek-tooltip'),
    btnMute: document.getElementById('btn-mute'),
    customVolume: document.getElementById('custom-volume'),
    volFill: document.getElementById('vol-fill'),
    btnQueue: document.getElementById('btn-queue'),
    queueDrawer: document.getElementById('queue-drawer'),
    queueClose: document.getElementById('queue-close'),
    queueList: document.getElementById('queue-list'),
    btnDownload: document.getElementById('btn-download'),
    btnFullscreen: document.getElementById('btn-fullscreen'),
    playerArt: document.getElementById('player-art'),
    playerCoverImg: document.getElementById('player-cover-img'),
    artBars: document.getElementById('art-bars'),
    playerMetaTrigger: document.getElementById('player-meta-trigger'),

    // Fullscreen player
    fsPlayer: document.getElementById('fullscreen-player'),
    fsBackdrop: document.getElementById('fs-backdrop'),
    fsVisualizer: document.getElementById('fs-visualizer'),
    fsHandle: document.getElementById('fs-handle'),
    fsClose: document.getElementById('fs-close'),
    fsQueueBtn: document.getElementById('fs-queue-btn'),
    fsCoverImg: document.getElementById('fs-cover-img'),
    fsArtFallback: document.getElementById('fs-art-fallback'),
    fsTitle: document.getElementById('fs-title'),
    fsSubtitle: document.getElementById('fs-subtitle'),
    fsFav: document.getElementById('fs-fav'),
    fsDownload: document.getElementById('fs-download'),
    fsSeekbar: document.getElementById('fs-seekbar'),
    fsSeekFill: document.getElementById('fs-seek-fill'),
    fsSeekThumb: document.getElementById('fs-seek-thumb'),
    fsTimeCurrent: document.getElementById('fs-time-current'),
    fsTimeDuration: document.getElementById('fs-time-duration'),
    fsShuffle: document.getElementById('fs-shuffle'),
    fsPrev: document.getElementById('fs-prev'),
    fsPlay: document.getElementById('fs-play'),
    fsNext: document.getElementById('fs-next'),
    fsRepeat: document.getElementById('fs-repeat'),
    fsRepeatBadge: document.getElementById('fs-repeat-badge'),
    fsVolume: document.getElementById('fs-volume'),
    fsVolFill: document.getElementById('fs-vol-fill'),
  };

  const SVG_ICONS = {
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>',
    success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18V5l12-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="16" r="3"></circle></svg>',
    warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>',
    error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>',
    folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>',
    music: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="16" r="3"></circle></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect><line x1="12" y1="18" x2="12.01" y2="18"></line></svg>',
  };

  /* =========================================================
     Custom RingHub Alert & Toast System (Zero native popups)
     ========================================================= */
  const RingAlert = {
    toast(type = 'info', title = '', message = '') {
      const container = document.getElementById('ring-toast-container');
      const toast = document.createElement('div');
      toast.className = `ring-toast ${type}`;
      toast.innerHTML = `
        <div class="toast-icon">${SVG_ICONS[type] || SVG_ICONS.info}</div>
        <div class="toast-body">
          <div class="toast-title">${escapeHtml(title)}</div>
          <div class="toast-msg">${escapeHtml(message)}</div>
        </div>
        <button class="toast-close" aria-label="Zamknij">&times;</button>
        <div class="toast-progress"></div>
      `;
      const close = () => {
        toast.classList.add('toast-exit');
        setTimeout(() => toast.remove(), 280);
      };
      toast.querySelector('.toast-close').addEventListener('click', close);
      container.appendChild(toast);
      setTimeout(close, 4100);
    },

    modal({ iconSvg = SVG_ICONS.info, title = 'RingHub', message = '', confirmText = 'OK', cancelText = null }) {
      return new Promise((resolve) => {
        const backdrop = document.getElementById('ring-modal-backdrop');
        const iconEl = document.getElementById('ring-modal-icon');
        const titleEl = document.getElementById('ring-modal-title');
        const msgEl = document.getElementById('ring-modal-message');
        const btnConfirm = document.getElementById('ring-modal-confirm');
        const btnCancel = document.getElementById('ring-modal-cancel');

        iconEl.innerHTML = iconSvg;
        titleEl.textContent = title;
        msgEl.textContent = message;
        btnConfirm.textContent = confirmText;

        if (cancelText) {
          btnCancel.hidden = false;
          btnCancel.textContent = cancelText;
        } else {
          btnCancel.hidden = true;
        }

        backdrop.hidden = false;

        const cleanup = (result) => {
          backdrop.hidden = true;
          btnConfirm.removeEventListener('click', onConfirm);
          btnCancel.removeEventListener('click', onCancel);
          backdrop.removeEventListener('click', onBackdrop);
          resolve(result);
        };
        const onConfirm = () => cleanup(true);
        const onCancel = () => cleanup(false);
        const onBackdrop = (e) => {
          if (e.target === backdrop) cleanup(false);
        };

        btnConfirm.addEventListener('click', onConfirm);
        btnCancel.addEventListener('click', onCancel);
        backdrop.addEventListener('click', onBackdrop);
      });
    },
  };

  /* =========================================================
     Helpers
     ========================================================= */
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }

  function audioUrl(relPath, download = false) {
    return `/api/audio?path=${encodeURIComponent(relPath)}${download ? '&download=1' : ''}`;
  }

  function getPathParts(path = state.currentPath) {
    return path ? path.split('/').filter(Boolean) : [];
  }

  function saveFavorites() {
    localStorage.setItem('ringhub_favorites', JSON.stringify(state.favorites));
    el.favCount.textContent = state.favorites.length;
  }

  function isFavorite(trackPath) {
    return state.favorites.some((f) => f.path === trackPath);
  }

  function toggleFavorite(track) {
    const idx = state.favorites.findIndex((f) => f.path === track.path);
    if (idx >= 0) {
      state.favorites.splice(idx, 1);
      RingAlert.toast('info', 'Usunięto z ulubionych', track.name);
    } else {
      state.favorites.push(track);
      RingAlert.toast('success', 'Dodano do ulubionych', track.name);
    }
    saveFavorites();
    updatePlayerFavButton();
    if (state.showingFavorites) {
      renderDirectoryView();
    } else {
      document.querySelectorAll(`.track-row[data-path="${CSS.escape(track.path)}"] .fav-row-btn`).forEach((btn) => {
        btn.classList.toggle('active', isFavorite(track.path));
      });
    }
  }

  /* =========================================================
     Custom Pickers (Animated Popover Selects)
     ========================================================= */
  function initCustomPickers() {
    const pickers = document.querySelectorAll('.custom-picker');

    const closeAll = (except = null) => {
      pickers.forEach((p) => {
        if (p !== except) {
          p.classList.remove('open');
          p.querySelector('.picker-trigger')?.setAttribute('aria-expanded', 'false');
        }
      });
    };

    pickers.forEach((picker) => {
      const trigger = picker.querySelector('.picker-trigger');
      const valueEl = picker.querySelector('.picker-value');
      const options = picker.querySelectorAll('.picker-option');

      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = picker.classList.contains('open');
        closeAll(picker);
        picker.classList.toggle('open', !isOpen);
        trigger.setAttribute('aria-expanded', String(!isOpen));
      });

      options.forEach((opt) => {
        opt.addEventListener('click', (e) => {
          e.stopPropagation();
          options.forEach((o) => o.classList.remove('selected'));
          opt.classList.add('selected');

          const val = opt.dataset.value;
          const labelText = opt.querySelector('span')?.textContent || val;

          if (picker.id === 'picker-speed' || picker.id === 'fs-picker-speed') {
            const rate = parseFloat(val);
            state.playbackRate = rate;
            el.audio.playbackRate = rate;
            const formatted = `${rate.toFixed(rate % 1 === 0 ? 1 : 2).replace(/\.00$/, '.0')}×`;
            document.querySelectorAll('#picker-speed, #fs-picker-speed').forEach((sp) => {
              sp.querySelector('.picker-value').textContent = formatted;
              sp.querySelectorAll('.picker-option').forEach((o) => {
                o.classList.toggle('selected', o.dataset.value === val);
              });
            });
            RingAlert.toast('info', 'Prędkość odtwarzania', `Ustawiono na ${formatted}`);
          } else if (picker.id === 'picker-format') {
            state.formatFilter = val;
            valueEl.textContent = labelText;
            renderDirectoryView();
          } else if (picker.id === 'picker-sort') {
            state.sortBy = val;
            valueEl.textContent = labelText;
            renderDirectoryView();
          }

          closeAll();
        });
      });
    });

    document.addEventListener('click', () => closeAll());
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAll();
    });
  }

  /* =========================================================
     A-Z Filter Bar
     ========================================================= */
  function buildAZBar() {
    const letters = ['ALL', '#', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')];
    el.azBar.innerHTML = '';
    letters.forEach((lt) => {
      const btn = document.createElement('button');
      btn.className = `az-btn ${lt === state.azFilter ? 'active' : ''}`;
      btn.textContent = lt === 'ALL' ? 'Wszystkie' : lt;
      btn.addEventListener('click', () => {
        state.azFilter = lt;
        el.azBar.querySelectorAll('.az-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderDirectoryView();
      });
      el.azBar.appendChild(btn);
    });
  }

  /* =========================================================
     Navigation & Directory Loading
     ========================================================= */
  async function loadPath(relPath) {
    state.showingFavorites = false;
    state.currentPath = relPath;
    state.searchQuery = '';
    el.globalSearch.value = '';
    el.searchClear.hidden = true;

    el.loadingOverlay.hidden = false;
    el.foldersSection.hidden = true;
    el.filesSection.hidden = true;
    el.emptyState.hidden = true;

    try {
      const res = await fetch(`/api/browse?path=${encodeURIComponent(relPath)}`);
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || 'Nie udało się pobrać katalogu');
      }
      state.folders = data.folders || [];
      state.files = data.files || [];
      updateStepperAndBreadcrumbs();
      renderDirectoryView();
    } catch (err) {
      RingAlert.toast('error', 'Błąd ładowania', err.message);
      el.emptyState.hidden = false;
    } finally {
      el.loadingOverlay.hidden = true;
    }
  }

  function updateStepperAndBreadcrumbs() {
    const parts = getPathParts();

    // Update 3-step cards
    el.stepBrand.classList.toggle('active', parts.length === 0);
    el.stepBrand.classList.toggle('done', parts.length > 0);
    el.stepBrandVal.textContent = parts[0] || 'Wszystkie marki';

    el.stepModel.disabled = parts.length < 1;
    el.stepModel.classList.toggle('active', parts.length === 1);
    el.stepModel.classList.toggle('done', parts.length > 1);
    el.stepModelVal.textContent = parts[1] || (parts.length === 1 ? 'Wybierz model' : 'Wybierz markę najpierw');

    el.stepFolder.disabled = parts.length < 2;
    el.stepFolder.classList.toggle('active', parts.length >= 2);
    el.stepFolderVal.textContent =
      parts.length >= 3 ? parts.slice(2).join(' / ') : parts.length === 2 ? 'Główny folder' : 'Wybierz model najpierw';

    // Show A-Z & popular bar only at root
    el.brandQuickBar.hidden = parts.length > 0 || state.showingFavorites;

    // Build Breadcrumbs
    el.breadcrumbs.innerHTML = '';
    const rootCrumb = document.createElement('button');
    rootCrumb.className = `crumb ${parts.length === 0 && !state.showingFavorites ? 'active' : ''}`;
    rootCrumb.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path></svg>
      <span>Marki</span>
    `;
    rootCrumb.addEventListener('click', () => loadPath(''));
    el.breadcrumbs.appendChild(rootCrumb);

    let accum = '';
    parts.forEach((part, idx) => {
      accum = accum ? `${accum}/${part}` : part;
      const target = accum;

      const sep = document.createElement('span');
      sep.className = 'crumb-sep';
      sep.textContent = '›';
      el.breadcrumbs.appendChild(sep);

      const btn = document.createElement('button');
      btn.className = `crumb ${idx === parts.length - 1 ? 'active' : ''}`;
      btn.textContent = part;
      btn.addEventListener('click', () => loadPath(target));
      el.breadcrumbs.appendChild(btn);
    });
  }

  function applySort(list) {
    const copy = [...list];
    if (state.sortBy === 'az') {
      copy.sort((a, b) => a.name.localeCompare(b.name, 'pl', { sensitivity: 'base' }));
    } else if (state.sortBy === 'za') {
      copy.sort((a, b) => b.name.localeCompare(a.name, 'pl', { sensitivity: 'base' }));
    } else if (state.sortBy === 'date') {
      copy.sort((a, b) => (b.modified || '').localeCompare(a.modified || ''));
    }
    return copy;
  }

  function renderDirectoryView() {
    const parts = getPathParts();
    const q = state.searchQuery.trim().toLowerCase();

    let folders = state.showingFavorites ? [] : [...state.folders];
    let files = state.showingFavorites ? [...state.favorites] : [...state.files];

    if (q) {
      folders = folders.filter((f) => f.name.toLowerCase().includes(q));
      files = files.filter((f) => f.name.toLowerCase().includes(q));
    }

    if (parts.length === 0 && !state.showingFavorites && state.azFilter !== 'ALL') {
      if (state.azFilter === '#') {
        folders = folders.filter((f) => !/^[a-z]/i.test(f.name));
      } else {
        folders = folders.filter((f) => f.name.toUpperCase().startsWith(state.azFilter));
      }
    }

    if (state.formatFilter !== 'all') {
      files = files.filter((f) => {
        const ext = (f.ext || '').toLowerCase();
        if (state.formatFilter === 'playable') return f.playable;
        if (state.formatFilter === 'mp3') return ext === 'mp3';
        if (state.formatFilter === 'm4r') return ext === 'm4r' || ext === 'm4a';
        if (state.formatFilter === 'ogg') return ext === 'ogg' || ext === 'opus' || ext === 'oga';
        if (state.formatFilter === 'aac') return ext === 'aac' || ext === 'wav' || ext === 'flac';
        if (state.formatFilter === 'mid') return ext === 'mid' || ext === 'midi';
        return true;
      });
    }

    folders = applySort(folders);
    files = applySort(files);

    // Render Folders
    el.foldersGrid.innerHTML = '';
    if (folders.length > 0) {
      el.foldersSection.hidden = false;
      el.foldersCount.textContent = folders.length;
      el.foldersTitle.textContent =
        parts.length === 0 ? 'Marki telefonów' : parts.length === 1 ? `Modele — ${parts[0]}` : 'Foldery';

      folders.forEach((folder, i) => {
        const card = document.createElement('button');
        card.className = 'folder-card';
        card.style.animationDelay = `${Math.min(i * 18, 360)}ms`;
        const iconHtml =
          parts.length === 0 ? escapeHtml(folder.name.slice(0, 2).toUpperCase()) : SVG_ICONS.folder;
        const subText =
          parts.length === 0 ? 'Kliknij, aby wybrać model' : folder.modified || 'Otwórz folder';
        card.innerHTML = `
          <div class="folder-icon">${iconHtml}</div>
          <div class="folder-meta">
            <div class="folder-name" title="${escapeHtml(folder.name)}">${escapeHtml(folder.name)}</div>
            <div class="folder-sub">${escapeHtml(subText)}</div>
          </div>
        `;
        card.addEventListener('click', () => loadPath(folder.path));
        el.foldersGrid.appendChild(card);
      });
    } else {
      el.foldersSection.hidden = true;
    }

    // Render Files / Ringtones
    el.filesList.innerHTML = '';
    if (files.length > 0) {
      el.filesSection.hidden = false;
      el.filesCount.textContent = files.length;
      el.btnPlayAll.hidden = !files.some((f) => f.playable);

      files.forEach((file, i) => {
        const isCurrent = state.currentTrack && state.currentTrack.path === file.path;
        const row = document.createElement('div');
        row.className = `track-row ${isCurrent && state.isPlaying ? 'playing' : ''}`;
        row.dataset.path = file.path;
        row.style.animationDelay = `${Math.min(i * 16, 320)}ms`;

        row.innerHTML = `
          <button class="track-play-btn" title="${file.playable ? 'Odtwórz' : 'Format archiwalny'}">
            ${
              isCurrent && state.isPlaying
                ? '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"></rect><rect x="14" y="4" width="4" height="16" rx="1"></rect></svg>'
                : '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="6 3 20 12 6 21 6 3"></polygon></svg>'
            }
          </button>
          <div class="track-thumb">${SVG_ICONS.music}</div>
          <div class="track-info">
            <div class="track-name" title="${escapeHtml(file.name)}">${escapeHtml(file.name)}</div>
            <div class="track-details">
              <span class="ext-badge ${file.playable ? '' : 'legacy'}">${escapeHtml(file.ext)}</span>
              ${file.size ? `<span>${escapeHtml(file.size)}</span>` : ''}
              ${file.modified ? `<span>${escapeHtml(file.modified)}</span>` : ''}
            </div>
          </div>
          <div class="track-actions">
            <button class="icon-btn fav-row-btn ${isFavorite(file.path) ? 'active' : ''}" title="Ulubione">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
              </svg>
            </button>
            <button class="icon-btn dl-row-btn" title="Pobierz dzwonek">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line>
              </svg>
            </button>
          </div>
        `;

        row.querySelector('.track-play-btn').addEventListener('click', () => {
          if (isCurrent) {
            togglePlayPause();
          } else {
            playTrackFromList(file, files);
          }
        });
        row.querySelector('.fav-row-btn').addEventListener('click', () => toggleFavorite(file));
        row.querySelector('.dl-row-btn').addEventListener('click', () => downloadTrack(file));
        if (file.playable) {
          const thumbEl = row.querySelector('.track-thumb');
          const img = new Image();
          img.onload = () => {
            thumbEl.innerHTML = '';
            thumbEl.appendChild(img);
          };
          img.src = `/api/cover?path=${encodeURIComponent(file.path)}`;
        }
        el.filesList.appendChild(row);
      });
    } else {
      el.filesSection.hidden = true;
    }

    el.emptyState.hidden = folders.length > 0 || files.length > 0;
  }

  /* =========================================================
     Audio Player & Web Audio Visualizer
     ========================================================= */
  let audioCtx = null;
  let analyser = null;
  let dataArray = null;

  function ensureVisualizer() {
    if (audioCtx) {
      if (audioCtx.state === 'suspended') audioCtx.resume();
      return;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContext();
      const source = audioCtx.createMediaElementSource(el.audio);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      analyser.connect(audioCtx.destination);
      dataArray = new Uint8Array(analyser.frequencyBinCount);
      drawVisualizer();
    } catch {
      // Fallback if Web Audio API unavailable
    }
  }

  function drawVisualizer() {
    requestAnimationFrame(drawVisualizer);
    const canvas = el.visualizer;
    const ctx = canvas.getContext('2d');
    if (canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) {
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!analyser || !state.isPlaying) return;
    analyser.getByteFrequencyData(dataArray);
    const bars = dataArray.length;
    const barW = canvas.width / bars;

    for (let i = 0; i < bars; i++) {
      const v = dataArray[i] / 255;
      const h = v * canvas.height * 0.85;
      const grad = ctx.createLinearGradient(0, canvas.height, 0, canvas.height - h);
      grad.addColorStop(0, '#7c5cff');
      grad.addColorStop(1, '#00e5ff');
      ctx.fillStyle = grad;
      ctx.fillRect(i * barW + 2, canvas.height - h, Math.max(barW - 4, 2), h);
    }

    if (el.fsPlayer.classList.contains('open')) {
      const fCanvas = el.fsVisualizer;
      const fCtx = fCanvas.getContext('2d');
      if (fCanvas.width !== fCanvas.clientWidth || fCanvas.height !== fCanvas.clientHeight) {
        fCanvas.width = fCanvas.clientWidth;
        fCanvas.height = fCanvas.clientHeight;
      }
      fCtx.clearRect(0, 0, fCanvas.width, fCanvas.height);
      const fBarW = fCanvas.width / bars;
      for (let i = 0; i < bars; i++) {
        const v = dataArray[i] / 255;
        const h = v * fCanvas.height * 0.45;
        const grad = fCtx.createLinearGradient(0, fCanvas.height, 0, fCanvas.height - h);
        grad.addColorStop(0, '#7c5cff');
        grad.addColorStop(1, '#00e5ff');
        fCtx.fillStyle = grad;
        fCtx.fillRect(i * fBarW + 3, fCanvas.height - h, Math.max(fBarW - 6, 3), h);
      }
    }
  }

  async function playTrackFromList(track, list) {
    if (!track.playable) {
      const ok = await RingAlert.modal({
        iconSvg: SVG_ICONS.music,
        title: `Format archiwalny (.${track.ext})`,
        message: `Przeglądarka nie obsługuje bezpośredniego odtwarzania plików .${track.ext}. Czy chcesz pobrać ten dzwonek na dysk?`,
        confirmText: 'Pobierz plik',
        cancelText: 'Anuluj',
      });
      if (ok) downloadTrack(track);
      return;
    }

    const playableList = list.filter((f) => f.playable);
    state.queue = playableList;
    state.queueIndex = playableList.findIndex((f) => f.path === track.path);
    loadAndPlayTrack(track);
    renderQueue();
  }

  function updateTrackCover(track) {
    const coverSrc = `/api/cover?path=${encodeURIComponent(track.path)}`;
    const setFallback = () => {
      el.playerCoverImg.hidden = true;
      el.artBars.hidden = false;
      el.fsCoverImg.hidden = true;
      el.fsArtFallback.hidden = false;
      el.fsBackdrop.style.backgroundImage = '';
    };

    setFallback();
    const probe = new Image();
    probe.onload = () => {
      if (!state.currentTrack || state.currentTrack.path !== track.path) return;
      el.playerCoverImg.src = coverSrc;
      el.playerCoverImg.hidden = false;
      el.artBars.hidden = true;

      el.fsCoverImg.src = coverSrc;
      el.fsCoverImg.hidden = false;
      el.fsArtFallback.hidden = true;
      el.fsBackdrop.style.backgroundImage = `url("${coverSrc}")`;
    };
    probe.onerror = setFallback;
    probe.src = coverSrc;
  }

  function loadAndPlayTrack(track) {
    state.currentTrack = track;
    ensureVisualizer();

    el.audio.src = audioUrl(track.path);
    el.audio.playbackRate = state.playbackRate;
    el.audio.volume = state.muted ? 0 : state.volume;

    const subText = track.path.split('/').slice(0, -1).join(' › ') || 'RingHub';
    el.playerTitle.textContent = track.name;
    el.playerSubtitle.textContent = subText;
    el.fsTitle.textContent = track.name;
    el.fsSubtitle.textContent = subText;

    el.playerFav.disabled = false;
    el.btnDownload.disabled = false;
    el.fsFav.disabled = false;
    el.fsDownload.disabled = false;
    updatePlayerFavButton();
    updateTrackCover(track);

    el.audio.play().catch(() => {
      RingAlert.toast('error', 'Błąd odtwarzania', `Nie udało się odtworzyć pliku ${track.name}`);
    });
  }

  function togglePlayPause() {
    if (!state.currentTrack) {
      RingAlert.toast('info', 'Brak utworu', 'Wybierz najpierw dzwonek z listy.');
      return;
    }
    if (el.audio.paused) {
      ensureVisualizer();
      el.audio.play();
    } else {
      el.audio.pause();
    }
  }

  function playNext() {
    if (state.queue.length === 0) return;
    if (state.shuffle) {
      state.queueIndex = Math.floor(Math.random() * state.queue.length);
    } else if (state.queueIndex < state.queue.length - 1) {
      state.queueIndex += 1;
    } else if (state.repeatMode === 'all') {
      state.queueIndex = 0;
    } else {
      return;
    }
    loadAndPlayTrack(state.queue[state.queueIndex]);
    renderQueue();
  }

  function playPrev() {
    if (state.queue.length === 0) return;
    if (el.audio.currentTime > 3) {
      el.audio.currentTime = 0;
      return;
    }
    state.queueIndex = state.queueIndex > 0 ? state.queueIndex - 1 : state.queue.length - 1;
    loadAndPlayTrack(state.queue[state.queueIndex]);
    renderQueue();
  }

  function downloadTrack(track) {
    const a = document.createElement('a');
    a.href = audioUrl(track.path, true);
    a.download = track.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    RingAlert.toast('success', 'Pobieranie rozpoczęte', track.name);
  }

  function updatePlayerFavButton() {
    if (!state.currentTrack) return;
    const fav = isFavorite(state.currentTrack.path);
    el.playerFav.classList.toggle('active', fav);
    el.fsFav.classList.toggle('active', fav);
  }

  function syncPlayUI() {
    state.isPlaying = !el.audio.paused;
    el.playerDock.classList.toggle('is-playing', state.isPlaying);
    el.fsPlayer.classList.toggle('is-playing', state.isPlaying);
    el.btnPlay.querySelector('.icon-play').hidden = state.isPlaying;
    el.btnPlay.querySelector('.icon-pause').hidden = !state.isPlaying;
    el.fsPlay.querySelector('.icon-play').hidden = state.isPlaying;
    el.fsPlay.querySelector('.icon-pause').hidden = !state.isPlaying;
    renderDirectoryView();
    renderQueue();
  }

  function openFullscreen() {
    el.fsPlayer.classList.add('open');
    el.fsPlayer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeFullscreen() {
    el.fsPlayer.classList.remove('open');
    el.fsPlayer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function renderQueue() {
    el.queueList.innerHTML = '';
    if (state.queue.length === 0) {
      el.queueList.innerHTML = '<div style="padding:18px;text-align:center;color:var(--text-muted);font-size:0.84rem;">Kolejka jest pusta</div>';
      return;
    }
    state.queue.forEach((t, idx) => {
      const item = document.createElement('div');
      item.className = `queue-item ${idx === state.queueIndex ? 'active' : ''}`;
      item.innerHTML = `<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(t.name)}</span><span class="ext-badge">${escapeHtml(t.ext)}</span>`;
      item.addEventListener('click', () => {
        state.queueIndex = idx;
        loadAndPlayTrack(t);
        renderQueue();
      });
      el.queueList.appendChild(item);
    });
  }

  /* =========================================================
     Event Bindings
     ========================================================= */
  function bindEvents() {
    el.logoHome.addEventListener('click', () => loadPath(''));
    el.stepBrand.addEventListener('click', () => loadPath(''));
    el.stepModel.addEventListener('click', () => {
      const parts = getPathParts();
      if (parts[0]) loadPath(parts[0]);
    });

    // Search
    el.globalSearch.addEventListener('input', () => {
      state.searchQuery = el.globalSearch.value;
      el.searchClear.hidden = !state.searchQuery;
      renderDirectoryView();
    });
    el.searchClear.addEventListener('click', () => {
      state.searchQuery = '';
      el.globalSearch.value = '';
      el.searchClear.hidden = true;
      renderDirectoryView();
    });

    // Popular chips
    document.querySelectorAll('.chip-btn').forEach((chip) => {
      chip.addEventListener('click', () => loadPath(chip.dataset.brand));
    });

    // Favorites & About
    el.btnFavorites.addEventListener('click', () => {
      state.showingFavorites = !state.showingFavorites;
      el.btnFavorites.classList.toggle('active', state.showingFavorites);
      updateStepperAndBreadcrumbs();
      renderDirectoryView();
      if (state.showingFavorites) {
        RingAlert.toast('info', 'Ulubione dzwonki', `Wyświetlono ${state.favorites.length} zapisanych utworów.`);
      }
    });

    el.btnAbout.addEventListener('click', () => {
      RingAlert.modal({
        iconSvg: SVG_ICONS.phone,
        title: 'O projekcie RingHub',
        message: 'RingHub gromadzi oryginalne dzwonki, alarmy i powiadomienia z ponad 270 marek telefonów z archiwum 3.onj.me/phonetones/unzipped/. Wybierz markę, model i folder, aby słuchać na żywo lub pobierać.',
        confirmText: 'Zamknij',
      });
    });

    el.btnResetFilters.addEventListener('click', () => {
      state.searchQuery = '';
      state.azFilter = 'ALL';
      state.formatFilter = 'all';
      el.globalSearch.value = '';
      el.searchClear.hidden = true;
      buildAZBar();
      renderDirectoryView();
    });

    el.btnPlayAll.addEventListener('click', () => {
      const first = state.files.find((f) => f.playable);
      if (first) playTrackFromList(first, state.files);
    });

    // Player controls (dock + fullscreen)
    el.btnPlay.addEventListener('click', togglePlayPause);
    el.btnNext.addEventListener('click', playNext);
    el.btnPrev.addEventListener('click', playPrev);
    el.fsPlay.addEventListener('click', togglePlayPause);
    el.fsNext.addEventListener('click', playNext);
    el.fsPrev.addEventListener('click', playPrev);

    el.playerFav.addEventListener('click', () => {
      if (state.currentTrack) toggleFavorite(state.currentTrack);
    });
    el.fsFav.addEventListener('click', () => {
      if (state.currentTrack) toggleFavorite(state.currentTrack);
    });
    el.btnDownload.addEventListener('click', () => {
      if (state.currentTrack) downloadTrack(state.currentTrack);
    });
    el.fsDownload.addEventListener('click', () => {
      if (state.currentTrack) downloadTrack(state.currentTrack);
    });

    const toggleShuffle = () => {
      state.shuffle = !state.shuffle;
      el.btnShuffle.classList.toggle('active', state.shuffle);
      el.fsShuffle.classList.toggle('active', state.shuffle);
      RingAlert.toast('info', 'Tryb losowy', state.shuffle ? 'Włączono odtwarzanie losowe' : 'Wyłączono odtwarzanie losowe');
    };
    el.btnShuffle.addEventListener('click', toggleShuffle);
    el.fsShuffle.addEventListener('click', toggleShuffle);

    const cycleRepeat = () => {
      const modes = ['off', 'all', 'one'];
      state.repeatMode = modes[(modes.indexOf(state.repeatMode) + 1) % modes.length];
      el.btnRepeat.classList.toggle('active', state.repeatMode !== 'off');
      el.fsRepeat.classList.toggle('active', state.repeatMode !== 'off');
      el.repeatBadge.hidden = state.repeatMode !== 'one';
      el.fsRepeatBadge.hidden = state.repeatMode !== 'one';
      const labels = { off: 'Wyłączone', all: 'Powtarzaj kolejkę', one: 'Powtarzaj utwór' };
      RingAlert.toast('info', 'Powtarzanie', labels[state.repeatMode]);
    };
    el.btnRepeat.addEventListener('click', cycleRepeat);
    el.fsRepeat.addEventListener('click', cycleRepeat);

    // Fullscreen player open/close
    el.btnFullscreen.addEventListener('click', openFullscreen);
    el.playerArt.addEventListener('click', openFullscreen);
    el.playerMetaTrigger.addEventListener('click', openFullscreen);
    el.fsClose.addEventListener('click', closeFullscreen);
    el.fsHandle.addEventListener('click', closeFullscreen);
    el.fsQueueBtn.addEventListener('click', () => {
      closeFullscreen();
      el.queueDrawer.classList.add('open');
      el.btnQueue.classList.add('active');
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && el.fsPlayer.classList.contains('open')) {
        closeFullscreen();
      }
    });

    // Audio events
    el.audio.addEventListener('play', syncPlayUI);
    el.audio.addEventListener('pause', syncPlayUI);
    el.audio.addEventListener('ended', () => {
      if (state.repeatMode === 'one') {
        el.audio.currentTime = 0;
        el.audio.play();
      } else {
        playNext();
      }
    });
    el.audio.addEventListener('timeupdate', () => {
      const cur = el.audio.currentTime || 0;
      const dur = el.audio.duration || 0;
      const curStr = formatTime(cur);
      const durStr = formatTime(dur);
      el.timeCurrent.textContent = curStr;
      el.timeDuration.textContent = durStr;
      el.fsTimeCurrent.textContent = curStr;
      el.fsTimeDuration.textContent = durStr;

      const pct = dur > 0 ? (cur / dur) * 100 : 0;
      el.seekFill.style.width = `${pct}%`;
      el.seekThumb.style.left = `${pct}%`;
      el.fsSeekFill.style.width = `${pct}%`;
      el.fsSeekThumb.style.left = `${pct}%`;
    });

    // Custom Seekbar (dock + fullscreen)
    const seekAt = (barEl, clientX) => {
      const rect = barEl.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      if (el.audio.duration) {
        el.audio.currentTime = ratio * el.audio.duration;
      }
    };
    el.seekbar.addEventListener('click', (e) => seekAt(el.seekbar, e.clientX));
    el.fsSeekbar.addEventListener('click', (e) => seekAt(el.fsSeekbar, e.clientX));
    el.seekbar.addEventListener('mousemove', (e) => {
      if (!el.audio.duration) return;
      const rect = el.seekbar.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      el.seekTooltip.hidden = false;
      el.seekTooltip.style.left = `${ratio * 100}%`;
      el.seekTooltip.textContent = formatTime(ratio * el.audio.duration);
    });
    el.seekbar.addEventListener('mouseleave', () => {
      el.seekTooltip.hidden = true;
    });

    // Volume (dock + fullscreen)
    const setVolumeAt = (volEl, clientX) => {
      const rect = volEl.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      state.volume = ratio;
      state.muted = ratio === 0;
      el.audio.volume = ratio;
      el.volFill.style.width = `${ratio * 100}%`;
      el.fsVolFill.style.width = `${ratio * 100}%`;
      el.btnMute.querySelector('.vol-on').hidden = state.muted;
      el.btnMute.querySelector('.vol-off').hidden = !state.muted;
    };
    el.customVolume.addEventListener('click', (e) => setVolumeAt(el.customVolume, e.clientX));
    el.fsVolume.addEventListener('click', (e) => setVolumeAt(el.fsVolume, e.clientX));
    el.btnMute.addEventListener('click', () => {
      state.muted = !state.muted;
      el.audio.volume = state.muted ? 0 : state.volume;
      const w = state.muted ? '0%' : `${state.volume * 100}%`;
      el.volFill.style.width = w;
      el.fsVolFill.style.width = w;
      el.btnMute.querySelector('.vol-on').hidden = state.muted;
      el.btnMute.querySelector('.vol-off').hidden = !state.muted;
    });

    // Queue Drawer
    el.btnQueue.addEventListener('click', () => {
      el.queueDrawer.classList.toggle('open');
      el.btnQueue.classList.toggle('active', el.queueDrawer.classList.contains('open'));
    });
    el.queueClose.addEventListener('click', () => {
      el.queueDrawer.classList.remove('open');
      el.btnQueue.classList.remove('active');
    });
  }

  /* =========================================================
     Bootstrap
     ========================================================= */
  saveFavorites();
  buildAZBar();
  initCustomPickers();
  bindEvents();
  el.volFill.style.width = `${state.volume * 100}%`;
  el.fsVolFill.style.width = `${state.volume * 100}%`;
  loadPath('');
})();
