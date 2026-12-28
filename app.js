/* ============================================================
   INVITATION POUR STEPHY — Interactive Logic
   ============================================================ */

(() => {
  'use strict';

  // -------------------- Configuration --------------------
  const CONFIG = {
    recipientEmail: 'wanguycalvert92@gmail.com',
    formSubmitEndpoint: 'https://formsubmit.co/ajax/wanguycalvert92@gmail.com',
    storageKey: 'stephy_invitation_v1',
    defaultTimes: ['16h00', '17h00', '18h00', '19h00', '20h00', '21h00'],
  };

  // Génère les dates du 29 déc. au 5 janv. avec les bons jours de la semaine
  function buildDateOptions() {
    const now = new Date();
    const baseYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
    const daysShort = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
    const monthsShort = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];

    const dates = [];
    for (let offset = 0; offset < 8; offset++) {
      const d = new Date(baseYear, 11, 29 + offset);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      dates.push({
        iso: `${yyyy}-${mm}-${dd}`,
        day: daysShort[d.getDay()],
        shortLabel: `${d.getDate()} ${monthsShort[d.getMonth()]}`,
        fullLabel: `${daysShort[d.getDay()]} ${d.getDate()} ${monthsShort[d.getMonth()]}`,
      });
    }
    return dates;
  }

  const DATE_OPTIONS = buildDateOptions();

  const VENUES = [
    {
      id: 'snoizz',
      name: 'Snoizz',
      tag: 'Nouveau décor',
      description:
        "Ils ont entièrement refait l'espace et je n'y suis pas encore allé. On pourrait découvrir ça ensemble.",
      isCustom: false,
    },
    {
      id: 'zili',
      name: 'Zili',
      tag: 'Entrée de Nérette',
      description: "A l'entrée de Nérette. J'adore vraiment l'ambiance là-bas.",
      isCustom: false,
    },
    {
      id: 'lectus',
      name: 'Lectus Social Club',
      tag: 'Privé & calme',
      description:
        'Un endroit privé et tranquille, parfait pour discuter posément autour d’un verre.',
      isCustom: false,
    },
    {
      id: 'custom',
      name: 'Ton propre choix',
      tag: 'Au choix',
      description:
        'Si tu as un endroit en tête qui te ferait plaisir, propose-le moi.',
      isCustom: true,
    },
  ];

  // -------------------- State Management --------------------
  function getDefaultState() {
    const selections = {};
    VENUES.forEach((v) => {
      selections[v.id] = {
        selected: false,
        dates: [],
        times: [],
        customName: '',
      };
    });
    return {
      step: 0,
      note: '',
      selections,
      submitted: false,
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(CONFIG.storageKey);
      if (!raw) return getDefaultState();
      const parsed = JSON.parse(raw);
      const base = getDefaultState();
      base.note = typeof parsed.note === 'string' ? parsed.note : '';
      if (parsed.selections) {
        VENUES.forEach((v) => {
          if (parsed.selections[v.id]) {
            base.selections[v.id] = {
              selected: Boolean(parsed.selections[v.id].selected),
              dates: Array.isArray(parsed.selections[v.id].dates) ? parsed.selections[v.id].dates : [],
              times: Array.isArray(parsed.selections[v.id].times) ? parsed.selections[v.id].times : [],
              customName: typeof parsed.selections[v.id].customName === 'string' ? parsed.selections[v.id].customName : '',
            };
          }
        });
      }
      return base;
    } catch {
      return getDefaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(CONFIG.storageKey, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }

  const state = loadState();

  // -------------------- DOM References --------------------
  const screens = [0, 1, 2, 3, 4].map((i) => document.getElementById(`screen-${i}`));
  const backBtn = document.getElementById('back-btn');
  const stepDots = document.getElementById('step-dots');
  const audioEl = document.getElementById('bg-music');
  const audioToggleBtn = document.getElementById('audio-toggle');
  const audioLabel = document.getElementById('audio-label');

  const btnOpen = document.getElementById('btn-open');
  const noteTextarea = document.getElementById('stephy-note');
  const btnSaveNote = document.getElementById('btn-save-note');
  const saveStatus = document.getElementById('save-status');
  const btnToStep2 = document.getElementById('btn-to-step-2');

  const venuesListEl = document.getElementById('venues-list');
  const step2Error = document.getElementById('step2-error');
  const btnToStep3 = document.getElementById('btn-to-step-3');

  const summaryBlocksEl = document.getElementById('summary-blocks');
  const submitError = document.getElementById('submit-error');
  const btnConfirm = document.getElementById('btn-confirm');
  const btnEditChoices = document.getElementById('btn-edit-choices');

  const calSummaryLabel = document.getElementById('calendar-summary-label');
  const btnGcal = document.getElementById('btn-gcal');
  const btnIcs = document.getElementById('btn-ics');
  const btnRestart = document.getElementById('btn-restart');

  // -------------------- Dynamic Greeting (Bonjour / Bonsoir) --------------------
  function applyDynamicGreeting() {
    const hour = new Date().getHours();
    const word = hour >= 5 && hour < 18 ? 'Bonjour' : 'Bonsoir';
    document.querySelectorAll('.greeting-word').forEach((el) => {
      el.textContent = word;
    });
  }

  // -------------------- Audio Controller --------------------
  let audioFadeTimer = null;

  function updateAudioUI(isPlaying) {
    audioToggleBtn.classList.toggle('playing', isPlaying);
    audioLabel.textContent = isPlaying ? 'Son actif' : 'Activer le son';
  }

  function startMusicWithFade() {
    if (!audioEl) return;
    audioEl.volume = 0;
    const playPromise = audioEl.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          updateAudioUI(true);
          clearInterval(audioFadeTimer);
          let vol = 0;
          audioFadeTimer = setInterval(() => {
            vol = Math.min(0.65, vol + 0.05);
            audioEl.volume = vol;
            if (vol >= 0.65) clearInterval(audioFadeTimer);
          }, 80);
        })
        .catch(() => {
          updateAudioUI(false);
        });
    }
  }

  function pauseMusic() {
    if (!audioEl) return;
    clearInterval(audioFadeTimer);
    audioEl.pause();
    updateAudioUI(false);
  }

  audioToggleBtn.addEventListener('click', () => {
    if (audioEl.paused) {
      startMusicWithFade();
    } else {
      pauseMusic();
    }
  });

  // Coupe automatiquement la musique quand elle quitte le lien / change d'app
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pauseMusic();
    }
  });
  window.addEventListener('pagehide', pauseMusic);
  window.addEventListener('blur', () => {
    if (document.hidden) pauseMusic();
  });

  // -------------------- Navigation --------------------
  function goToStep(stepIndex) {
    state.step = stepIndex;
    screens.forEach((sc, idx) => {
      sc.hidden = idx !== stepIndex;
    });

    audioToggleBtn.hidden = false;
    backBtn.hidden = stepIndex === 0 || stepIndex === 4;
    stepDots.hidden = stepIndex === 0 || stepIndex === 4;

    stepDots.querySelectorAll('.dot').forEach((dot) => {
      const n = Number(dot.dataset.dot);
      dot.classList.toggle('active', n === stepIndex);
      dot.classList.toggle('done', n < stepIndex);
    });

    if (stepIndex === 3) {
      renderSummary();
    }
    if (stepIndex === 4) {
      setupCalendarLinks();
      launchConfetti();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  backBtn.addEventListener('click', () => {
    if (state.step > 1 && state.step <= 3) {
      goToStep(state.step - 1);
    } else if (state.step === 1) {
      goToStep(0);
    }
  });

  // -------------------- Step 0: Open Invitation --------------------
  btnOpen.addEventListener('click', () => {
    if (audioEl.paused) startMusicWithFade();
    goToStep(1);
  });

  // -------------------- Step 1: Stephy's Note --------------------
  noteTextarea.value = state.note;
  if (state.note.trim()) {
    saveStatus.textContent = 'Enregistré';
  }

  function persistNote(showFeedback = true) {
    state.note = noteTextarea.value.trim();
    saveState();
    if (showFeedback) {
      saveStatus.textContent = state.note ? 'Mot enregistré' : 'Champ vidé';
      setTimeout(() => {
        if (state.note) saveStatus.textContent = 'Enregistré';
      }, 2200);
    }
  }

  btnSaveNote.addEventListener('click', () => persistNote(true));

  noteTextarea.addEventListener('input', () => {
    state.note = noteTextarea.value;
    saveState();
    saveStatus.textContent = '';
  });

  btnToStep2.addEventListener('click', () => {
    persistNote(false);
    goToStep(2);
  });

  // -------------------- Step 2: Venues + Multi-Date & Multi-Time --------------------
  function renderVenues() {
    venuesListEl.innerHTML = '';

    VENUES.forEach((venue) => {
      const sel = state.selections[venue.id];
      const card = document.createElement('article');
      card.className = `venue-card${sel.selected ? ' selected' : ''}`;
      card.dataset.venueId = venue.id;

      const header = document.createElement('button');
      header.type = 'button';
      header.className = 'venue-header';
      header.setAttribute('aria-expanded', String(sel.selected));
      header.innerHTML = `
        <div class="venue-meta">
          <span class="venue-tag">${venue.tag}</span>
          <h3 class="venue-name">${venue.name}</h3>
          <p class="venue-desc">${venue.description}</p>
        </div>
        <span class="venue-check" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </span>
      `;

      header.addEventListener('click', () => {
        sel.selected = !sel.selected;
        saveState();
        card.classList.toggle('selected', sel.selected);
        header.setAttribute('aria-expanded', String(sel.selected));
        step2Error.hidden = true;
      });

      const picker = document.createElement('div');
      picker.className = 'venue-picker';

      if (venue.isCustom) {
        const customGroup = document.createElement('div');
        customGroup.className = 'picker-group';
        customGroup.innerHTML = `
          <div class="picker-label">
            <span>Nom de l'endroit</span>
          </div>
          <input
            type="text"
            class="text-input squircle-sm custom-venue-input"
            placeholder="Ex : Un rooftop, un café, un resto..."
            maxlength="120"
            value="${escapeAttr(sel.customName)}"
          />
        `;
        const inputEl = customGroup.querySelector('input');
        inputEl.addEventListener('input', (e) => {
          sel.customName = e.target.value;
          saveState();
          step2Error.hidden = true;
        });
        picker.appendChild(customGroup);
      }

      const dateGroup = document.createElement('div');
      dateGroup.className = 'picker-group';
      dateGroup.innerHTML = `
        <div class="picker-label">
          <span>Dates</span>
          <span class="picker-hint">Plusieurs choix possibles</span>
        </div>
        <div class="chips-grid dates-grid"></div>
      `;
      const datesGrid = dateGroup.querySelector('.dates-grid');

      DATE_OPTIONS.forEach((d) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = `chip${sel.dates.includes(d.iso) ? ' active' : ''}`;
        chip.innerHTML = `<span class="chip-day">${d.day}</span><span class="chip-date">${d.shortLabel}</span>`;
        chip.addEventListener('click', () => {
          toggleArrayItem(sel.dates, d.iso);
          saveState();
          chip.classList.toggle('active', sel.dates.includes(d.iso));
          step2Error.hidden = true;
        });
        datesGrid.appendChild(chip);
      });
      picker.appendChild(dateGroup);

      const timeGroup = document.createElement('div');
      timeGroup.className = 'picker-group';
      timeGroup.innerHTML = `
        <div class="picker-label">
          <span>Heures</span>
          <span class="picker-hint">Plusieurs choix possibles</span>
        </div>
        <div class="chips-grid times-grid"></div>
        <div class="custom-time-row">
          <input type="text" class="text-input custom-time-input" placeholder="Autre heure (ex : 15h30)" maxlength="20" />
          <button type="button" class="btn-add-time">Ajouter</button>
        </div>
        <div class="custom-times-tags"></div>
      `;

      const timesGrid = timeGroup.querySelector('.times-grid');
      CONFIG.defaultTimes.forEach((t) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = `chip${sel.times.includes(t) ? ' active' : ''}`;
        chip.textContent = t;
        chip.addEventListener('click', () => {
          toggleArrayItem(sel.times, t);
          saveState();
          chip.classList.toggle('active', sel.times.includes(t));
          step2Error.hidden = true;
        });
        timesGrid.appendChild(chip);
      });

      const customTimeInput = timeGroup.querySelector('.custom-time-input');
      const btnAddTime = timeGroup.querySelector('.btn-add-time');
      const customTagsWrap = timeGroup.querySelector('.custom-times-tags');

      function renderCustomTimeTags() {
        customTagsWrap.innerHTML = '';
        sel.times
          .filter((t) => !CONFIG.defaultTimes.includes(t))
          .forEach((t) => {
            const tag = document.createElement('span');
            tag.className = 'custom-time-tag';
            tag.innerHTML = `<span>${escapeHtml(t)}</span><button type="button" aria-label="Supprimer">&times;</button>`;
            tag.querySelector('button').addEventListener('click', () => {
              sel.times = sel.times.filter((x) => x !== t);
              saveState();
              renderCustomTimeTags();
            });
            customTagsWrap.appendChild(tag);
          });
      }

      function addCustomTime() {
        const val = customTimeInput.value.trim();
        if (!val) return;
        if (!sel.times.includes(val)) {
          sel.times.push(val);
          saveState();
          renderCustomTimeTags();
          step2Error.hidden = true;
        }
        customTimeInput.value = '';
      }

      btnAddTime.addEventListener('click', addCustomTime);
      customTimeInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          addCustomTime();
        }
      });

      renderCustomTimeTags();
      picker.appendChild(timeGroup);

      card.appendChild(header);
      card.appendChild(picker);
      venuesListEl.appendChild(card);
    });
  }

  function getSelectedVenuesList() {
    return VENUES.filter((v) => state.selections[v.id].selected).map((v) => {
      const sel = state.selections[v.id];
      const displayName = v.isCustom
        ? (sel.customName.trim() || 'Lieu proposé par Stephy')
        : v.name;
      return {
        id: v.id,
        name: displayName,
        isCustom: v.isCustom,
        customName: sel.customName.trim(),
        dates: [...sel.dates].sort(),
        times: [...sel.times],
      };
    });
  }

  btnToStep3.addEventListener('click', () => {
    const chosen = getSelectedVenuesList();
    if (chosen.length === 0) {
      showError(step2Error, 'Choisis au moins un endroit pour continuer.');
      return;
    }

    for (const item of chosen) {
      if (item.isCustom && !item.customName) {
        showError(step2Error, "Indique le nom de l'endroit que tu veux proposer.");
        return;
      }
      if (item.dates.length === 0 || item.times.length === 0) {
        showError(
          step2Error,
          `Sélectionne au moins une date et une heure pour « ${item.name} ».`
        );
        return;
      }
    }

    step2Error.hidden = true;
    goToStep(3);
  });

  // -------------------- Step 3: Summary & FormSubmit --------------------
  function formatIsoDate(iso) {
    const found = DATE_OPTIONS.find((d) => d.iso === iso);
    return found ? found.fullLabel : iso;
  }

  function renderSummary() {
    summaryBlocksEl.innerHTML = '';
    const chosen = getSelectedVenuesList();

    chosen.forEach((item) => {
      const block = document.createElement('div');
      block.className = 'summary-item';
      const datesText = item.dates.map(formatIsoDate).join(', ');
      const timesText = item.times.join(', ');
      block.innerHTML = `
        <div class="summary-item-title">${escapeHtml(item.name)}</div>
        <div class="summary-item-line"><strong>Dates :</strong> ${escapeHtml(datesText)}</div>
        <div class="summary-item-line"><strong>Heures :</strong> ${escapeHtml(timesText)}</div>
      `;
      summaryBlocksEl.appendChild(block);
    });

    if (state.note.trim()) {
      const noteBlock = document.createElement('div');
      noteBlock.className = 'summary-item';
      noteBlock.innerHTML = `
        <div class="summary-item-line"><strong>Ton mot pour Wanguy :</strong></div>
        <div class="summary-note-quote">${escapeHtml(state.note.trim())}</div>
      `;
      summaryBlocksEl.appendChild(noteBlock);
    }
  }

  btnEditChoices.addEventListener('click', () => goToStep(2));

  function saveToDashboard(entry) {
    return fetch('/.netlify/functions/submissions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(entry),
    }).catch((err) => {
      console.warn('Dashboard save warning:', err);
    });
  }

  function sendFormSubmit(payload, retries = 1) {
    return fetch(CONFIG.formSubmitEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res;
      })
      .catch((err) => {
        if (retries > 0 && window.location.protocol !== 'file:') {
          return new Promise((r) => setTimeout(r, 1200)).then(() =>
            sendFormSubmit(payload, retries - 1)
          );
        }
        console.warn('FormSubmit background warning:', err);
      });
  }

  btnConfirm.addEventListener('click', () => {
    const chosen = getSelectedVenuesList();
    if (!chosen.length) {
      goToStep(2);
      return;
    }

    submitError.hidden = true;
    setConfirmLoading(true);

    const formattedChoices = chosen
      .map((item, idx) => {
        const d = item.dates.map(formatIsoDate).join(', ');
        const t = item.times.join(', ');
        return `${idx + 1}. ${item.name}\n   Dates : ${d}\n   Heures : ${t}`;
      })
      .join('\n\n');

    const nowFormatted = new Date().toLocaleString('fr-FR');
    const noteText = state.note.trim() || '(Aucun mot laissé)';

    const payload = {
      _subject: 'Stephy a répondu à ton invitation',
      _template: 'table',
      _captcha: 'false',
      Invite: 'Stephy K. Blaise',
      'Mot pour Wanguy': noteText,
      'Lieux, dates et heures choisis': formattedChoices,
      'Date de réponse': nowFormatted,
    };

    const dashboardEntry = {
      invite: 'Stephy K. Blaise',
      note: noteText,
      choices: chosen.map((item) => ({
        name: item.name,
        dates: item.dates,
        datesFormatted: item.dates.map(formatIsoDate),
        times: item.times,
      })),
      choicesText: formattedChoices,
      createdAt: nowFormatted,
    };

    // Double envoi : sauvegarde dans le dashboard Netlify + email FormSubmit
    if (window.location.protocol !== 'file:') {
      saveToDashboard(dashboardEntry);
      sendFormSubmit(payload, 1);
    }

    // Transition fluide et quasi instantanée vers l'écran de confirmation
    setTimeout(() => {
      state.submitted = true;
      // Vide le localStorage pour que tout soit réinitialisé si elle revient sur le lien plus tard,
      // tout en gardant ses choix en mémoire pour les boutons Calendrier de cette session
      try {
        localStorage.removeItem(CONFIG.storageKey);
      } catch {
        // Ignore
      }
      setConfirmLoading(false);
      goToStep(4);
    }, 350);
  });

  function setConfirmLoading(isLoading) {
    btnConfirm.disabled = isLoading;
    btnConfirm.querySelector('.btn-text').hidden = isLoading;
    btnConfirm.querySelector('.btn-loader').hidden = !isLoading;
  }

  // -------------------- Step 4: Calendar (.ics + Google Calendar) --------------------
  function parseHourMinute(timeStr) {
    const match = String(timeStr).match(/(\d{1,2})\s*[hH:]\s*(\d{0,2})/);
    if (!match) return { h: 19, m: 0 };
    const h = Math.min(23, Math.max(0, parseInt(match[1], 10)));
    const m = match[2] ? Math.min(59, Math.max(0, parseInt(match[2], 10))) : 0;
    return { h, m };
  }

  function toCalDateTimeLocal(isoDate, timeStr, addHours = 0) {
    const [y, mo, d] = isoDate.split('-').map(Number);
    const { h, m } = parseHourMinute(timeStr);
    const dt = new Date(y, mo - 1, d, h + addHours, m, 0);
    const pad = (n) => String(n).padStart(2, '0');
    return `${dt.getFullYear()}${pad(dt.getMonth() + 1)}${pad(dt.getDate())}T${pad(dt.getHours())}${pad(dt.getMinutes())}00`;
  }

  function setupCalendarLinks() {
    const chosen = getSelectedVenuesList();
    if (!chosen.length) return;

    const primary = chosen[0];
    const firstDate = primary.dates[0];
    const firstTime = primary.times[0];

    const allLocations = chosen.map((c) => c.name).join(' / ');
    calSummaryLabel.textContent = `${primary.name} - ${formatIsoDate(firstDate)} à ${firstTime}`;

    const startStr = toCalDateTimeLocal(firstDate, firstTime, 0);
    const endStr = toCalDateTimeLocal(firstDate, firstTime, 2);

    const detailsText = [
      'Rendez-vous avec Wanguy',
      chosen.length > 1 ? `Autres options choisies : ${allLocations}` : '',
      state.note.trim() ? `Mon mot : ${state.note.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const gcalUrl = new URL('https://calendar.google.com/calendar/render');
    gcalUrl.searchParams.set('action', 'TEMPLATE');
    gcalUrl.searchParams.set('text', `Verre avec Wanguy (${primary.name})`);
    gcalUrl.searchParams.set('dates', `${startStr}/${endStr}`);
    gcalUrl.searchParams.set('location', primary.name);
    gcalUrl.searchParams.set('details', detailsText);
    btnGcal.href = gcalUrl.toString();

    btnIcs.onclick = () => downloadIcsFile(chosen, detailsText);
  }

  function downloadIcsFile(chosen, detailsText) {
    const events = [];
    const nowStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

    chosen.forEach((item, vIdx) => {
      item.dates.forEach((iso, dIdx) => {
        const time = item.times[0] || '19h00';
        const start = toCalDateTimeLocal(iso, time, 0);
        const end = toCalDateTimeLocal(iso, time, 2);
        const uid = `stephy-wanguy-${vIdx}-${dIdx}-${Date.now()}@invitation`;

        events.push(
          [
            'BEGIN:VEVENT',
            `UID:${uid}`,
            `DTSTAMP:${nowStamp}`,
            `DTSTART:${start}`,
            `DTEND:${end}`,
            `SUMMARY:Verre avec Wanguy (${item.name})`,
            `LOCATION:${item.name}`,
            `DESCRIPTION:${detailsText.replace(/\n/g, '\\n')}`,
            'END:VEVENT',
          ].join('\r\n')
        );
      });
    });

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Wanguy//Invitation Stephy//FR',
      'CALSCALE:GREGORIAN',
      ...events,
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rendez-vous-wanguy.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  btnRestart.addEventListener('click', () => goToStep(2));

  // -------------------- Minimal Confetti --------------------
  function launchConfetti() {
    const canvas = document.getElementById('confetti-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    const colors = ['#E8CB9C', '#D4AF7A', '#F6F0E6', '#C99E63'];
    const particles = Array.from({ length: 42 }, () => ({
      x: Math.random() * w,
      y: -10 - Math.random() * 100,
      r: 2.5 + Math.random() * 3,
      vx: (Math.random() - 0.5) * 1.4,
      vy: 1.8 + Math.random() * 2.4,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.1,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 0.9,
    }));

    let frame = 0;
    function draw() {
      ctx.clearRect(0, 0, w, h);
      let alive = false;
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        if (frame > 85) p.alpha = Math.max(0, p.alpha - 0.016);
        if (p.alpha > 0 && p.y < h + 20) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r);
          ctx.restore();
        }
      });
      frame++;
      if (alive && frame < 190) {
        requestAnimationFrame(draw);
      } else {
        ctx.clearRect(0, 0, w, h);
      }
    }
    requestAnimationFrame(draw);
  }

  // -------------------- Helpers --------------------
  function toggleArrayItem(arr, value) {
    const idx = arr.indexOf(value);
    if (idx === -1) arr.push(value);
    else arr.splice(idx, 1);
  }

  function showError(el, msg) {
    el.textContent = msg;
    el.hidden = false;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeAttr(str) {
    return escapeHtml(str);
  }

  // -------------------- Init --------------------
  applyDynamicGreeting();
  renderVenues();
  goToStep(0);
})();
