(function () {
  'use strict';

  const STORAGE_KEY = 'gym_rutinas_pro_state_v1';
  const GYM_DATA = window.GYM_DATA;
  const GYM_VISUALS = window.GYM_VISUALS;
  if (!GYM_DATA) {
    throw new Error('GYM_DATA no cargado. Asegúrate de incluir routines-data.js antes de app.js');
  }

  const DAYS_ORDER = GYM_DATA.DAYS_ORDER;

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  }

  function normalizeUsername(value) {
    return String(value || '').trim().replace(/\s+/g, ' ');
  }

  function validateImportedState(candidate) {
    const object = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
    const fail = () => { throw new TypeError('La copia contiene datos incompletos o valores no válidos.'); };
    const bounded = (value, min, max, integer = false) => {
      if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) fail();
      return value;
    };
    const text = (value, max = 1000) => { if (typeof value !== 'string' || value.length > max) fail(); return value; };
    const inspect = (value, depth = 0) => {
      if (depth > 16) fail();
      if (typeof value === 'string' && value.length > 10000) fail();
      if (value && typeof value === 'object') for (const [key, child] of Object.entries(value)) {
        if (['__proto__', 'constructor', 'prototype'].includes(key)) fail();
        inspect(child, depth + 1);
      }
    };
    inspect(candidate);
    if (!object(candidate) || !object(candidate.schedule)) fail();
    const defaults = createInitialState();
    const imported = { ...defaults, ...deepClone(candidate) };
    for (const key of DAYS_ORDER) {
      const day = imported.schedule[key];
      if (!object(day) || !Array.isArray(day.exercises) || day.exercises.length > 100) fail();
      for (const field of ['dayName', 'title', 'muscleGroup']) text(day[field], 300);
      if (day.subtitle !== undefined) text(day.subtitle, 1000);
      if (day.accentHue !== undefined) bounded(day.accentHue, 0, 360);
      if (day.estimatedMinutes !== undefined) bounded(day.estimatedMinutes, 0, 1440);
      const ids = new Set();
      for (const exercise of day.exercises) {
        if (!object(exercise)) fail();
        text(exercise.id, 200); text(exercise.name, 300); text(exercise.muscle, 300); text(exercise.equipment, 300);
        if (!/^[A-Za-z0-9][A-Za-z0-9_.:-]*$/.test(exercise.id) || !exercise.name.trim() || ids.has(exercise.id)) fail();
        ids.add(exercise.id);
        if (!['kg', 'nivel', 'corporal'].includes(exercise.loadType)) fail();
        bounded(exercise.loadValue, 0, 1000); bounded(exercise.sets, 1, 10, true); bounded(exercise.reps, 1, 50, true);
        bounded(exercise.restSeconds, 0, 3600);
        if (exercise.note !== undefined) text(exercise.note, 4000);
        if (exercise.originalSnapshot !== undefined) {
          const original = exercise.originalSnapshot;
          if (!object(original)) fail();
          text(original.name, 300); text(original.equipment, 300);
          if (original.note !== undefined) text(original.note, 4000);
          if (original.loadType !== undefined && !['kg', 'nivel', 'corporal'].includes(original.loadType)) fail();
          if (original.loadValue !== undefined) bounded(original.loadValue, 0, 1000);
        }
        if (exercise.completedSets !== undefined && (!Array.isArray(exercise.completedSets) || exercise.completedSets.some(value => typeof value !== 'boolean'))) fail();
        exercise.completedSets = Array.from({ length: exercise.sets }, (_, index) => Boolean(exercise.completedSets?.[index]));
        if (exercise.seriesReps !== undefined) {
          if (!Array.isArray(exercise.seriesReps)) fail();
          exercise.seriesReps.forEach(value => bounded(value, 1, 50, true));
          exercise.seriesReps = Array.from({ length: exercise.sets }, (_, index) => exercise.seriesReps[index] ?? exercise.reps);
        }
      }
      if (day.backupSnapshot !== undefined) {
        if (!object(day.backupSnapshot)) fail();
        const snapshotDay = { ...day, ...day.backupSnapshot };
        delete snapshotDay.backupSnapshot;
        const snapshot = validateImportedState({ ...defaults, schedule: { ...defaults.schedule, [key]: snapshotDay } });
        day.backupSnapshot.exercises = snapshot.schedule[key].exercises;
      }
    }
    for (const field of ['history', 'progressionHistory', 'bodyMetrics']) {
      if (!Array.isArray(imported[field]) || imported[field].length > 1000 || imported[field].some(value => !object(value))) fail();
    }
    for (const metric of imported.bodyMetrics) {
      bounded(metric.weightKg, 30, 250);
      for (const [key, min, max] of [['fatPct', 4, 50], ['bicepsCm', 20, 65], ['chestCm', 60, 160], ['waistCm', 50, 150]]) {
        if (metric[key] != null) bounded(metric[key], min, max);
      }
    }
    for (const record of imported.history) {
      text(record.id, 200); text(record.title, 300); text(record.dayName, 300);
      if (!DAYS_ORDER.includes(record.dayId) || !Number.isFinite(Date.parse(record.dateISO))) fail();
      if (record.status !== undefined && !['completed', 'truncated'].includes(record.status)) fail();
      for (const field of ['setsDone', 'setsPlanned']) if (record[field] !== undefined) bounded(record[field], 0, 1000, true);
      for (const field of ['volumeKg', 'durationMs', 'totalRepsDone']) if (record[field] !== undefined) bounded(record[field], 0, 1e12);
      if (record.sessionNote !== undefined) text(record.sessionNote, 10000);
      if (record.exercisesDetails !== undefined) {
        if (!Array.isArray(record.exercisesDetails) || record.exercisesDetails.length > 100) fail();
        for (const detail of record.exercisesDetails) {
          if (!object(detail)) fail();
          for (const field of ['name', 'muscle', 'equipment']) if (detail[field] !== undefined) text(detail[field], 300);
        }
      }
    }
    if (!object(imported.userProfile)) fail();
    const profile = imported.userProfile = { ...defaults.userProfile, ...imported.userProfile };
    text(profile.username ?? profile.name ?? '', 30);
    for (const [key, min, max] of [['age', 10, 110], ['weightKg', 30, 250], ['heightCm', 100, 250], ['daysPerWeek', 1, 6]]) bounded(profile[key], min, max);
    for (const field of ['warmupByDay', 'workoutWarmupCompletedByDay', 'activeWarmupStepByDay', 'journalNotesByDay', 'nutrition', 'readiness']) if (!object(imported[field])) fail();
    for (const note of Object.values(imported.journalNotesByDay)) text(note, 10000);
    imported.nutrition = { ...defaults.nutrition, ...imported.nutrition };
    bounded(imported.nutrition.waterMl, 0, 6000);
    imported.readiness = { ...defaults.readiness, ...imported.readiness };
    bounded(imported.readiness.sleepHours, 0, 24);
    bounded(imported.readiness.energyLevel, 1, 5);
    bounded(imported.readiness.domsLevel, 1, 5);
    for (const value of Object.values(imported.warmupByDay)) {
      if (!object(value) || Object.values(value).some(item => typeof item !== 'boolean')) fail();
    }
    for (const value of Object.values(imported.workoutWarmupCompletedByDay)) if (typeof value !== 'boolean') fail();
    for (const value of Object.values(imported.activeWarmupStepByDay)) bounded(value, 0, 100, true);
    if (!object(imported.sessionStopwatchByDay)) fail();
    for (const value of Object.values(imported.sessionStopwatchByDay)) {
      if (!object(value)) fail();
      bounded(value.elapsedMs, 0, 604800000);
    }
    if (imported.totalCompletedDays !== undefined) bounded(imported.totalCompletedDays, 0, 1e9, true);
    imported.activeScreen = 'home';
    imported.selectedDay = DAYS_ORDER.includes(imported.selectedDay) ? imported.selectedDay : detectDefaultDay();
    imported.activeExerciseIndex = -1;
    imported.searchQuery = '';
    migrateCompletedSessionCounter(imported, candidate.completedCounterVersion);
    return imported;
  }

  function importBackupState(candidate) {
    const imported = validateImportedState(candidate);
    const previous = state;
    const previousStored = localStorage.getItem(STORAGE_KEY);
    const previousStopwatch = { ...stopwatchState };
    try {
      state = imported;
      if (stopwatchState.intervalId) clearInterval(stopwatchState.intervalId);
      Object.assign(stopwatchState, { running: false, intervalId: null, startTime: 0, dayId: imported.selectedDay,
        accumulatedMs: Number(imported.sessionStopwatchByDay[imported.selectedDay]?.elapsedMs) || 0, laps: [] });
      renderAll();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      state = previous;
      Object.assign(stopwatchState, previousStopwatch, { intervalId: null });
      if (stopwatchState.running) stopwatchState.intervalId = setInterval(updateStopwatchDisplays, 250);
      try {
        if (previousStored === null) localStorage.removeItem(STORAGE_KEY);
        else localStorage.setItem(STORAGE_KEY, previousStored);
      } catch (_) {}
      renderAll();
      throw error;
    }
    stopRestTimer(); stopWarmupStepTimer();
    if (tutState.intervalId) clearInterval(tutState.intervalId);
    tutState.intervalId = null; tutState.activeDayId = null; tutState.activeExerciseId = null;
    tutState.elapsedSeconds = 0;
    renderStopwatchLaps(); updateStopwatchDisplays();
    return true;
  }

  function hasUsername() {
    const name = normalizeUsername(state.userProfile?.username || state.userProfile?.name);
    return name.length >= 2 && name.length <= 30 && (Boolean(state.userProfile?.username) || name.toLowerCase() !== 'atleta');
  }

  const isTestEnvironment = (typeof window !== 'undefined' && Boolean(window.__TEST_MODE__));
  let stopwatchReady = false;

  function createInitialState() {
    const schedule = deepClone(GYM_DATA.INITIAL_SCHEDULE);
    for (const dayKey of DAYS_ORDER) {
      const day = schedule[dayKey];
      day.exercises = (day.exercises || []).map(ex => ({
        ...ex,
        setMode: ex.setMode || 'normal',
        targetRir: ex.targetRir || 'RIR 2',
        completedSets: Array.from({ length: ex.sets || 4 }, () => false)
      }));
    }
    return {
      version: 5,
      selectedDay: detectDefaultDay(),
      activeScreen: isTestEnvironment ? 'plan' : 'home',
      activeExerciseIndex: 0,
      searchQuery: '',
      animationsPaused: false,
      wakeLockEnabled: false,
      voiceCoachEnabled: false,
      deloadModeActive: false,
      activeTemplate: 'default_ppl',
      nutrition: {
        goal: 'hipertrofia',
        waterMl: 0,
        creatineTaken: false,
        postProteinTaken: false
      },
      readiness: {
        sleepHours: 7.5,
        energyLevel: 4,
        domsLevel: 2
      },
      journalNotesByDay: {},
      warmupByDay: {},
      workoutWarmupCompletedByDay: {},
      activeWarmupStepByDay: {},
      progressionHistory: [],
      bodyMetrics: [],
      sessionStopwatchByDay: {},
      history: [],
      totalCompletedDays: 0,
      completedCounterVersion: 1,
      unlockedTrophyTier: 0,
      userProfile: {
        configured: false,
        name: 'Atleta',
        gender: 'male',
        age: 28,
        weightKg: 75,
        heightCm: 175,
        fitnessLevel: 'intermediate',
        primaryGoal: 'hypertrophy',
        daysPerWeek: 6,
        limitations: 'none',
        physicalCondition: 'none',
        updatedAt: null
      },
      schedule
    };
  }

  let simulatedDay = null;

  function detectDefaultDay() {
    if (simulatedDay && DAYS_ORDER.includes(simulatedDay)) {
      return simulatedDay;
    }
    const jsDay = new Date().getDay();
    const map = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
    return map[jsDay] || 'lunes';
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialState();
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.schedule || !parsed.schedule.lunes) {
        return createInitialState();
      }
      for (const dayKey of DAYS_ORDER) {
        if (!parsed.schedule[dayKey]) {
          parsed.schedule[dayKey] = deepClone(GYM_DATA.INITIAL_SCHEDULE[dayKey]);
        }
        for (const ex of parsed.schedule[dayKey].exercises) {
          const targetSets = Number(ex.sets) || 4;
          if (!ex.setMode) ex.setMode = 'normal';
          if (!ex.targetRir) ex.targetRir = 'RIR 2';
          if (!Array.isArray(ex.completedSets) || ex.completedSets.length !== targetSets) {
            ex.completedSets = Array.from({ length: targetSets }, (_, idx) =>
              Boolean(ex.completedSets && ex.completedSets[idx])
            );
          }
        }
      }
      // Verificar y seleccionar siempre el día actual correspondiente al abrir la aplicación
      parsed.selectedDay = detectDefaultDay();
      if (!Array.isArray(parsed.history)) {
        parsed.history = [];
      }
      if (!Array.isArray(parsed.progressionHistory)) {
        parsed.progressionHistory = [];
      }
      if (!Array.isArray(parsed.bodyMetrics)) {
        parsed.bodyMetrics = [];
      }
      if (!parsed.warmupByDay || typeof parsed.warmupByDay !== 'object') {
        parsed.warmupByDay = {};
      }
      if (!parsed.workoutWarmupCompletedByDay || typeof parsed.workoutWarmupCompletedByDay !== 'object') {
        parsed.workoutWarmupCompletedByDay = {};
      }
      if (!parsed.activeWarmupStepByDay || typeof parsed.activeWarmupStepByDay !== 'object') {
        parsed.activeWarmupStepByDay = {};
      }
      if (!parsed.activeTemplate) {
        parsed.activeTemplate = 'default_ppl';
      }
      if (typeof parsed.deloadModeActive !== 'boolean') {
        parsed.deloadModeActive = false;
      }
      if (!parsed.nutrition || typeof parsed.nutrition !== 'object') {
        parsed.nutrition = {
          goal: 'hipertrofia',
          waterMl: 0,
          creatineTaken: false,
          postProteinTaken: false
        };
      }
      if (!parsed.readiness || typeof parsed.readiness !== 'object') {
        parsed.readiness = {
          sleepHours: 7.5,
          energyLevel: 4,
          domsLevel: 2
        };
      }
      if (!parsed.journalNotesByDay || typeof parsed.journalNotesByDay !== 'object') {
        parsed.journalNotesByDay = {};
      }
      if (typeof parsed.totalCompletedDays !== 'number') {
        parsed.totalCompletedDays = (parsed.history || []).filter(isCompletedSessionRecord).length;
      }
      migrateCompletedSessionCounter(parsed, parsed.completedCounterVersion);
      if (typeof parsed.unlockedTrophyTier !== 'number') {
        parsed.unlockedTrophyTier = 0;
      }
      if (!['home', 'plan', 'workout', 'stats', 'hub', 'profile'].includes(parsed.activeScreen)) {
        parsed.activeScreen = isTestEnvironment ? 'plan' : 'home';
      }
      if (typeof parsed.activeExerciseIndex !== 'number' || parsed.activeExerciseIndex < -1) {
        parsed.activeExerciseIndex = 0;
      }
      if (!parsed.userProfile || typeof parsed.userProfile !== 'object') {
        parsed.userProfile = {
          configured: false,
          name: 'Atleta',
          gender: 'male',
          age: 28,
          weightKg: 75,
          heightCm: 175,
          fitnessLevel: 'intermediate',
          primaryGoal: 'hypertrophy',
          daysPerWeek: 6,
          limitations: 'none',
          physicalCondition: 'none',
          updatedAt: null
        };
      }
      parsed.searchQuery = '';
      return parsed;
    } catch (_) {
      return createInitialState();
    }
  }

  let state = loadState();
  let storageWarningShown = false;
  let restTimerInterval = null;
  let restTotalSeconds = 75;
  let restRemainingSeconds = 0;
  let warmupTimerInterval = null;
  let warmupTimerRemaining = 0;
  let warmupTimerStepId = null;
  let wakeLockSentinel = null;

  function saveState() {
    try {
      if (stopwatchReady) captureSessionStopwatch();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      storageWarningShown = false;
      return true;
    } catch (_) {
      if (!storageWarningShown) {
        storageWarningShown = true;
        showCelebrationToast('No se pudieron guardar los cambios en este dispositivo. Exporta una copia antes de cerrar la app.');
      }
      return false;
    }
  }

  // Cronómetro General de Sesión y Cronómetro TUT de Serie
  const stopwatchState = {
    dayId: state.selectedDay,
    running: false,
    startTime: 0,
    accumulatedMs: Number(state.sessionStopwatchByDay?.[state.selectedDay]?.elapsedMs) || 0,
    intervalId: null,
    laps: []
  };
  stopwatchReady = true;

  function captureSessionStopwatch() {
    state.sessionStopwatchByDay = state.sessionStopwatchByDay || {};
    state.sessionStopwatchByDay[stopwatchState.dayId] = {
      elapsedMs: Math.max(0, stopwatchState.accumulatedMs + (stopwatchState.running ? Date.now() - stopwatchState.startTime : 0))
    };
  }

  function syncSessionStopwatchDay() {
    if (stopwatchState.dayId === state.selectedDay) return;
    captureSessionStopwatch();
    if (stopwatchState.intervalId) clearInterval(stopwatchState.intervalId);
    Object.assign(stopwatchState, { dayId: state.selectedDay, running: false, intervalId: null,
      startTime: 0, accumulatedMs: Number(state.sessionStopwatchByDay?.[state.selectedDay]?.elapsedMs) || 0, laps: [] });
    saveState();
  }

  const tutState = {
    activeDayId: null,
    activeExerciseId: null,
    startTime: 0,
    intervalId: null,
    elapsedSeconds: 0,
    lastSpokenSecond: -1
  };

  let currentFloatingTimerMode = 'rest'; // 'rest' | 'stopwatch'

  function speakCoachMessage(text) {
    if (!state.voiceCoachEnabled) return;
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function') {
        window.speechSynthesis.cancel();
        const utter = new window.SpeechSynthesisUtterance(text);
        utter.lang = 'es-ES';
        utter.rate = 1.08;
        window.speechSynthesis.speak(utter);
      }
    } catch (_) {
      // Ignore TTS errors in headless or unsupported environments
    }
  }

  function toggleVoiceCoach(forceState) {
    const nextState = typeof forceState === 'boolean' ? forceState : !state.voiceCoachEnabled;
    state.voiceCoachEnabled = nextState;
    saveState();

    const btnVoice = document.getElementById('btn-toggle-voice-coach');
    if (btnVoice) {
      btnVoice.setAttribute('aria-pressed', state.voiceCoachEnabled ? 'true' : 'false');
      btnVoice.textContent = state.voiceCoachEnabled ? '🔊 Coach Activo (3-1-1)' : '🔊 Coach Voz / Cadencia';
    }
    if (state.voiceCoachEnabled) {
      speakCoachMessage('Entrenador de voz y metrónomo de cadencia activados.');
      showCelebrationToast('🔊 Coach de Voz y Cadencia 3-1-1 activados');
    }
    return state.voiceCoachEnabled;
  }

  function formatStopwatchTime(totalMs) {
    const totalSec = Math.floor(totalMs / 1000);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function formatStopwatchDurationText(totalMs) {
    const totalSec = Math.floor(totalMs / 1000);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (hrs > 0) return `${hrs}h ${mins}m ${secs}s`;
    if (mins > 0) return `${mins}m ${secs}s`;
    return `${secs}s`;
  }

  function getStopwatchElapsedMs() {
    syncSessionStopwatchDay();
    if (!stopwatchState.running) return stopwatchState.accumulatedMs;
    return stopwatchState.accumulatedMs + (Date.now() - stopwatchState.startTime);
  }

  function updateStopwatchDisplays() {
    const elapsedMs = getStopwatchElapsedMs();
    const formatted = formatStopwatchTime(elapsedMs);

    const mainDigitsEl = document.getElementById('session-stopwatch-digits');
    if (mainDigitsEl) mainDigitsEl.textContent = formatted;

    const compactDigitsEl = document.getElementById('compact-stopwatch-digits');
    if (compactDigitsEl) compactDigitsEl.textContent = formatted;

    const focusDigitsEl = document.getElementById('focus-stopwatch-display');
    if (focusDigitsEl) focusDigitsEl.textContent = formatted;

    const floatDigitsEl = document.getElementById('floating-stopwatch-digits');
    if (floatDigitsEl) floatDigitsEl.textContent = formatted;

    const dotEl = document.getElementById('stopwatch-pulse-dot');
    if (dotEl) {
      dotEl.classList.toggle('is-running', stopwatchState.running);
    }

    const focusDotEl = document.getElementById('focus-clock-dot');
    if (focusDotEl) {
      focusDotEl.classList.toggle('is-running', stopwatchState.running);
    }

    const toggleBtn = document.getElementById('btn-stopwatch-toggle');
    if (toggleBtn) {
      toggleBtn.textContent = stopwatchState.running ? '⏸ Pausar' : '▶ Iniciar';
      toggleBtn.classList.toggle('is-active', stopwatchState.running);
    }

    const focusClockBtn = document.getElementById('btn-focus-clock-toggle');
    if (focusClockBtn) {
      focusClockBtn.textContent = stopwatchState.running ? '⏸' : '▶';
    }

    const floatToggleBtn = document.getElementById('btn-floating-stopwatch-toggle');
    if (floatToggleBtn) {
      floatToggleBtn.textContent = stopwatchState.running ? 'Pausa' : 'Seguir';
    }

    const lapBtn = document.getElementById('btn-stopwatch-lap');
    if (lapBtn) {
      lapBtn.disabled = !stopwatchState.running && elapsedMs === 0;
    }
  }

  function startSessionStopwatch() {
    syncSessionStopwatchDay();
    if (stopwatchState.running) return;
    stopwatchState.running = true;
    stopwatchState.startTime = Date.now();
    if (stopwatchState.intervalId) clearInterval(stopwatchState.intervalId);
    stopwatchState.intervalId = setInterval(updateStopwatchDisplays, 250);
    updateStopwatchDisplays();
    saveState();
  }

  function pauseSessionStopwatch() {
    if (!stopwatchState.running) return;
    stopwatchState.accumulatedMs += Date.now() - stopwatchState.startTime;
    stopwatchState.running = false;
    if (stopwatchState.intervalId) {
      clearInterval(stopwatchState.intervalId);
      stopwatchState.intervalId = null;
    }
    updateStopwatchDisplays();
    saveState();
  }

  function toggleSessionStopwatch() {
    if (stopwatchState.running) {
      pauseSessionStopwatch();
    } else {
      startSessionStopwatch();
    }
  }

  function resetSessionStopwatch() {
    if (stopwatchState.intervalId) {
      clearInterval(stopwatchState.intervalId);
      stopwatchState.intervalId = null;
    }
    stopwatchState.running = false;
    stopwatchState.startTime = 0;
    stopwatchState.accumulatedMs = 0;
    stopwatchState.laps = [];
    renderStopwatchLaps();
    updateStopwatchDisplays();
    saveState();
  }

  function lapSessionStopwatch() {
    const elapsedMs = getStopwatchElapsedMs();
    const lapTimeFormatted = formatStopwatchTime(elapsedMs);
    const lapNumber = stopwatchState.laps.length + 1;
    stopwatchState.laps.unshift({
      lapNumber,
      timeFormatted: lapTimeFormatted,
      totalMs: elapsedMs
    });
    renderStopwatchLaps();
    showCelebrationToast(`🚩 Vuelta ${lapNumber}: ${lapTimeFormatted}`);
  }

  function renderStopwatchLaps() {
    const drawer = document.getElementById('stopwatch-laps-drawer');
    const list = document.getElementById('stopwatch-laps-list');
    if (!drawer || !list) return;

    if (stopwatchState.laps.length === 0) {
      drawer.hidden = true;
      list.innerHTML = '';
      return;
    }

    drawer.hidden = false;
    list.innerHTML = '';
    for (const lap of stopwatchState.laps) {
      const li = document.createElement('li');
      li.className = 'lap-item';
      li.innerHTML = `<strong>Vuelta ${escapeHtml(lap.lapNumber)}</strong> <span>${escapeHtml(lap.timeFormatted)}</span>`;
      list.appendChild(li);
    }
  }

  function switchFloatingTimerMode(mode) {
    currentFloatingTimerMode = mode;
    const btnRest = document.getElementById('btn-mode-rest');
    const btnStopwatch = document.getElementById('btn-mode-stopwatch');
    const panelRest = document.getElementById('panel-timer-rest');
    const panelStopwatch = document.getElementById('panel-timer-stopwatch');
    const bar = document.getElementById('rest-timer-bar');

    if (btnRest) btnRest.classList.toggle('is-active', mode === 'rest');
    if (btnStopwatch) btnStopwatch.classList.toggle('is-active', mode === 'stopwatch');
    if (panelRest) panelRest.hidden = mode !== 'rest';
    if (panelStopwatch) panelStopwatch.hidden = mode !== 'stopwatch';
    if (bar) bar.hidden = false;

    if (mode === 'stopwatch') {
      updateStopwatchDisplays();
    }
  }

  function getCadencePhaseForSecond(elapsedSec) {
    const repNum = Math.min(12, Math.floor(elapsedSec / 5) + 1);
    const phaseSec = elapsedSec % 5;
    if (phaseSec < 3) {
      const label = `Fase Excéntrica (${3 - phaseSec}s)`;
      return { repNum, phaseLabel: label, text: label, phaseClass: 'phase-eccentric', shortCue: 'Controla bajada' };
    }
    if (phaseSec === 3) {
      const label = 'Contracción Isométrica (1s)';
      return { repNum, phaseLabel: label, text: label, phaseClass: 'phase-isometric', shortCue: 'Aprieta' };
    }
    const label = 'Subida Concéntrica (1s)';
    return { repNum, phaseLabel: label, text: label, phaseClass: 'phase-concentric', shortCue: 'Sube potente' };
  }

  function startTutStopwatch(dayId, exerciseId) {
    if (tutState.intervalId) {
      clearInterval(tutState.intervalId);
    }
    tutState.activeDayId = dayId;
    tutState.activeExerciseId = exerciseId;
    tutState.startTime = Date.now();
    tutState.elapsedSeconds = 0;
    tutState.lastSpokenSecond = -1;

    if (!stopwatchState.running) {
      startSessionStopwatch();
    }

    const day = state.schedule[dayId];
    const ex = day?.exercises?.find(e => e.id === exerciseId);
    if (ex) {
      speakCoachMessage(`Iniciando serie de ${ex.name}. Doce repeticiones, cadencia tres, uno, uno.`);
    }

    tutState.intervalId = setInterval(() => {
      tutState.elapsedSeconds = Math.floor((Date.now() - tutState.startTime) / 1000);
      updateTutButton(exerciseId);
    }, 250);

    renderExercisesList();
    showCelebrationToast('⏱️ Serie iniciada. Ejecuta tus 12 repeticiones (Cadencia 3-1-1)');
  }

  function cancelTutStopwatch() {
    if (tutState.intervalId) clearInterval(tutState.intervalId);
    tutState.intervalId = null;
    tutState.activeExerciseId = null;
    tutState.activeDayId = null;
    tutState.elapsedSeconds = 0;
  }

  function stopTutStopwatch() {
    if (!tutState.activeExerciseId) return;
    const dayId = tutState.activeDayId || state.selectedDay;
    const exId = tutState.activeExerciseId;
    const finalSeconds = Math.max(1, Math.floor((Date.now() - tutState.startTime) / 1000));

    if (tutState.intervalId) {
      clearInterval(tutState.intervalId);
      tutState.intervalId = null;
    }
    tutState.activeExerciseId = null;
    tutState.activeDayId = null;
    tutState.elapsedSeconds = 0;

    const day = state.schedule[dayId];
    if (day) {
      const ex = day.exercises.find(e => e.id === exId);
      if (ex) {
        const nextIdx = (ex.completedSets || []).findIndex(done => !done);
        const setNumToComplete = nextIdx !== -1 ? nextIdx : (ex.completedSets.length - 1);
        ex.completedSets[setNumToComplete] = true;
        saveState();
        renderAll();
        showCelebrationToast(`✅ Serie ${setNumToComplete + 1} completada (${finalSeconds}s bajo tensión)`);
        playCompletionTone();
        speakCoachMessage(`Serie ${setNumToComplete + 1} completada en ${finalSeconds} segundos. Inicia descanso.`);
        startRestTimer(ex.restSeconds || 75, `${ex.name} (Serie ${setNumToComplete + 1}/${ex.sets} · TUT: ${finalSeconds}s)`);
        return;
      }
    }
    renderExercisesList();
  }

  function updateTutButton(exerciseId) {
    const btn = document.querySelector(`.btn-tut-stopwatch[data-exercise-id="${exerciseId}"]`);
    if (btn) {
      const mins = Math.floor(tutState.elapsedSeconds / 60);
      const secs = tutState.elapsedSeconds % 60;
      const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      btn.classList.add('is-timing');
      btn.innerHTML = `<span class="tut-icon">⏹️</span> Finalizar Serie (${escapeHtml(timeStr)})`;

      const statusSpan = btn.parentElement?.querySelector('.tut-status-text');
      if (statusSpan) {
        const cad = getCadencePhaseForSecond(tutState.elapsedSeconds);
        statusSpan.className = 'tut-status-text tut-cadence-banner';
        statusSpan.textContent = `🎵 Rep ~${cad.repNum}/12 · ${cad.phaseLabel}`;
      }
    }
  }

  let celebrationToastTimer = null;
  function showCelebrationToast(message) {
    const toast = document.getElementById('celebration-toast');
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    toast.classList.remove('is-leaving');
    if (typeof message === 'string' && (message.includes('⚠️') || message.includes('❌'))) {
      toast.classList.add('is-warning');
    } else {
      toast.classList.remove('is-warning');
    }
    // Forzar reflow para reiniciar la animación suavemente si se dispara de forma consecutiva
    void toast.offsetWidth;
    toast.classList.add('is-active');

    if (celebrationToastTimer) clearTimeout(celebrationToastTimer);
    celebrationToastTimer = setTimeout(() => {
      toast.classList.remove('is-active');
      toast.classList.add('is-leaving');
      setTimeout(() => {
        toast.hidden = true;
        toast.classList.remove('is-leaving');
        toast.classList.remove('is-warning');
      }, 320);
    }, 3000);
  }

  function triggerHaptic(pattern = [60]) {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(pattern);
      }
    } catch (_) {
      // Ignore vibration errors on unsupported environments
    }
  }

  function sendRestFinishedNotification(titleText, bodyText) {
    try {
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        new Notification(titleText, {
          body: bodyText,
          icon: 'assets/icons/icon-192.png',
          silent: false
        });
      }
    } catch (_) {
      // Ignore notification errors in headless/WebView without permission
    }
  }

  async function toggleWakeLock(forceState) {
    const nextState = typeof forceState === 'boolean' ? forceState : !state.wakeLockEnabled;
    state.wakeLockEnabled = nextState;

    try {
      if (nextState && typeof navigator !== 'undefined' && navigator.wakeLock && typeof navigator.wakeLock.request === 'function') {
        wakeLockSentinel = await navigator.wakeLock.request('screen');
      } else if (!nextState && wakeLockSentinel && typeof wakeLockSentinel.release === 'function') {
        await wakeLockSentinel.release();
        wakeLockSentinel = null;
      }
    } catch (_) {
      // Fallback gracefully if WakeLock API is restricted
    }

    saveState();
    const btnWake = document.getElementById('btn-toggle-wakelock');
    if (btnWake) {
      btnWake.setAttribute('aria-pressed', state.wakeLockEnabled ? 'true' : 'false');
      btnWake.textContent = state.wakeLockEnabled ? '🔆 Pantalla Fija' : '🔆 Pantalla Activa';
    }
    return state.wakeLockEnabled;
  }

  function recordProgressionEntry(dayId, ex, previousLoad, newLoad) {
    if (newLoad <= previousLoad) return null;
    const day = state.schedule[dayId];
    const e1rm = GYM_VISUALS && typeof GYM_VISUALS.calculateE1RM === 'function'
      ? GYM_VISUALS.calculateE1RM(ex.loadType, newLoad, ex.reps)
      : Math.round(newLoad * (1 + (ex.reps || 12) / 30) * 10) / 10;

    const unitLabel = ex.loadType === 'nivel' ? `Nivel ${newLoad}` : `${newLoad} kg`;
    const prevLabel = ex.loadType === 'nivel' ? `Nivel ${previousLoad}` : `${previousLoad} kg`;

    const entry = {
      id: `pr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      dateISO: new Date().toISOString(),
      dayId,
      dayName: day ? day.dayName : dayId,
      exerciseId: ex.id,
      exerciseName: ex.name,
      loadType: ex.loadType,
      previousLoad,
      newLoad,
      unitLabel,
      prevLabel,
      reps: ex.reps || 12,
      e1rmKg: e1rm
    };

    if (!Array.isArray(state.progressionHistory)) {
      state.progressionHistory = [];
    }
    state.progressionHistory.unshift(entry);
    if (state.progressionHistory.length > 40) {
      state.progressionHistory.length = 40;
    }
    triggerHaptic([50, 40, 90]);
    speakCoachMessage(`Nuevo récord personal en ${ex.name}. ${unitLabel}.`);
    showCelebrationToast(`📈 ¡Sobrecarga Progresiva en ${ex.name}! ${prevLabel} → ${unitLabel} (1RM Est: ${e1rm} kg)`);
    return entry;
  }

  function playCompletionTone() {
    triggerHaptic([70, 40, 70]);
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } catch (_) {
      // Audio context blocked or unavailable in headless test
    }
  }

  function formatLoadBadge(ex) {
    if (!ex) return { main: '0 kg', sub: 'Peso', cssClass: 'unit-kg' };

    if (ex.loadType === 'nivel') {
      return {
        main: `Nivel ${ex.loadValue}`,
        sub: 'Torre de placas (selector)',
        cssClass: 'unit-nivel'
      };
    }

    if (ex.loadType === 'corporal') {
      return {
        main: ex.loadValue > 0 ? `Corporal +${ex.loadValue}kg` : 'Peso Corporal',
        sub: 'Calistenia / Asistido',
        cssClass: 'unit-corporal'
      };
    }

    const text = `${(ex.name || '')} ${(ex.equipment || '')} ${(ex.id || '')}`.toLowerCase();

    // 1. Mancuernas (especifica peso en cada mano / ambos lados)
    if (text.includes('mancuerna') || text.includes('mancuernas') || text.includes('dumbbell')) {
      return {
        main: `${ex.loadValue} kg`,
        sub: 'c/mancuerna (ambos lados)',
        cssClass: 'unit-kg'
      };
    }

    // 2. Poleas / Torres en kg (incluso si usan accesorio de barra o cuerda)
    if (text.includes('polea') || text.includes('cable') || text.includes('crossover')) {
      return {
        main: `${ex.loadValue} kg`,
        sub: 'Carga total en polea',
        cssClass: 'unit-kg'
      };
    }

    // 3. Barra con discos / Multipower / Prensa 45° / Sentadilla Hack
    if (text.includes('prensa') || text.includes('barra') || text.includes('multipower') || text.includes('smith') || text.includes('hack') || text.includes('disco') || text.includes('peso muerto') || text.includes('hip thrust')) {
      const half = (Math.round((Number(ex.loadValue) / 2) * 10) / 10);
      return {
        main: `${ex.loadValue} kg total`,
        sub: `(${half} kg a cada lado)`,
        cssClass: 'unit-kg'
      };
    }

    return {
      main: `${ex.loadValue} kg`,
      sub: 'Peso total seleccionado',
      cssClass: 'unit-kg'
    };
  }

  function toggleExerciseLoadUnit(dayId, exerciseId) {
    const day = state.schedule[dayId];
    if (!day) return;
    const ex = day.exercises.find(item => item.id === exerciseId);
    if (!ex) return;

    if (ex.loadType === 'kg') {
      ex.savedKgValue = ex.loadValue;
      ex.loadType = 'nivel';
      ex.loadValue = ex.savedNivelValue ?? 1;
    } else if (ex.loadType === 'nivel') {
      ex.savedNivelValue = ex.loadValue;
      ex.loadType = 'kg';
      ex.loadValue = ex.savedKgValue ?? 0;
    } else {
      ex.loadType = 'kg';
      ex.loadValue = ex.savedKgValue ?? 0;
    }
    saveState();
    renderAll();
    showCelebrationToast('Unidad cambiada. Ajusta la carga indicada por tu máquina; los niveles no equivalen a un peso fijo.');
  }

  function adjustExerciseLoad(dayId, exerciseId, deltaDirection) {
    const day = state.schedule[dayId];
    if (!day) return;
    const ex = day.exercises.find(item => item.id === exerciseId);
    if (!ex) return;

    const parsedPrev = Number(ex.loadValue);
    const prevVal = Number.isFinite(parsedPrev) ? parsedPrev : 0;
    const step = ex.loadType === 'nivel' ? 1 : 2.5;
    const minVal = ex.loadType === 'nivel' ? 1 : 0;
    const nextVal = Math.max(minVal, Number((prevVal + deltaDirection * step).toFixed(1)));
    ex.loadValue = nextVal;

    const unitLabel = ex.loadType === 'nivel' ? `Nivel ${nextVal}` : `${nextVal} kg`;
    if (nextVal > prevVal) {
      recordProgressionEntry(dayId, ex, prevVal, nextVal);
    } else if (nextVal < prevVal) {
      showCelebrationToast(`⚖️ Carga ajustada: ${unitLabel}`);
    } else if (deltaDirection < 0) {
      showCelebrationToast(`ℹ️ Carga mínima alcanzada (${unitLabel})`);
    }

    saveState();
    renderAll();
  }

  function toggleSetCompletion(dayId, exerciseId, setIndex) {
    const day = state.schedule[dayId];
    if (!day) return;
    const ex = day.exercises.find(item => item.id === exerciseId);
    if (!ex || !Array.isArray(ex.completedSets)) return;

    const newState = !ex.completedSets[setIndex];
    ex.completedSets[setIndex] = newState;
    saveState();
    renderAll();

    if (newState) {
      triggerHaptic([45]);
      const totalSets = Number(ex.sets) || 4;
      const doneInEx = ex.completedSets.filter(Boolean).length;
      if (doneInEx >= totalSets) {
        stopRestTimer();
        renderWorkoutFocusScreen();
        showCelebrationToast(`🔥 ¡${totalSets} series de ${ex.name} completadas! Toca para continuar.`);
        playCompletionTone();
      } else {
        startRestTimer(ex.restSeconds || 75, `${ex.name} (Serie ${setIndex + 1}/${ex.sets})`);
      }
    }
  }

  function logCurrentWorkoutSession(options = {}) {
    const day = state.schedule[state.selectedDay];
    if (!day || day.exercises.length === 0) return false;

    const analytics = GYM_VISUALS
      ? GYM_VISUALS.computeAnalytics(state.schedule, DAYS_ORDER)
      : null;
    const dayStat = analytics
      ? analytics.perDay.find(d => d.id === state.selectedDay)
      : null;

    const totalSets = day.exercises.reduce((acc, ex) => acc + (Number(ex.sets) || 4), 0);
    const doneSets = day.exercises.reduce(
      (acc, ex) => acc + (ex.completedSets || []).filter(Boolean).length,
      0
    );

    const isTruncated = Boolean(options.isTruncated);
    const durationMs = getStopwatchElapsedMs();
    const durationText = formatStopwatchDurationText(durationMs);
    const journalInput = document.getElementById('session-journal-note');
    const sessionNote = Object.prototype.hasOwnProperty.call(options, 'customNote')
      ? String(options.customNote ?? '').trim()
      : String(state.journalNotesByDay?.[state.selectedDay] ?? journalInput?.value ?? '').trim();

    let totalRepsDone = 0;
    for (const ex of day.exercises) {
      const sets = Number(ex.sets) || 4;
      for (let s = 0; s < sets; s++) {
        if (isTruncated) {
          if (ex.completedSets && ex.completedSets[s]) {
            totalRepsDone += getExerciseSetReps(ex, s);
          }
        } else {
          totalRepsDone += getExerciseSetReps(ex, s);
        }
      }
    }

    const volumeKg = dayStat?.doneKg || 0;

    const nowISO = new Date().toISOString();
    const formattedDate = new Date().toLocaleDateString('es-PE', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const exercisesDetails = (day.exercises || []).map(ex => ({
      id: ex.id,
      name: ex.name,
      muscle: ex.muscle,
      equipment: ex.equipment,
      sets: Number(ex.sets) || 4,
      completedSetsCount: (ex.completedSets || []).filter(Boolean).length,
      loadText: ex.loadType === 'nivel' ? `Nivel ${Number(ex.loadValue) || 0}` : `${Number(ex.loadValue) || 0} kg`,
      setMode: ex.setMode || 'normal',
      targetRir: ex.targetRir || 'RIR 2'
    }));

    const finalSetsDone = isTruncated ? doneSets : (doneSets || totalSets);
    const completionRate = `${Math.round((finalSetsDone / (totalSets || 1)) * 100)}%`;

    const record = {
      id: `session-${Date.now()}`,
      dateISO: nowISO,
      completedAt: nowISO,
      formattedDate,
      dayId: state.selectedDay,
      dayName: day.dayName,
      title: day.title,
      muscleGroup: day.muscleGroup,
      status: isTruncated ? 'truncated' : 'completed',
      setsDone: finalSetsDone,
      setsPlanned: totalSets,
      completionRate,
      totalRepsDone,
      volumeKg,
      durationMs: durationMs,
      durationText: durationText,
      sessionNote,
      exercisesDetails
    };

    day.completedAt = nowISO;
    if (!isTruncated) {
      day.status = 'completed';
    }
    day.lastSessionRecord = deepClone(record);

    const prevCompletedCount = getTotalCompletedWorkoutsCount();

    state.history.unshift(record);
    state.totalCompletedDays = prevCompletedCount + (isTruncated ? 0 : 1);
    if (state.history.length > 30) {
      state.history.length = 30;
    }
    saveState();
    renderAll();
    const newCompletedCount = getTotalCompletedWorkoutsCount();
    checkAndTriggerTrophyUnlock(prevCompletedCount, newCompletedCount);
    const durMsg = durationText ? ` · ⏱️ ${durationText}` : '';
    if (!options.silent) {
      if (isTruncated) {
        showCelebrationToast(`⚠️ Sesión truncada registrada (${doneSets}/${totalSets} series)${durMsg}`);
      } else {
        showCelebrationToast(`🏆 Sesión de ${day.dayName} registrada en tu historial${durMsg}`);
        playCompletionTone();
      }
    }
    return true;
  }

  // Exception / Rescheduling Logic (Monday-Saturday -> Sunday)
  function moveDayToSunday(sourceDayId) {
    if (sourceDayId === 'domingo' || !state.schedule[sourceDayId]) return false;
    const sourceDay = state.schedule[sourceDayId];
    if (!sourceDay.exercises || sourceDay.exercises.length === 0) return false;

    const sunday = state.schedule.domingo;
    const movedExercises = deepClone(sourceDay.exercises);

    if (sunday.status === 'reprogrammed' && sunday.exercises.length > 0) {
      const existingIds = new Set(sunday.exercises.map(e => e.id));
      for (const ex of movedExercises) {
        const clonedId = existingIds.has(ex.id) ? `${ex.id}-dom` : ex.id;
        sunday.exercises.push({ ...ex, id: clonedId });
      }
      sunday.title = `${sunday.title} + ${sourceDay.title}`;
      sunday.muscleGroup = `${sunday.muscleGroup} · ${sourceDay.muscleGroup}`;
      sunday.estimatedMinutes = (sunday.estimatedMinutes || 45) + (sourceDay.estimatedMinutes || 45);
    } else {
      sunday.title = sourceDay.title;
      sunday.subtitle = sourceDay.subtitle;
      sunday.muscleGroup = sourceDay.muscleGroup;
      sunday.accentHue = sourceDay.accentHue;
      sunday.estimatedMinutes = sourceDay.estimatedMinutes || 55;
      sunday.exercises = movedExercises;
      sunday.status = 'reprogrammed';
      sunday.originalSourceDay = sourceDayId;
    }
    sunday.isRestDay = false;

    sourceDay.backupSnapshot = {
      title: sourceDay.title,
      subtitle: sourceDay.subtitle,
      muscleGroup: sourceDay.muscleGroup,
      estimatedMinutes: sourceDay.estimatedMinutes,
      exercises: deepClone(sourceDay.exercises)
    };
    sourceDay.status = 'skipped_to_sunday';
    sourceDay.title = '🌿 Día de descanso';
    sourceDay.subtitle = '🌿 Día de descanso';
    sourceDay.muscleGroup = '🌿 Día de descanso';
    sourceDay.exercises = [];
    sourceDay.estimatedMinutes = 0;
    sourceDay.isRestDay = true;

    saveState();
    renderAll();
    return true;
  }

  function shiftChainToSunday(startDayId) {
    const startIdx = DAYS_ORDER.indexOf(startDayId);
    if (startIdx < 0 || startIdx >= 6) return false;

    for (let i = 6; i > startIdx; i--) {
      const targetKey = DAYS_ORDER[i];
      const prevKey = DAYS_ORDER[i - 1];
      const prevDay = state.schedule[prevKey];
      const targetDay = state.schedule[targetKey];

      targetDay.title = prevDay.title;
      targetDay.subtitle = prevDay.subtitle;
      targetDay.muscleGroup = prevDay.muscleGroup;
      targetDay.accentHue = prevDay.accentHue;
      targetDay.estimatedMinutes = prevDay.estimatedMinutes;
      targetDay.exercises = deepClone(prevDay.exercises);
      targetDay.status = targetKey === 'domingo' ? 'reprogrammed' : 'shifted';
      targetDay.originalSourceDay = prevKey;
      targetDay.isRestDay = false;
    }

    const skippedDay = state.schedule[startDayId];
    skippedDay.status = 'skipped_to_sunday';
    skippedDay.title = '🌿 Día de descanso';
    skippedDay.subtitle = '🌿 Día de descanso';
    skippedDay.muscleGroup = '🌿 Día de descanso';
    skippedDay.estimatedMinutes = 0;
    skippedDay.exercises = [];
    skippedDay.isRestDay = true;

    saveState();
    renderAll();
    return true;
  }

  function swapDays(dayAId, dayBId) {
    const evaluation = evaluateDaySwap(dayAId, dayBId);
    if (!evaluation.canSwap) {
      showCelebrationToast(`⛔ ${evaluation.reason}`);
      return false;
    }

    const a = state.schedule[dayAId];
    const b = state.schedule[dayBId];

    const fields = ['title', 'subtitle', 'muscleGroup', 'accentHue', 'estimatedMinutes', 'exercises', 'status'];
    for (const f of fields) {
      const temp = deepClone(a[f]);
      a[f] = deepClone(b[f]);
      b[f] = temp;
    }

    [dayAId, dayBId].forEach(dayKey => {
      const d = state.schedule[dayKey];
      if (!d) return;
      d.isRestDay = !Array.isArray(d.exercises) || d.exercises.length === 0;
      delete d.backupSnapshot;
      if (d.isRestDay) {
        d.title = '🌿 Día de descanso';
        d.subtitle = '🌿 Día de descanso';
        d.muscleGroup = '🌿 Día de descanso';
        d.accentHue = 45;
        d.estimatedMinutes = 0;
        d.status = 'rest_backup';
        d.originalSourceDay = null;
      } else {
        if (d.muscleGroup && d.muscleGroup.includes('Día de descanso')) {
          const firstEx = d.exercises[0];
          d.muscleGroup = firstEx ? (firstEx.muscle || 'Entrenamiento') : 'Entrenamiento';
        }
        if (d.title && d.title.includes('Día de descanso')) {
          d.title = d.muscleGroup;
        }
        if (d.subtitle && d.subtitle.includes('Día de descanso')) {
          d.subtitle = 'Sesión de entrenamiento programada';
        }
        if (dayKey === 'domingo') {
          d.status = 'reprogrammed';
        } else if (d.status === 'rest_backup' || d.status === 'skipped_to_sunday') {
          d.status = 'shifted';
        }
      }
    });

    if (evaluation.needsRecalc && evaluation.recalculatedPlan) {
      for (const dayKey of DAYS_ORDER) {
        if (dayKey === dayAId || dayKey === dayBId) continue;
        if (isScheduleDayLocked(dayKey)) continue;
        const planned = evaluation.recalculatedPlan[dayKey];
        if (!planned) continue;
        if (planned.isRestDay) {
          state.schedule[dayKey].title = '🌿 Día de descanso';
          state.schedule[dayKey].subtitle = '🌿 Día de descanso';
          state.schedule[dayKey].muscleGroup = '🌿 Día de descanso';
          state.schedule[dayKey].accentHue = 45;
          state.schedule[dayKey].estimatedMinutes = 0;
          state.schedule[dayKey].exercises = [];
          state.schedule[dayKey].status = 'rest_backup';
          state.schedule[dayKey].isRestDay = true;
        } else {
          assignRoutineToDay(state.schedule[dayKey], planned, true);
        }
      }
    }

    enforceRestDaysCount();
    saveState();
    renderAll();
    if (evaluation.needsRecalc) {
      playScheduleRecalcAnimation();
      showCelebrationToast(`🔄 Intercambio aplicado y semana recalculada respetando descansos y días completados.`);
    } else {
      showCelebrationToast(`🔄 Intercambio aplicado entre ${a.dayName} y ${b.dayName}.`);
    }
    return true;
  }

  function revertSkippedDay(dayId) {
    const day = state.schedule[dayId];
    if (!day) return;
    if (day.backupSnapshot) {
      day.title = day.backupSnapshot.title;
      day.subtitle = day.backupSnapshot.subtitle;
      day.muscleGroup = day.backupSnapshot.muscleGroup;
      day.estimatedMinutes = day.backupSnapshot.estimatedMinutes;
      day.exercises = deepClone(day.backupSnapshot.exercises);
      day.status = 'normal';
      delete day.backupSnapshot;

      const sunday = state.schedule.domingo;
      if (sunday.originalSourceDay === dayId) {
        state.schedule.domingo = deepClone(GYM_DATA.INITIAL_SCHEDULE.domingo);
      }
      saveState();
      renderAll();
    } else {
      restoreOriginalSchedule();
    }
  }

  function restoreOriginalSchedule() {
    stopRestTimer();
    stopWarmupStepTimer();
    cancelTutStopwatch();
    resetSessionStopwatch();
    const fresh = createInitialState();
    state.schedule = fresh.schedule;
    state.workoutWarmupCompletedByDay = {};
    state.activeWarmupStepByDay = {};
    state.warmupByDay = {};
    state.sessionStopwatchByDay = {};
    saveState();
    renderAll();
  }

  function openRestoreDaysDialog() {
    const dialog = document.getElementById('restore-days-dialog');
    if (dialog) dialog.returnValue = '';
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') {
      try { dialog.showModal(); } catch (_) { dialog.hidden = false; dialog.setAttribute('open', ''); }
    } else {
      dialog.hidden = false;
      dialog.setAttribute('open', '');
    }
  }

  function closeRestoreDaysDialog() {
    const dialog = document.getElementById('restore-days-dialog');
    if (!dialog) return;
    if (typeof dialog.close === 'function') {
      try { dialog.close(); } catch (_) {}
    } else {
      dialog.hidden = true;
      dialog.removeAttribute('open');
    }
  }

  function restoreSelectedDays(daysList) {
    if (!Array.isArray(daysList) || daysList.length === 0) return 0;
    const fresh = createInitialState();
    let count = 0;
    for (const dayKey of daysList) {
      if (DAYS_ORDER.includes(dayKey) && fresh.schedule[dayKey]) {
        state.schedule[dayKey] = deepClone(fresh.schedule[dayKey]);
        if (state.workoutWarmupCompletedByDay) {
          delete state.workoutWarmupCompletedByDay[dayKey];
        }
        if (state.warmupByDay) delete state.warmupByDay[dayKey];
        if (state.activeWarmupStepByDay) delete state.activeWarmupStepByDay[dayKey];
        if (stopwatchState.dayId === dayKey) {
          stopRestTimer(); stopWarmupStepTimer(); cancelTutStopwatch(); resetSessionStopwatch();
        }
        if (state.sessionStopwatchByDay) delete state.sessionStopwatchByDay[dayKey];
        count++;
      }
    }
    saveState();
    renderAll();
    showCelebrationToast(`🗓️ ${count} día(s) restablecido(s) a los valores originales`);
    return count;
  }

  function extractMuscleKeywords(text = '', exercises = []) {
    const textClean = String(text || '').replace(/b[ií]ceps\s+femoral/gi, 'isquiotibial').toLowerCase();
    const exPrimaryList = (exercises || []).map(e => {
      const m = String(e?.muscle || '').replace(/b[ií]ceps\s+femoral/gi, 'isquiotibial').toLowerCase();
      return m.split(/\s+y\s+core\b|\s*\(/)[0];
    }).join(' ');
    const raw = `${textClean} ${exPrimaryList}`;

    const categories = new Set();
    if (/pecho|pectoral/.test(raw)) categories.add('pecho');
    if (/espalda|dorsal/.test(raw)) categories.add('espalda');
    if (/pierna|glúteo|gluteo|cuádriceps|cuadriceps|femoral|isquio|gemelo|pantorrilla|isquiotibial|aductor|abductor|sóleo|soleo/.test(raw)) categories.add('piernas');
    if (/hombro|deltoide/.test(raw)) categories.add('hombros');
    if (/b[ií]ceps/.test(raw)) categories.add('biceps');
    if (/tr[ií]ceps/.test(raw)) categories.add('triceps');
    if (/\bbrazos?\b/.test(textClean)) {
      categories.add('biceps');
      categories.add('triceps');
    }
    if (/core|abdomen|abdominal/.test(textClean) || (exercises || []).some(e => /^(recto abdominal|abdomen|abdominal|core|oblicuo|plancha)/i.test(String(e?.muscle || '').trim()))) {
      categories.add('core');
    }
    return categories;
  }

  function isScheduleDayLocked(dayId) {
    const d = state.schedule?.[dayId];
    if (!d || !Array.isArray(d.exercises) || d.exercises.length === 0) return false;
    return isDayCompleted(dayId) || d.status === 'completed';
  }

  function hasMuscleOverlap(dayOrObjA, dayOrObjB) {
    if (!dayOrObjA || !dayOrObjB) return [];
    const exA = Array.isArray(dayOrObjA.exercises) ? dayOrObjA.exercises : [];
    const exB = Array.isArray(dayOrObjB.exercises) ? dayOrObjB.exercises : [];
    if (exA.length === 0 || exB.length === 0) return [];
    const kwA = extractMuscleKeywords(dayOrObjA.muscleGroup || dayOrObjA.title, exA);
    const kwB = extractMuscleKeywords(dayOrObjB.muscleGroup || dayOrObjB.title, exB);
    return [...kwA].filter(k => kwB.has(k));
  }

  function findRecoveryConflictForSlot(targetSlotId, candidateDayObj, scheduleSnapshot = state.schedule, options = {}) {
    if (!candidateDayObj || !Array.isArray(candidateDayObj.exercises) || candidateDayObj.exercises.length === 0) {
      return null;
    }
    const ignoreDayKeys = new Set(options.ignoreDayKeys || []);
    const candidateKeywords = extractMuscleKeywords(candidateDayObj.muscleGroup || candidateDayObj.title, candidateDayObj.exercises);
    if (candidateKeywords.size === 0) return null;

    const todayKey = detectDefaultDay();
    const todayIdx = DAYS_ORDER.indexOf(todayKey);
    const targetIdx = DAYS_ORDER.indexOf(targetSlotId);
    const targetDayName = state.schedule?.[targetSlotId]?.dayName || targetSlotId;
    const daysForwardFromToday = (targetIdx - todayIdx + 7) % 7;

    const now = Date.now();
    for (const record of state.history || []) {
      if (record.status !== 'completed' && record.status !== 'truncated') continue;
      const recordMs = new Date(record.dateISO || record.completedAt).getTime();
      if (!Number.isFinite(recordMs)) continue;
      const hoursSince = Math.max(0, Math.round((now - recordMs) / 3600000));
      const estimatedHoursAtTarget = hoursSince + daysForwardFromToday * 24;
      if (estimatedHoursAtTarget < 48) {
        const recordKeywords = extractMuscleKeywords(record.muscleGroup, record.exercisesDetails || []);
        const overlap = [...candidateKeywords].filter(k => recordKeywords.has(k));
        if (overlap.length > 0) {
          const hoursRemaining = Math.max(1, 48 - estimatedHoursAtTarget);
          return {
            reason: `No se puede programar ${candidateDayObj.muscleGroup} en ${targetDayName}: ese grupo muscular se entrenó hace ${hoursSince}h (${record.dayName || 'sesión reciente'}, ${record.title}) y aún faltan ${hoursRemaining}h para completar las 48h de descanso.`,
            hoursSince,
            hoursRemaining
          };
        }
      }
    }

    for (const cKey of DAYS_ORDER) {
      if (cKey === targetSlotId || ignoreDayKeys.has(cKey)) continue;
      if (!isScheduleDayLocked(cKey)) continue;
      const cDay = scheduleSnapshot[cKey];
      const cIdx = DAYS_ORDER.indexOf(cKey);
      const forwardDist = (targetIdx - cIdx + 7) % 7;
      const backwardDist = (cIdx - targetIdx + 7) % 7;
      if (forwardDist === 1 || backwardDist === 1) {
        const cKeywords = extractMuscleKeywords(cDay.muscleGroup || cDay.title, cDay.exercises);
        const overlap = [...candidateKeywords].filter(k => cKeywords.has(k));
        if (overlap.length > 0) {
          const relationText = forwardDist === 1
            ? `el día anterior (${cDay.dayName}, ${cDay.title})`
            : `el día siguiente ya completado (${cDay.dayName}, ${cDay.title})`;
          return {
            reason: `No se puede programar ${candidateDayObj.muscleGroup} en ${targetDayName} porque coincide sin descanso con ${relationText}, el cual ya fue completado (requiere mínimo 48h de recuperación).`,
            hoursSince: 24,
            hoursRemaining: 24
          };
        }
      }
    }

    return null;
  }

  function hasAdjacentMuscleConflictInPlan(planByDay) {
    for (let i = 0; i < DAYS_ORDER.length; i++) {
      const kA = DAYS_ORDER[i];
      const kB = DAYS_ORDER[(i + 1) % DAYS_ORDER.length];
      const overlap = hasMuscleOverlap(planByDay[kA], planByDay[kB]);
      if (overlap.length > 0) {
        return { dayA: kA, dayB: kB, overlap };
      }
    }
    return null;
  }

  function solveHarmonicRoutineAssignment(fixedSlots, freeDayKeys, freeRoutines, options = {}) {
    const scheduleSnapshot = options.scheduleSnapshot || state.schedule;
    const basePlan = {};
    for (const k of DAYS_ORDER) {
      if (fixedSlots[k]) {
        basePlan[k] = fixedSlots[k];
      }
    }

    // Si hay slots libres y coinciden en cantidad, primero verificar si el orden natural/actual ya es 100% libre de conflictos
    if (freeDayKeys.length === freeRoutines.length) {
      const naturalPlan = { ...basePlan };
      let naturalValid = true;
      for (let i = 0; i < freeDayKeys.length; i++) {
        const dKey = freeDayKeys[i];
        const routine = freeRoutines[i];
        if (!routine) { naturalValid = false; break; }
        naturalPlan[dKey] = routine;
        if (findRecoveryConflictForSlot(dKey, routine, scheduleSnapshot)) {
          naturalValid = false;
          break;
        }
      }
      if (naturalValid && !hasAdjacentMuscleConflictInPlan(naturalPlan)) {
        return { plan: naturalPlan, needsRecalc: false };
      }
    }

    if (freeDayKeys.length === 0) {
      if (hasAdjacentMuscleConflictInPlan(basePlan)) return null;
      return { plan: basePlan, needsRecalc: false };
    }

    const used = Array(freeRoutines.length).fill(false);
    const currentPlan = { ...basePlan };
    let bestPlan = null;
    let bestDisplacement = Infinity;

    function checkNeighborsForSlot(slotKey, candidateRoutine) {
      const idx = DAYS_ORDER.indexOf(slotKey);
      const prevKey = DAYS_ORDER[(idx - 1 + DAYS_ORDER.length) % DAYS_ORDER.length];
      const nextKey = DAYS_ORDER[(idx + 1) % DAYS_ORDER.length];
      if (currentPlan[prevKey] && hasMuscleOverlap(currentPlan[prevKey], candidateRoutine).length > 0) {
        return false;
      }
      if (currentPlan[nextKey] && hasMuscleOverlap(currentPlan[nextKey], candidateRoutine).length > 0) {
        return false;
      }
      return !findRecoveryConflictForSlot(slotKey, candidateRoutine, scheduleSnapshot);
    }

    function backtrack(pos, displacement) {
      if (displacement >= bestDisplacement) return;
      if (pos === freeDayKeys.length) {
        if (!hasAdjacentMuscleConflictInPlan(currentPlan)) {
          bestPlan = { ...currentPlan };
          bestDisplacement = displacement;
        }
        return;
      }

      const slotKey = freeDayKeys[pos];
      for (let rIdx = 0; rIdx < freeRoutines.length; rIdx++) {
        if (used[rIdx]) continue;
        const routine = freeRoutines[rIdx];
        if (!checkNeighborsForSlot(slotKey, routine)) continue;
        used[rIdx] = true;
        currentPlan[slotKey] = routine;
        const stepCost = rIdx === pos ? 0 : 1;
        backtrack(pos + 1, displacement + stepCost);
        delete currentPlan[slotKey];
        used[rIdx] = false;
      }
    }

    backtrack(0, 0);
    if (!bestPlan) return null;
    return { plan: bestPlan, needsRecalc: true };
  }

  function evaluateDaySwap(dayAId, dayBId) {
    const a = state.schedule?.[dayAId];
    const b = state.schedule?.[dayBId];
    if (!a || !b || dayAId === dayBId) {
      return {
        canSwap: false,
        reason: 'Selecciona dos días distintos de la semana para realizar el intercambio.',
        needsRecalc: false,
        recalculatedPlan: null
      };
    }

    if (isScheduleDayLocked(dayAId)) {
      return {
        canSwap: false,
        reason: `No puedes intercambiar ${a.dayName} (${a.title}) porque ese entrenamiento ya fue completado y registrado.`,
        needsRecalc: false,
        recalculatedPlan: null
      };
    }

    if (isScheduleDayLocked(dayBId)) {
      return {
        canSwap: false,
        reason: `No puedes intercambiar con ${b.dayName} (${b.title}) porque ese entrenamiento ya fue completado y registrado.`,
        needsRecalc: false,
        recalculatedPlan: null
      };
    }

    const aIsRest = isRestDay(dayAId);
    const bIsRest = isRestDay(dayBId);
    if (aIsRest && bIsRest) {
      return {
        canSwap: false,
        reason: `Ambos días (${a.dayName} y ${b.dayName}) son días de descanso; no hay entrenamiento que intercambiar.`,
        needsRecalc: false,
        recalculatedPlan: null
      };
    }

    // 1. Verificar descanso biológico de 48h (historial reciente y días completados adyacentes) para los dos destinos
    const conflictIntoA = findRecoveryConflictForSlot(dayAId, b, state.schedule, { ignoreDayKeys: [dayBId] });
    if (conflictIntoA) {
      return {
        canSwap: false,
        reason: conflictIntoA.reason,
        needsRecalc: false,
        recalculatedPlan: null
      };
    }

    const conflictIntoB = findRecoveryConflictForSlot(dayBId, a, state.schedule, { ignoreDayKeys: [dayAId] });
    if (conflictIntoB) {
      return {
        canSwap: false,
        reason: conflictIntoB.reason,
        needsRecalc: false,
        recalculatedPlan: null
      };
    }

    // 2. Construir el mapa del calendario después del intercambio directo
    const restEntry = {
      title: '🌿 Día de descanso',
      subtitle: '🌿 Día de descanso',
      muscleGroup: '🌿 Día de descanso',
      accentHue: 45,
      estimatedMinutes: 0,
      exercises: [],
      isRestDay: true
    };

    const fixedSlots = {};
    fixedSlots[dayAId] = bIsRest ? deepClone(restEntry) : { ...deepClone(b), isRestDay: false };
    fixedSlots[dayBId] = aIsRest ? deepClone(restEntry) : { ...deepClone(a), isRestDay: false };

    const freeDayKeys = [];
    const freeRoutines = [];
    for (const k of DAYS_ORDER) {
      if (k === dayAId || k === dayBId) continue;
      if (isScheduleDayLocked(k) || isRestDay(k)) {
        fixedSlots[k] = isRestDay(k) ? deepClone(restEntry) : { ...deepClone(state.schedule[k]), isRestDay: false };
      } else {
        freeDayKeys.push(k);
        freeRoutines.push({ ...deepClone(state.schedule[k]), isRestDay: false });
      }
    }

    // 3. Verificar si los slots fijos (intercambiados + completados + descansos) chocan directamente entre sí
    for (let i = 0; i < DAYS_ORDER.length; i++) {
      const k1 = DAYS_ORDER[i];
      const k2 = DAYS_ORDER[(i + 1) % DAYS_ORDER.length];
      if (fixedSlots[k1] && fixedSlots[k2]) {
        const overlap = hasMuscleOverlap(fixedSlots[k1], fixedSlots[k2]);
        if (overlap.length > 0) {
          const d1Name = state.schedule[k1].dayName;
          const d2Name = state.schedule[k2].dayName;
          return {
            canSwap: false,
            reason: `No se puede intercambiar ${a.dayName} con ${b.dayName} porque dejaría el mismo grupo muscular (${overlap.join(', ')}) en días seguidos (${d1Name} y ${d2Name}) sin completar el descanso necesario.`,
            needsRecalc: false,
            recalculatedPlan: null
          };
        }
      }
    }

    // 4. Resolver y recalcular armónicamente los demás días no completados si hubo colisión vecina
    const solved = solveHarmonicRoutineAssignment(fixedSlots, freeDayKeys, freeRoutines, { scheduleSnapshot: state.schedule });
    if (!solved) {
      return {
        canSwap: false,
        reason: `No es posible intercambiar ${a.dayName} con ${b.dayName} respetando los días ya completados, el día de descanso y la regla de no repetir músculos sin descanso.`,
        needsRecalc: false,
        recalculatedPlan: null
      };
    }

    return {
      canSwap: true,
      reason: solved.needsRecalc
        ? `Intercambiarás ${getSwapDayLabel(a)} con ${getSwapDayLabel(b)} y se recalculará el resto de días pendientes para evitar repetir músculos seguidos.`
        : `Intercambiarás ${getSwapDayLabel(a)} con ${getSwapDayLabel(b)}.`,
      needsRecalc: solved.needsRecalc,
      recalculatedPlan: solved.plan
    };
  }

  function evaluateMuscleRecoveryForMove(sourceDayId = state.selectedDay) {
    const currentRealDay = detectDefaultDay();
    const targetDay = state.schedule ? state.schedule[currentRealDay] : null;
    const sourceDay = state.schedule ? state.schedule[sourceDayId] : null;

    if (!sourceDay) {
      return { canMove: false, reason: 'Día de entrenamiento no encontrado.', hoursSince: 0, hoursRequired: 48, hoursRemaining: 48 };
    }

    // 1. Si el día de origen ya fue culminado en este ciclo
    if (isDayCompleted(sourceDayId)) {
      return {
        canMove: false,
        reason: `El entrenamiento de ${sourceDay.dayName} (${sourceDay.title}) ya fue completado y registrado. No puedes repetir una sesión que ya ha sido finalizada.`,
        hoursSince: 0,
        hoursRequired: 48,
        hoursRemaining: 48,
        conflictMuscle: sourceDay.muscleGroup
      };
    }

    const sourceKeywords = extractMuscleKeywords(sourceDay.muscleGroup, sourceDay.exercises);

    // 2. Si hoy ya culminó el entrenamiento y comparte el mismo músculo o sin descanso
    if (isDayCompleted(currentRealDay)) {
      const targetKeywords = extractMuscleKeywords(targetDay?.muscleGroup, targetDay?.exercises);
      const hasOverlapWithToday = [...sourceKeywords].some(k => targetKeywords.has(k));
      if (hasOverlapWithToday) {
        return {
          canMove: false,
          reason: `Ya has estimulado este grupo muscular en el entrenamiento culminado de hoy (${targetDay?.title}). Requiere al menos 48h de recuperación biológica.`,
          hoursSince: 0,
          hoursRequired: 48,
          hoursRemaining: 48,
          conflictMuscle: targetDay?.muscleGroup
        };
      }
      return {
        canMove: false,
        reason: `El entrenamiento de hoy (${targetDay?.dayName}, ${targetDay?.title}) ya fue completado y registrado. No puedes sobrescribir una sesión culminada.`,
        hoursSince: 0,
        hoursRequired: 48,
        hoursRemaining: 48,
        conflictMuscle: targetDay?.muscleGroup
      };
    }

    // 3. Evaluar historial de entrenamientos terminados
    const history = state.history || [];
    const now = Date.now();

    for (const record of history) {
      if (record.status !== 'completed' && record.status !== 'truncated') continue;
      const recordDate = new Date(record.dateISO).getTime();
      const hoursSince = Math.max(0, Math.round((now - recordDate) / (3600 * 1000)));

      if (hoursSince < 48) {
        const recordKeywords = extractMuscleKeywords(record.muscleGroup, record.exercisesDetails || []);
        const hasOverlap = [...sourceKeywords].some(k => recordKeywords.has(k));
        if (hasOverlap) {
          const hoursRemaining = Math.max(1, 48 - hoursSince);
          return {
            canMove: false,
            reason: `El grupo muscular (${sourceDay.muscleGroup}) fue entrenado hace ${hoursSince}h (${record.dayName || 'Sesión reciente'}, ${record.title}). Se requieren al menos 48h de descanso continuo para regenerar miofibrillas, reponer glucógeno y evitar tendinopatías o sobreentrenamiento.`,
            hoursSince,
            hoursRequired: 48,
            hoursRemaining,
            conflictMuscle: record.muscleGroup,
            lastTrainedDate: record.dateISO
          };
        }
      }
    }

    // 4. Evaluar días completados en el schedule actual si no estuvieran en history (ej. ayer)
    for (const dKey of DAYS_ORDER) {
      if (dKey === sourceDayId || dKey === currentRealDay) continue;
      if (isDayCompleted(dKey)) {
        const d = state.schedule[dKey];
        const dKeywords = extractMuscleKeywords(d.muscleGroup, d.exercises);
        const hasOverlap = [...sourceKeywords].some(k => dKeywords.has(k));
        if (hasOverlap) {
          const todayIdx = DAYS_ORDER.indexOf(currentRealDay);
          const dIdx = DAYS_ORDER.indexOf(dKey);
          let diffDays = (todayIdx - dIdx + 7) % 7;
          if (diffDays === 0) diffDays = 7;
          const estHours = diffDays * 24;

          if (estHours < 48) {
            const hoursRemaining = Math.max(1, 48 - estHours);
            return {
              canMove: false,
              reason: `El grupo muscular (${sourceDay.muscleGroup}) coincide con el entrenado en ${d.dayName} (${d.title}), el cual ya fue culminado hace ~${estHours}h. Faltan ${hoursRemaining}h para alcanzar las 48h de recuperación biológica.`,
              hoursSince: estHours,
              hoursRequired: 48,
              hoursRemaining,
              conflictMuscle: d.muscleGroup
            };
          }
        }
      }
    }

    return {
      canMove: true,
      reason: `El grupo muscular cuenta con descanso óptimo (≥ 48h). Las fibras musculares y reservas energéticas están 100% recuperadas para un estímulo de hipertrofia.`,
      hoursSince: 48,
      hoursRequired: 48,
      hoursRemaining: 0,
      conflictMuscle: null
    };
  }

  function openMoveMuscleDialog(sourceDayId) {
    const dialog = document.getElementById('move-muscle-confirm-dialog');
    if (dialog) dialog.returnValue = '';
    if (!dialog) return;

    const currentRealDay = detectDefaultDay();
    const sourceDay = state.schedule[sourceDayId];
    const targetDay = state.schedule[currentRealDay];

    const muscleEl = document.getElementById('move-target-muscle');
    const sourceEl = document.getElementById('move-source-day');
    const currentEl = document.getElementById('move-current-day');
    const recoveryAlert = document.getElementById('move-muscle-recovery-alert');
    const btnConfirm = document.getElementById('btn-confirm-move-muscle');
    const moveDesc = document.getElementById('move-muscle-desc');

    if (muscleEl && sourceDay) muscleEl.textContent = sourceDay.muscleGroup;
    if (sourceEl && sourceDay) sourceEl.textContent = `${sourceDay.dayName} (${sourceDay.title})`;
    if (currentEl && targetDay) currentEl.textContent = `${targetDay.dayName} (Hoy)`;

    const recovery = evaluateMuscleRecoveryForMove(sourceDayId);

    if (recoveryAlert) {
      if (!recovery.canMove) {
        recoveryAlert.innerHTML = `
          <div class="recovery-status-badge is-blocked">
            <span class="recovery-status-icon">⛔</span>
            <div>
              <strong class="recovery-status-title">MOVIMIENTO BLOQUEADO POR FALTA DE DESCANSO</strong>
              <p class="recovery-status-desc">${escapeHtml(recovery.reason)}</p>
              <div class="recovery-metrics-row">
                <span>⏱️ Descanso transcurrido: <strong>${escapeHtml(recovery.hoursSince)}h</strong></span>
                <span>🛑 Mínimo requerido: <strong>${escapeHtml(recovery.hoursRequired)}h</strong></span>
                <span class="recovery-lacking">Faltan descansar: <strong>${escapeHtml(recovery.hoursRemaining)}h</strong></span>
              </div>
            </div>
          </div>
        `;
        if (btnConfirm) {
          btnConfirm.disabled = true;
          btnConfirm.classList.add('btn-blocked');
          btnConfirm.textContent = '⛔ Movimiento Bloqueado (Falta Descanso)';
        }
        if (moveDesc) {
          moveDesc.textContent = 'Este grupo muscular no puede moverse hoy porque aún no ha completado el descanso biomecánico necesario.';
        }
      } else {
        recoveryAlert.innerHTML = `
          <div class="recovery-status-badge is-ready">
            <span class="recovery-status-icon">✓</span>
            <div>
              <strong class="recovery-status-title">RECUPERACIÓN BIOMECÁNICA COMPLETA</strong>
              <p class="recovery-status-desc">${escapeHtml(recovery.reason)}</p>
              <div class="recovery-metrics-row">
                <span>⏱️ Descanso completado: <strong>≥ 48h</strong></span>
                <span>💪 Músculo apto para hipertrofia</span>
              </div>
            </div>
          </div>
        `;
        if (btnConfirm) {
          btnConfirm.disabled = false;
          btnConfirm.classList.remove('btn-blocked');
          btnConfirm.textContent = '✓ Sí, Modificar y Actualizar Calendario';
        }
        if (moveDesc) {
          moveDesc.textContent = '¿Deseas entrenar este grupo muscular el día de hoy?';
        }
      }
    }

    if (typeof dialog.showModal === 'function') {
      try { dialog.showModal(); } catch (_) { dialog.hidden = false; dialog.setAttribute('open', ''); }
    } else {
      dialog.hidden = false;
      dialog.setAttribute('open', '');
    }
  }

  function closeMoveMuscleDialog() {
    const dialog = document.getElementById('move-muscle-confirm-dialog');
    if (!dialog) return;
    if (typeof dialog.close === 'function') {
      try { dialog.close(); } catch (_) {}
    } else {
      dialog.hidden = true;
      dialog.removeAttribute('open');
    }
  }

  function openSwitchRestConfirmDialog() {
    const dialog = document.getElementById('switch-rest-confirm-dialog');
    if (dialog) dialog.returnValue = '';
    if (!dialog) return;

    const currentRealDay = detectDefaultDay();
    const day = state.schedule[currentRealDay];
    if (!day) return;

    if (isRestDay(currentRealDay)) {
      showCelebrationToast('ℹ️ Hoy ya es tu día de descanso programado.');
      return;
    }

    if (isScheduleDayLocked(currentRealDay)) {
      showCelebrationToast(`⛔ Hoy (${day.dayName}) ya completaste tu entrenamiento; no puedes cambiarlo a día de descanso.`);
      return;
    }

    const currentRestDays = DAYS_ORDER.filter(k => isRestDay(k) && k !== currentRealDay);
    const activatedDayNames = currentRestDays.map(k => state.schedule[k]?.dayName || k).join(', ') || 'Domingo';

    const currentDayEl = document.getElementById('switch-rest-current-day-name');
    const activatedDayEl = document.getElementById('switch-rest-activated-day-name');

    if (currentDayEl) {
      currentDayEl.textContent = `${day.dayName} (${day.title})`;
    }
    if (activatedDayEl) {
      activatedDayEl.textContent = activatedDayNames;
    }

    if (typeof dialog.showModal === 'function') {
      try { dialog.showModal(); } catch (_) { dialog.hidden = false; dialog.setAttribute('open', ''); }
    } else {
      dialog.hidden = false;
      dialog.setAttribute('open', '');
    }
  }

  function closeSwitchRestConfirmDialog() {
    const dialog = document.getElementById('switch-rest-confirm-dialog');
    if (!dialog) return;
    if (typeof dialog.close === 'function') {
      try { dialog.close(); } catch (_) {}
    } else {
      dialog.hidden = true;
      dialog.removeAttribute('open');
    }
  }

  function moveMuscleToCurrentDay(sourceDayId = state.selectedDay) {
    const todayId = detectDefaultDay();
    if (sourceDayId === todayId) return false;

    const recovery = evaluateMuscleRecoveryForMove(sourceDayId);
    if (!recovery.canMove) {
      showCelebrationToast(`⛔ Bloqueado: ${recovery.reason}`);
      return false;
    }

    rebalanceWeeklyScheduleEngine({
      movedSourceDayId: sourceDayId,
      movedTargetDayId: todayId,
      action: 'move_muscle'
    });

    state.selectedDay = todayId;
    saveState();
    renderAll();
    playScheduleRecalcAnimation();
    showCelebrationToast(`🔄 Músculo ${state.schedule[todayId].muscleGroup} asignado a hoy (${state.schedule[todayId].dayName}). Calendario semanal actualizado.`);
    return true;
  }

  // =========================================================================
  // GESTIÓN ESTRICTA DE DÍAS DE DESCANSO, RECÁLCULO Y ANIMACIÓN DE HORARIOS
  // =========================================================================

  function enforceRestDaysCount() {
    const targetTrainingDays = Number(state.userProfile?.daysPerWeek) || 6;
    const targetRestDays = Math.max(1, 7 - targetTrainingDays);

    const currentRestDayKeys = DAYS_ORDER.filter(isRestDay);
    if (currentRestDayKeys.length > targetRestDays) {
      const surplusCount = currentRestDayKeys.length - targetRestDays;
      const masterRoutines = getCanonicalWeeklyRoutines();
      const activeTitles = new Set(DAYS_ORDER.filter(k => !isRestDay(k)).map(k => state.schedule[k].title));
      const unusedRoutines = masterRoutines.filter(r => !activeTitles.has(r.title));

      for (let i = 0; i < surplusCount; i++) {
        const dayToRestore = currentRestDayKeys[i];
        const routineToAssign = unusedRoutines[i] || masterRoutines[i % masterRoutines.length];
        if (routineToAssign) {
          assignRoutineToDay(state.schedule[dayToRestore], routineToAssign, false);
        }
      }
    }
  }

  function assignRoutineToDay(dayObj, routine, isShifted) {
    if (!dayObj || !routine) return;
    dayObj.title = routine.title;
    dayObj.subtitle = routine.subtitle || '';
    dayObj.muscleGroup = routine.muscleGroup;
    dayObj.accentHue = routine.accentHue || 160;
    dayObj.estimatedMinutes = routine.estimatedMinutes || 55;
    dayObj.exercises = deepClone(routine.exercises).map(ex => ({
      ...ex,
      completedSets: Array.from({ length: Number(ex.sets) || 4 }, () => false)
    }));
    dayObj.status = isShifted ? 'shifted' : 'normal';
    dayObj.isRestDay = false;
  }

  function playScheduleRecalcAnimation() {
    const container = document.getElementById('schedule-fx-container');
    if (!container) return;

    triggerHaptic([45, 65, 80, 50, 95]);
    playCompletionTone();

    const tabsList = document.getElementById('day-tabs-list');
    if (tabsList) {
      tabsList.classList.remove('is-schedule-animating');
      void tabsList.offsetWidth;
      tabsList.classList.add('is-schedule-animating');
      setTimeout(() => {
        tabsList.classList.remove('is-schedule-animating');
      }, 1300);
    }

    const anchor = document.createElement('div');
    anchor.className = 'fx-origin-anchor fx-weights-explosion-origin';

    // 1. Anillos de choque de fuerza metálica y energía
    const ringColors = ['#f59e0b', '#38bdf8', '#ef4444', '#34d399'];
    ringColors.forEach(color => {
      const ring = document.createElement('div');
      ring.className = 'fx-energy-ring';
      ring.style.setProperty('--ring-color', color);
      anchor.appendChild(ring);
    });

    // 2. EXPLOSIÓN DE PESAS DE GIMNASIO (Mancuernas, Discos Olímpicos y Pesas Rusas en 360°)
    const weightDefs = [
      { type: 'fx-dumbbell', symbol: '🏋️', size: 44, glow: 'rgba(56, 189, 248, 0.9)' },
      { type: 'fx-plate', text: '20KG', size: 42, glow: 'rgba(245, 158, 11, 0.9)' },
      { type: 'fx-kettlebell', symbol: '🪨', size: 40, glow: 'rgba(239, 68, 68, 0.85)' },
      { type: 'fx-dumbbell', symbol: '🦾', size: 42, glow: 'rgba(52, 211, 153, 0.85)' },
      { type: 'fx-plate', text: '25KG', size: 46, glow: 'rgba(245, 158, 11, 0.95)' },
      { type: 'fx-plate', text: '15KG', size: 38, glow: 'rgba(251, 191, 36, 0.85)' },
      { type: 'fx-dumbbell', symbol: '🏋️‍♂️', size: 44, glow: 'rgba(168, 85, 247, 0.85)' },
      { type: 'fx-plate', text: '10KG', size: 34, glow: 'rgba(245, 158, 11, 0.8)' }
    ];

    const totalWeights = 16;
    for (let i = 0; i < totalWeights; i++) {
      const wDef = weightDefs[i % weightDefs.length];
      const item = document.createElement('div');
      item.className = `fx-weight-item ${wDef.type}`;
      if (wDef.text) {
        item.textContent = wDef.text;
      } else {
        item.textContent = wDef.symbol;
      }

      const angle = (i / totalWeights) * 2 * Math.PI + (Math.random() * 0.25 - 0.12);
      const distance = 110 + Math.random() * 160;
      const destX = Math.round(Math.cos(angle) * distance);
      const destY = Math.round(Math.sin(angle) * distance) - 20;
      const spinDeg = Math.round((Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 360));
      const dur = (0.95 + Math.random() * 0.45).toFixed(2);

      item.style.setProperty('--dest-x', `${destX}px`);
      item.style.setProperty('--dest-y', `${destY}px`);
      item.style.setProperty('--spin-deg', `${spinDeg}deg`);
      item.style.setProperty('--weight-size', `${wDef.size}px`);
      item.style.setProperty('--weight-glow', wDef.glow);
      item.style.setProperty('--weight-dur', `${dur}s`);

      anchor.appendChild(item);
    }

    // 3. Chispas doradas de impacto
    const sparkCount = 14;
    for (let i = 0; i < sparkCount; i++) {
      const spark = document.createElement('div');
      spark.className = 'fx-firework-spark';
      const angle = (i / sparkCount) * 2 * Math.PI;
      const dist = 70 + Math.random() * 130;
      spark.style.setProperty('--dest-x', `${Math.round(Math.cos(angle) * dist)}px`);
      spark.style.setProperty('--dest-y', `${Math.round(Math.sin(angle) * dist)}px`);
      spark.style.setProperty('--spark-color', '#fbbf24');
      spark.style.setProperty('--spark-size', `${7 + Math.floor(Math.random() * 6)}px`);
      spark.style.setProperty('--spark-dur', `${(0.7 + Math.random() * 0.4).toFixed(2)}s`);
      anchor.appendChild(spark);
    }

    // 4. Burbujas de choque de impacto
    const bubbleCount = 10;
    for (let i = 0; i < bubbleCount; i++) {
      const bubble = document.createElement('div');
      bubble.className = 'fx-bubble';
      bubble.style.setProperty('--dest-x', `${Math.round((Math.random() - 0.5) * 220)}px`);
      bubble.style.setProperty('--dest-y', `${-Math.round(60 + Math.random() * 140)}px`);
      bubble.style.setProperty('--bubble-tint', 'rgba(245, 158, 11, 0.5)');
      bubble.style.setProperty('--bubble-glow', 'rgba(245, 158, 11, 0.7)');
      bubble.style.setProperty('--bubble-size', `${20 + Math.floor(Math.random() * 16)}px`);
      bubble.style.setProperty('--bubble-dur', `${(0.85 + Math.random() * 0.4).toFixed(2)}s`);
      anchor.appendChild(bubble);
    }

    container.appendChild(anchor);

    setTimeout(() => {
      if (anchor.parentNode === container) {
        container.removeChild(anchor);
      }
    }, 1450);
  }

  // =========================================================================
  // MOTOR DE DISTRIBUCIÓN SEMANAL ARMÓNICA Y BIOMECÁNICA (HARMONIC GYM ENGINE)
  // =========================================================================

  function getCanonicalWeeklyRoutines() {
    const targetTrainingDays = Number(state.userProfile?.daysPerWeek) || 6;
    const baseSchedule = (GYM_VISUALS && typeof GYM_VISUALS.generatePersonalizedSchedule === 'function')
      ? GYM_VISUALS.generatePersonalizedSchedule(state.userProfile || {}, GYM_DATA.INITIAL_SCHEDULE)
      : GYM_DATA.INITIAL_SCHEDULE;

    const routines = [];
    const seenTitles = new Set();

    for (const k of DAYS_ORDER) {
      const d = baseSchedule[k];
      if (d && Array.isArray(d.exercises) && d.exercises.length > 0 && !d.muscleGroup.includes('Día de descanso')) {
        const cleanTitle = d.title.replace(/\s*\(Recorrido.*?\)/g, '').replace(/\s*\(Reprogramado.*?\)/g, '').replace(/\s*\(Recuperado.*?\)/g, '').trim();
        if (!seenTitles.has(cleanTitle)) {
          seenTitles.add(cleanTitle);
          routines.push({
            canonicalDayKey: k,
            title: cleanTitle,
            subtitle: d.subtitle || '',
            muscleGroup: d.muscleGroup,
            accentHue: d.accentHue || 160,
            estimatedMinutes: d.estimatedMinutes || 55,
            exercises: deepClone(d.exercises)
          });
          if (routines.length >= targetTrainingDays) break;
        }
      }
    }

    if (routines.length < targetTrainingDays) {
      for (const k of DAYS_ORDER) {
        if (routines.length >= targetTrainingDays) break;
        const d = GYM_DATA.INITIAL_SCHEDULE[k];
        if (d && Array.isArray(d.exercises) && d.exercises.length > 0 && !d.muscleGroup.includes('Día de descanso')) {
          const cleanTitle = d.title.trim();
          if (!seenTitles.has(cleanTitle)) {
            seenTitles.add(cleanTitle);
            routines.push({
              canonicalDayKey: k,
              title: cleanTitle,
              subtitle: d.subtitle || '',
              muscleGroup: d.muscleGroup,
              accentHue: d.accentHue || 160,
              estimatedMinutes: d.estimatedMinutes || 55,
              exercises: deepClone(d.exercises)
            });
          }
        }
      }
    }

    return routines;
  }

  function rebalanceWeeklyScheduleEngine(options = {}) {
    const targetTrainingDays = Number(state.userProfile?.daysPerWeek) || 6;
    const targetRestDays = Math.max(1, 7 - targetTrainingDays);
    const restDayToSet = options.restDayToSet || null;
    const movedSourceDayId = options.movedSourceDayId || null;
    const movedTargetDayId = options.movedTargetDayId || null;

    // 1. Obtener el catálogo canónico completo de rutinas planificadas
    const masterRoutines = getCanonicalWeeklyRoutines();

    // 2. Determinar días estrictos de descanso
    let finalRestDayKeys = [];
    if (restDayToSet && DAYS_ORDER.includes(restDayToSet)) {
      finalRestDayKeys.push(restDayToSet);
    }

    // Si se traslada una rutina a un día que actualmente es de descanso, ese día se convierte en día activo de entrenamiento
    // y el día origen toma su lugar como descanso para preservar estrictamente los días de descanso fijados
    if (movedSourceDayId && movedTargetDayId && isRestDay(movedTargetDayId)) {
      if (!finalRestDayKeys.includes(movedSourceDayId)) {
        finalRestDayKeys.push(movedSourceDayId);
      }
    }

    const previousRestKeys = DAYS_ORDER.filter(k => isRestDay(k) && k !== restDayToSet && k !== movedTargetDayId);
    for (const k of previousRestKeys) {
      if (finalRestDayKeys.length < targetRestDays && !finalRestDayKeys.includes(k)) {
        finalRestDayKeys.push(k);
      }
    }

    if (finalRestDayKeys.length < targetRestDays) {
      for (let i = DAYS_ORDER.length - 1; i >= 0; i--) {
        const k = DAYS_ORDER[i];
        if (!finalRestDayKeys.includes(k) && k !== movedTargetDayId) {
          finalRestDayKeys.push(k);
          if (finalRestDayKeys.length >= targetRestDays) break;
        }
      }
    }

    if (finalRestDayKeys.length > targetRestDays) {
      finalRestDayKeys = finalRestDayKeys.slice(0, targetRestDays);
    }

    const activeTrainingDayKeys = DAYS_ORDER.filter(k => !finalRestDayKeys.includes(k));

    // 3. Asignación de rutinas respetando días culminados y evitando duplicados
    const planAssignment = {};
    const usedIndices = new Set();

    // A. Días culminados: Bloqueados y protegidos al 100%
    for (const dKey of activeTrainingDayKeys) {
      if (isDayCompleted(dKey)) {
        const currentDay = state.schedule[dKey];
        planAssignment[dKey] = {
          title: currentDay.title,
          subtitle: currentDay.subtitle,
          muscleGroup: currentDay.muscleGroup,
          accentHue: currentDay.accentHue,
          estimatedMinutes: currentDay.estimatedMinutes,
          exercises: deepClone(currentDay.exercises),
          isLocked: true
        };
        const matchIdx = masterRoutines.findIndex((r, idx) => !usedIndices.has(idx) && (
          r.canonicalDayKey === dKey ||
          r.muscleGroup === currentDay.muscleGroup ||
          r.title === currentDay.title
        ));
        if (matchIdx !== -1) usedIndices.add(matchIdx);
      }
    }

    // B. Rutina movida explícitamente
    if (movedSourceDayId && movedTargetDayId && activeTrainingDayKeys.includes(movedTargetDayId)) {
      if (!planAssignment[movedTargetDayId]) {
        const currentSourceDay = state.schedule[movedSourceDayId];
        const sourceRoutine = (currentSourceDay && Array.isArray(currentSourceDay.exercises) && currentSourceDay.exercises.length > 0
          ? currentSourceDay
          : null) ||
          masterRoutines.find((r, idx) => !usedIndices.has(idx) && r.canonicalDayKey === movedSourceDayId) ||
          masterRoutines.find((r, idx) => !usedIndices.has(idx));

        if (sourceRoutine) {
          planAssignment[movedTargetDayId] = {
            title: sourceRoutine.title,
            subtitle: sourceRoutine.subtitle,
            muscleGroup: sourceRoutine.muscleGroup,
            accentHue: sourceRoutine.accentHue,
            estimatedMinutes: sourceRoutine.estimatedMinutes,
            exercises: deepClone(sourceRoutine.exercises),
            isLocked: false
          };
          const matchIdx = masterRoutines.findIndex((r, idx) => !usedIndices.has(idx) && (
            r.title === sourceRoutine.title ||
            r.muscleGroup === sourceRoutine.muscleGroup
          ));
          if (matchIdx !== -1) {
            usedIndices.add(matchIdx);
          } else {
            const fallbackIdx = masterRoutines.findIndex((r, idx) => !usedIndices.has(idx) && r.canonicalDayKey === movedSourceDayId);
            if (fallbackIdx !== -1) usedIndices.add(fallbackIdx);
          }
        }
      }
    }

    // C. Rutinas maestras restantes que aún no han sido asignadas
    const unassignedRoutines = masterRoutines.filter((r, idx) => !usedIndices.has(idx));
    const unassignedDayKeys = activeTrainingDayKeys.filter(dKey => !planAssignment[dKey]);

    // D. Distribución armónica continua evitando repetir músculos seguidos y respetando descansos
    let orderedDayKeys = unassignedDayKeys;
    if (restDayToSet) {
      const restDayIndex = DAYS_ORDER.indexOf(restDayToSet);
      const daysBeforeRest = unassignedDayKeys.filter(k => DAYS_ORDER.indexOf(k) < restDayIndex);
      const daysAfterRest = unassignedDayKeys.filter(k => DAYS_ORDER.indexOf(k) > restDayIndex);
      orderedDayKeys = [...daysBeforeRest, ...daysAfterRest];
    }

    const fixedSlots = {};
    finalRestDayKeys.forEach(restKey => {
      fixedSlots[restKey] = {
        title: '🌿 Día de descanso',
        subtitle: '🌿 Día de descanso',
        muscleGroup: '🌿 Día de descanso',
        exercises: [],
        isRestDay: true
      };
    });
    for (const dKey of Object.keys(planAssignment)) {
      fixedSlots[dKey] = planAssignment[dKey];
    }

    const harmonicSolved = (orderedDayKeys.length === unassignedRoutines.length)
      ? solveHarmonicRoutineAssignment(fixedSlots, orderedDayKeys, unassignedRoutines, { scheduleSnapshot: state.schedule })
      : null;

    if (harmonicSolved && harmonicSolved.plan) {
      orderedDayKeys.forEach(dKey => {
        if (harmonicSolved.plan[dKey]) {
          planAssignment[dKey] = harmonicSolved.plan[dKey];
        }
      });
    } else {
      orderedDayKeys.forEach((dKey, idx) => {
        planAssignment[dKey] = unassignedRoutines[idx] || masterRoutines[idx % masterRoutines.length];
      });
    }

    // E. Aplicar a state.schedule
    finalRestDayKeys.forEach(restKey => {
      const d = state.schedule[restKey];
      if (d) {
        d.title = '🌿 Día de descanso';
        d.subtitle = '🌿 Día de descanso';
        d.muscleGroup = '🌿 Día de descanso';
        d.accentHue = 45;
        d.estimatedMinutes = 0;
        d.exercises = [];
        d.status = 'rest_backup';
        d.isRestDay = true;
      }
    });

    activeTrainingDayKeys.forEach(dKey => {
      const routine = planAssignment[dKey];
      if (routine && !isDayCompleted(dKey)) {
        assignRoutineToDay(state.schedule[dKey], routine, Boolean(restDayToSet || movedSourceDayId));
      }
    });

    return {
      finalRestDayKeys,
      activeTrainingDayKeys
    };
  }

  function recalculateWeeklySchedule(options = {}) {
    const result = rebalanceWeeklyScheduleEngine(options);

    if (options.restDayToSet) {
      state.selectedDay = options.restDayToSet;
    }

    saveState();
    renderAll();
    playScheduleRecalcAnimation();

    if (options.reason === 'user_switch_rest_today') {
      showCelebrationToast('🌿 Día de descanso asignado a hoy. Horarios y días de entrenamiento recalculados con explosión de fuerza.');
    } else {
      showCelebrationToast('⚡ Días de entrenamiento recalculados armónicamente sin repetir músculos.');
    }

    return true;
  }

  function switchRestDayToToday() {
    const currentRealDay = detectDefaultDay();
    const day = state.schedule[currentRealDay];
    if (!day) return false;

    if (isRestDay(currentRealDay)) {
      showCelebrationToast('ℹ️ Hoy ya es tu día de descanso programado.');
      return false;
    }

    if (isScheduleDayLocked(currentRealDay)) {
      showCelebrationToast(`⛔ Hoy (${day.dayName}) ya completaste tu entrenamiento; no puedes cambiarlo a día de descanso.`);
      return false;
    }

    return recalculateWeeklySchedule({
      restDayToSet: currentRealDay,
      reason: 'user_switch_rest_today'
    });
  }

  // =========================================================================
  // GESTIÓN DE RECUPERACIÓN DOMINICAL CON CONTROL DE DESCANSO BIOMECÁNICO
  // =========================================================================

  let pendingSundayRoutineKey = null;

  function calculateSundayRecoveryOptions() {
    const saturday = state.schedule.sabado;
    const satMuscle = (saturday?.muscleGroup || 'Piernas y Glúteos').toLowerCase();

    const candidateDays = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
    const hoursSinceMap = {
      sabado: 18,
      viernes: 42,
      jueves: 66,
      miercoles: 90,
      martes: 114,
      lunes: 138
    };

    return candidateDays.map(dayKey => {
      const d = state.schedule[dayKey];
      const dayMuscle = (d?.muscleGroup || '').toLowerCase();

      // Sábado se entrenó ayer (< 24h)
      const isYesterday = (dayKey === 'sabado');

      // Músculo coincidente con el entrenado ayer (ej. Piernas / Glúteos)
      const isLegSaturday = satMuscle.includes('pierna') || satMuscle.includes('glúteo');
      const isLegCandidate = dayMuscle.includes('pierna') || dayMuscle.includes('glúteo');
      const isChestSaturday = satMuscle.includes('pecho');
      const isChestCandidate = dayMuscle.includes('pecho');
      const isBackSaturday = satMuscle.includes('espalda');
      const isBackCandidate = dayMuscle.includes('espalda');

      const matchesYesterdayMuscle = isYesterday ||
        (isLegSaturday && isLegCandidate) ||
        (isChestSaturday && isChestCandidate) ||
        (isBackSaturday && isBackCandidate);

      const hoursSince = hoursSinceMap[dayKey] || 72;
      const canTrain = !matchesYesterdayMuscle && hoursSince >= 40;

      let reason = '';
      if (isYesterday) {
        reason = 'Bloqueado: Entrenado ayer sábado (~18h de descanso). Requiere mínimo 48h de recuperación muscular y articular.';
      } else if (matchesYesterdayMuscle) {
        reason = `Bloqueado: El grupo muscular (${d.muscleGroup}) fue estimulado ayer sábado. Requiere 48h de descanso continuo.`;
      } else {
        reason = `Apto: ~${hoursSince}h de recuperación completadas. Músculo descansado y listo para estimular hipertrofia.`;
      }

      return {
        dayKey,
        dayName: d.dayName,
        title: d.title,
        subtitle: d.subtitle,
        muscleGroup: d.muscleGroup,
        exerciseCount: (d.exercises || []).length || 6,
        hoursSince,
        canTrain,
        reason
      };
    });
  }

  function openSundayRecoveryDialog() {
    const dialog = document.getElementById('sunday-recovery-dialog');
    if (dialog) dialog.returnValue = '';
    const grid = document.getElementById('sunday-recovery-grid');
    if (!dialog || !grid) return;

    const options = calculateSundayRecoveryOptions();
    grid.innerHTML = '';

    options.forEach(opt => {
      const card = document.createElement('article');
      card.className = `sunday-option-card ${opt.canTrain ? 'is-available' : 'is-blocked'}`;

      const header = document.createElement('div');
      header.className = 'sunday-option-header';

      const titleEl = document.createElement('h3');
      titleEl.className = 'sunday-option-title';
      titleEl.textContent = `${opt.dayName}: ${opt.title}`;

      const badge = document.createElement('span');
      badge.className = opt.canTrain ? 'sunday-badge-ready' : 'sunday-badge-blocked';
      badge.textContent = opt.canTrain ? `✅ Recuperado (~${opt.hoursSince}h)` : '⛔ Bloqueado por descanso';

      header.append(titleEl, badge);

      const meta = document.createElement('div');
      meta.className = 'sunday-option-meta';
      meta.innerHTML = `
        <span>🎯 <strong>Músculo:</strong> ${escapeHtml(opt.muscleGroup)}</span>
        <span>📋 ${escapeHtml(opt.exerciseCount)} ejercicios</span>
      `;

      const reasonP = document.createElement('p');
      reasonP.className = 'sunday-recovery-reason';
      reasonP.textContent = opt.reason;

      const actionRow = document.createElement('div');
      actionRow.className = 'sunday-option-actions';

      if (opt.canTrain) {
        const btnChoose = document.createElement('button');
        btnChoose.type = 'button';
        btnChoose.className = 'btn-primary btn-select-sunday-routine';
        btnChoose.textContent = `⚡ Elegir Rutina de ${opt.dayName}`;
        btnChoose.addEventListener('click', () => {
          openSundayConfirmDialog(opt.dayKey);
        });
        actionRow.appendChild(btnChoose);
      } else {
        const btnBlocked = document.createElement('button');
        btnBlocked.type = 'button';
        btnBlocked.className = 'btn-ghost';
        btnBlocked.disabled = true;
        btnBlocked.textContent = '⛔ No disponible (En descanso articular)';
        actionRow.appendChild(btnBlocked);
      }

      card.append(header, meta, reasonP, actionRow);
      grid.appendChild(card);
    });

    if (typeof dialog.showModal === 'function') {
      try { dialog.showModal(); } catch (_) { dialog.setAttribute('open', ''); }
    } else {
      dialog.setAttribute('open', '');
    }
    dialog.hidden = false;
    dialog.setAttribute('open', '');
  }

  function closeSundayRecoveryDialog() {
    const dialog = document.getElementById('sunday-recovery-dialog');
    if (!dialog) return;
    if (typeof dialog.close === 'function') {
      try { dialog.close(); } catch (_) {}
    }
    dialog.hidden = true;
    dialog.removeAttribute('open');
  }

  function openSundayConfirmDialog(selectedDayKey) {
    const confirmDialog = document.getElementById('sunday-confirm-dialog');
    if (confirmDialog) confirmDialog.returnValue = '';
    const contentEl = document.getElementById('sunday-confirm-content');
    if (!confirmDialog || !contentEl) return;

    pendingSundayRoutineKey = selectedDayKey;
    const sourceDay = state.schedule[selectedDayKey];
    if (!sourceDay) return;

    // Análisis de conflicto con el lunes siguiente
    const monday = state.schedule.lunes;
    const sourceMuscle = (sourceDay.muscleGroup || '').toLowerCase();
    const mondayMuscle = (monday.muscleGroup || '').toLowerCase();

    const isBackSource = sourceMuscle.includes('espalda');
    const isBackMonday = mondayMuscle.includes('espalda');
    const isChestSource = sourceMuscle.includes('pecho');
    const isChestMonday = mondayMuscle.includes('pecho');
    const isLegSource = sourceMuscle.includes('pierna');
    const isLegMonday = mondayMuscle.includes('pierna');

    const willConflictMonday = (
      (isBackSource && isBackMonday) ||
      (isChestSource && isChestMonday) ||
      (isLegSource && isLegMonday)
    );

    let recalcHtml = '';
    if (willConflictMonday) {
      const tuesday = state.schedule.martes;
      recalcHtml = `
        <div class="sunday-recalc-card">
          <strong style="color: #f59e0b; display: block; margin-bottom: 4px;">⚠️ Recálculo Preventivo Requerido para la Semana Entrante:</strong>
          <p style="margin: 0 0 6px 0;">
            Si entrenas <strong>${escapeHtml(sourceDay.muscleGroup)}</strong> hoy Domingo, mañana Lunes tocaría el mismo grupo muscular sin las 48h mínimas de descanso.
          </p>
          <div style="background: rgba(0,0,0,0.3); padding: 8px 10px; border-radius: 6px; font-size: 0.78rem;">
            🔄 <strong>Ajuste Automático:</strong> El Lunes pasará a ser <em>${escapeHtml(tuesday.title)}</em> y el Martes será <em>${escapeHtml(monday.title)}</em>. De este modo, tendrás descanso óptimo y mantendrás el 100% de tu volumen semanal.
          </div>
        </div>
      `;
    } else {
      recalcHtml = `
        <div class="sunday-recalc-card is-optimal">
          <strong style="color: #10b981; display: block; margin-bottom: 4px;">✅ Recálculo Validado sin Conflictos:</strong>
          <p style="margin: 0;">
            Mañana Lunes entrenarás <strong>${escapeHtml(monday.title)}</strong> (${escapeHtml(monday.muscleGroup)}), trabajando fibras musculares distintas a las de hoy. La secuencia semanal continuará con total armonía.
          </p>
        </div>
      `;
    }

    contentEl.innerHTML = `
      <div class="sunday-confirm-box">
        <span style="font-size: 0.72rem; text-transform: uppercase; color: #94a3b8; font-weight: 700;">Rutina Seleccionada para Hoy Domingo</span>
        <div class="sunday-confirm-routine-title">🏋️ ${escapeHtml(sourceDay.dayName)}: ${escapeHtml(sourceDay.title)}</div>
        <div style="font-size: 0.82rem; color: #cbd5e1;">
          <strong>Grupo Muscular:</strong> ${escapeHtml(sourceDay.muscleGroup)} · ${escapeHtml((sourceDay.exercises || []).length)} ejercicios de hipertrofia
        </div>
      </div>
      ${recalcHtml}
    `;

    closeSundayRecoveryDialog();

    if (typeof confirmDialog.showModal === 'function') {
      try { confirmDialog.showModal(); } catch (_) { confirmDialog.setAttribute('open', ''); }
    } else {
      confirmDialog.setAttribute('open', '');
    }
    confirmDialog.hidden = false;
    confirmDialog.setAttribute('open', '');
  }

  function closeSundayConfirmDialog() {
    const dialog = document.getElementById('sunday-confirm-dialog');
    if (!dialog) return;
    if (typeof dialog.close === 'function') {
      try { dialog.close(); } catch (_) {}
    }
    dialog.hidden = true;
    dialog.removeAttribute('open');
  }

  function applySundayRoutine(selectedDayKey = pendingSundayRoutineKey) {
    if (!selectedDayKey || !state.schedule[selectedDayKey]) return false;
    const sourceDay = state.schedule[selectedDayKey];
    if (!sourceDay.exercises || sourceDay.exercises.length === 0) return false;

    const sunday = state.schedule.domingo;
    sunday.exercises = deepClone(sourceDay.exercises).map(ex => ({
      ...ex,
      completedSets: Array.from({ length: Number(ex.sets) || 4 }, () => false)
    }));
    sunday.title = sourceDay.title;
    sunday.subtitle = sourceDay.subtitle;
    sunday.muscleGroup = sourceDay.muscleGroup;
    sunday.accentHue = sourceDay.accentHue;
    sunday.estimatedMinutes = sourceDay.estimatedMinutes || 55;
    sunday.status = 'reprogrammed';
    sunday.originalSourceDay = selectedDayKey;
    sunday.isRestDay = false;

    // Actualización de los demás días:
    // Al reemplazar un día de entrenamiento al domingo (día actual),
    // se actualizan los demás días desplazando la secuencia semanal
    // para continuar la progresión armónicamente sin repetir grupos musculares:
    const trainingDays = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
    const srcIndex = trainingDays.indexOf(selectedDayKey);

    if (srcIndex !== -1) {
      const snapshot = deepClone(state.schedule);
      for (let i = 0; i < trainingDays.length; i++) {
        const currentTargetKey = trainingDays[i];
        const nextSourceKey = trainingDays[(srcIndex + 1 + i) % trainingDays.length];
        const donor = snapshot[nextSourceKey];
        state.schedule[currentTargetKey].title = donor.title;
        state.schedule[currentTargetKey].subtitle = donor.subtitle;
        state.schedule[currentTargetKey].muscleGroup = donor.muscleGroup;
        state.schedule[currentTargetKey].accentHue = donor.accentHue;
        state.schedule[currentTargetKey].estimatedMinutes = donor.estimatedMinutes;
        state.schedule[currentTargetKey].exercises = deepClone(donor.exercises).map(ex => ({
          ...ex,
          completedSets: Array.from({ length: Number(ex.sets) || 4 }, () => false)
        }));
      }
    }

    closeSundayConfirmDialog();
    closeSundayRecoveryDialog();

    // El día de entrenamiento que fue el reemplazante NO debe quedar seleccionado.
    // Queda seleccionado DOMINGO (día actual):
    state.selectedDay = 'domingo';
    enforceRestDaysCount();
    saveState();
    renderAll();
    playScheduleRecalcAnimation();
    showCelebrationToast(`⚡ Rutina de ${sourceDay.dayName} aplicada a Domingo. Calendario semanal actualizado.`);
    return true;
  }

  function closeProfileOnboardingDialog() {
    const dialog = document.getElementById('profile-onboarding-dialog');
    if (!dialog || !hasUsername()) return;
    if (typeof dialog.close === 'function') {
      try { dialog.close(); } catch (_) {}
    }
    dialog.hidden = true;
    dialog.removeAttribute('open');
  }

  function resetWeeklySeriesProgress() {
    for (const dayKey of DAYS_ORDER) {
      for (const ex of state.schedule[dayKey].exercises) {
        ex.completedSets = Array.from({ length: Number(ex.sets) || 4 }, () => false);
      }
    }
    saveState();
    renderAll();
  }

  function isExerciseCompleted(ex) {
    if (!ex) return false;
    const total = Number(ex.sets) || 4;
    if (total <= 0) return true;
    const done = (ex.completedSets || []).filter(Boolean).length;
    return done >= total;
  }

  function isDayCompleted(dayId = state.selectedDay) {
    const targetDay = state.schedule ? state.schedule[dayId] : null;
    if (!targetDay) return false;
    const exercises = targetDay.exercises || [];
    if (exercises.length === 0) return false;
    return exercises.every(isExerciseCompleted);
  }

  function findNextPendingExerciseIndex(dayId = state.selectedDay, fromIndex = state.activeExerciseIndex) {
    const day = state.schedule[dayId];
    const exercises = day?.exercises || [];
    if (exercises.length === 0) return 0;

    const start = typeof fromIndex === 'number' ? fromIndex : 0;

    // 1. Buscar hacia adelante (desde start + 1 hasta el final)
    for (let i = start + 1; i < exercises.length; i++) {
      if (!isExerciseCompleted(exercises[i])) {
        return i;
      }
    }

    // 2. Si hacia adelante todos están concluidos, buscar desde el inicio (de 0 a start - 1)
    for (let i = 0; i < start; i++) {
      if (!isExerciseCompleted(exercises[i])) {
        return i;
      }
    }

    // 3. Si no hay ningún otro ejercicio pendiente en todo el día
    return start;
  }

  function advanceFromCompletedExercise(dayId = state.selectedDay) {
    const day = state.schedule[dayId];
    if (!day) return false;
    const exercises = day.exercises || [];
    const currentIdx = state.activeExerciseIndex;
    const nextIdx = findNextPendingExerciseIndex(dayId, currentIdx);

    if (nextIdx !== currentIdx) {
      state.activeExerciseIndex = nextIdx;
      saveState();
      renderWorkoutFocusScreen();
      const nextEx = exercises[nextIdx];
      const isForward = nextIdx > currentIdx;
      showCelebrationToast(
        isForward
          ? `👉 Siguiente ejercicio: ${nextEx.name}`
          : `👉 Pasando a ejercicio pendiente: ${nextEx.name}`
      );
      return true;
    } else {
      renderWorkoutFocusScreen();
      const allDone = exercises.length > 0 && exercises.every(isExerciseCompleted);
      if (allDone) {
        showCelebrationToast('🏆 ¡Todas las series completadas! Ya puedes finalizar la sesión.');
      }
      return false;
    }
  }

  function getActiveFocusExercise() {
    if (typeof state.activeExerciseIndex === 'number' && state.activeExerciseIndex < 0) return null;
    const day = state.schedule[state.selectedDay];
    const idx = typeof state.activeExerciseIndex === 'number' ? state.activeExerciseIndex : 0;
    return day?.exercises?.[idx] || null;
  }

  function getMaxUnlockedExerciseIndex(dayId = state.selectedDay) {
    const day = state.schedule[dayId];
    const exercises = day?.exercises || [];
    if (exercises.length === 0) return 0;
    const firstPending = exercises.findIndex(ex => !isExerciseCompleted(ex));
    return firstPending === -1 ? exercises.length - 1 : firstPending;
  }

  function stopWarmupStepTimer() {
    if (warmupTimerInterval) {
      clearInterval(warmupTimerInterval);
      warmupTimerInterval = null;
    }
    warmupTimerStepId = null;
    warmupTimerRemaining = 0;
  }

  function parseWarmupDurationSeconds(durationStr) {
    const raw = String(durationStr || '').toLowerCase();
    const minMatch = raw.match(/(\d+)\s*min/);
    if (minMatch) return Math.max(30, Number(minMatch[1]) * 60);
    const secMatch = raw.match(/(\d+)\s*s/);
    if (secMatch) return Math.max(15, Number(secMatch[1]));
    return 60;
  }

  function getWarmupStepsForDay(day) {
    if (!day || !GYM_VISUALS || typeof GYM_VISUALS.getWarmupProtocolForDay !== 'function') return [];
    const steps = [...GYM_VISUALS.getWarmupProtocolForDay(day)];
    const condKey = state.userProfile?.physicalCondition || state.userProfile?.limitations || 'none';
    const condObj = (typeof THERAPEUTIC_CONDITIONS !== 'undefined' && THERAPEUTIC_CONDITIONS[condKey]) ? THERAPEUTIC_CONDITIONS[condKey] : null;
    if (state.integratedTherapyActive && condObj && Array.isArray(condObj.exercises)) {
      for (const th of condObj.exercises) {
        steps.push({
          id: th.id,
          label: `${condObj.icon} ${th.name} [Correctivo]`,
          duration: th.duration || '2-3 min',
          isTherapy: true,
          therapyData: th
        });
      }
    }
    return steps;
  }

  // Rest Timer with CSS Conic Ring Progress (0% SVG)
  function startRestTimer(seconds, labelText) {
    const bar = document.getElementById('rest-timer-bar');
    const countdownEl = document.getElementById('timer-countdown');
    const labelEl = document.getElementById('timer-exercise-label');
    if (!bar || !countdownEl || !labelEl) return;

    if (restTimerInterval) clearInterval(restTimerInterval);
    restTotalSeconds = Math.max(5, Number(seconds) || 75);
    restRemainingSeconds = restTotalSeconds;
    labelEl.textContent = labelText || 'Descanso entre series';
    switchFloatingTimerMode('rest');

    restTimerInterval = setInterval(() => {
      restRemainingSeconds -= 1;
      if (restRemainingSeconds <= 0) {
        restRemainingSeconds = 0;
        clearInterval(restTimerInterval);
        restTimerInterval = null;
        updateTimerDisplay();
        labelEl.textContent = '¡Descanso terminado! Lista la siguiente serie 💪';
        playCompletionTone();
        triggerHaptic([120, 60, 120]);

        // Termina el descanso: se oculta el panel de descanso y se muestra el panel de la serie en curso actualizado
        stopRestTimer();
        const currentEx = getActiveFocusExercise();
        if (currentEx && isExerciseCompleted(currentEx)) {
          advanceFromCompletedExercise();
        } else {
          renderWorkoutFocusScreen();
          const ex = getActiveFocusExercise();
          const nextIdx = ex?.completedSets ? ex.completedSets.findIndex(d => !d) : 0;
          if (ex && nextIdx !== -1) {
            const nextReps = getExerciseSetReps(ex, nextIdx);
            sendRestFinishedNotification('⏱️ ¡Descanso terminado!', `Es hora de ${ex.name} (Serie ${nextIdx + 1}: ${nextReps} reps) 💪`);
            showCelebrationToast(`⏱️ ¡Descanso terminado! ${ex.name} - Serie ${nextIdx + 1}: ${nextReps} reps.`);
          }
        }
        return;
      }
      updateTimerDisplay();
    }, 1000);

    updateTimerDisplay();
  }

  function updateTimerDisplay() {
    const countdownEl = document.getElementById('timer-countdown');
    const conicRingEl = document.getElementById('timer-ring-conic');
    const focusRestDigitsEl = document.getElementById('focus-rest-digits');
    const focusRestStatusEl = document.getElementById('focus-rest-status-text');
    const focusRestCardEl = document.getElementById('focus-rest-card');

    const mins = Math.floor(restRemainingSeconds / 60);
    const secs = restRemainingSeconds % 60;
    const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    if (countdownEl) {
      countdownEl.textContent = timeStr;
    }
    if (focusRestDigitsEl) {
      focusRestDigitsEl.textContent = timeStr;
    }
    if (focusRestStatusEl) {
      focusRestStatusEl.textContent = restTimerInterval
        ? '🔥 En descanso activo...'
        : (restRemainingSeconds === 0 ? '✅ ¡Listo para la siguiente serie!' : 'Listo para usar');
    }

    const isResting = Boolean(restTimerInterval);
    if (focusRestCardEl) {
      focusRestCardEl.classList.toggle('is-resting', isResting);
      focusRestCardEl.classList.toggle('is-hidden', !isResting);
    }
    const activeSetCardEl = document.getElementById('focus-active-set-card');
    if (activeSetCardEl) {
      activeSetCardEl.classList.toggle('is-resting-mode', isResting);
      activeSetCardEl.classList.toggle('is-hidden', isResting);
    }

    const restBtn = document.getElementById('btn-focus-rest-start');
    if (restBtn) {
      const ex = getActiveFocusExercise();
      const activeIdx = ex?.completedSets ? ex.completedSets.findIndex(d => !d) : 0;
      const nextNum = (activeIdx !== -1 ? activeIdx : 0) + 1;
      const repsCount = ex && activeIdx !== -1 ? getExerciseSetReps(ex, activeIdx) : 12;
      restBtn.textContent = isResting ? `¡Listo! Comenzar serie ${nextNum}...` : '▶ Descansar';
      restBtn.title = `Terminar descanso y comenzar Serie ${nextNum} (${repsCount} reps)`;
    }

    const actionBtn = document.getElementById('btn-focus-action-set');
    const actionIcon = document.getElementById('focus-btn-action-icon');
    const actionText = document.getElementById('focus-btn-action-text');
    if (actionBtn && actionText && restTimerInterval) {
      actionBtn.classList.add('is-resting-state');
      if (actionIcon) actionIcon.textContent = '⚡';
      const ex = getActiveFocusExercise();
      const activeIdx = ex?.completedSets ? ex.completedSets.findIndex(d => !d) : 0;
      const repsCount = ex && activeIdx !== -1 ? getExerciseSetReps(ex, activeIdx) : 12;
      actionText.textContent = `¡Listo! Comenzar Serie ${activeIdx + 1} (${repsCount} reps)`;
    }
    if (conicRingEl) {
      const ratio = restTotalSeconds > 0 ? Math.max(0, restRemainingSeconds / restTotalSeconds) : 0;
      const pct = Math.round(ratio * 100);
      conicRingEl.style.setProperty('--ring-pct', `${pct}%`);
    }
  }

  function stopRestTimer() {
    if (restTimerInterval) {
      clearInterval(restTimerInterval);
      restTimerInterval = null;
    }
    const bar = document.getElementById('rest-timer-bar');
    if (bar) bar.hidden = true;
    const focusRestCardEl = document.getElementById('focus-rest-card');
    if (focusRestCardEl) {
      focusRestCardEl.classList.remove('is-resting');
      focusRestCardEl.classList.add('is-hidden');
    }
    const activeSetCardEl = document.getElementById('focus-active-set-card');
    if (activeSetCardEl) {
      activeSetCardEl.classList.remove('is-resting-mode', 'is-hidden');
    }
    const focusRestStatusEl = document.getElementById('focus-rest-status-text');
    if (focusRestStatusEl) focusRestStatusEl.textContent = 'Listo para usar';
  }

  // Rendering Functions
  function calculateWeeklyStats() {
    let totalSets = 0;
    let doneSets = 0;
    let skippedCount = 0;

    for (const dayKey of DAYS_ORDER) {
      const day = state.schedule[dayKey];
      if (day.status === 'skipped_to_sunday') skippedCount += 1;
      for (const ex of day.exercises) {
        const setsCount = Number(ex.sets) || 4;
        totalSets += setsCount;
        doneSets += (ex.completedSets || []).filter(Boolean).length;
      }
    }

    const pct = totalSets > 0 ? Math.round((doneSets / totalSets) * 100) : 0;
    const sundayActive = state.schedule.domingo.exercises.length > 0;
    const analytics = GYM_VISUALS
      ? GYM_VISUALS.computeAnalytics(state.schedule, DAYS_ORDER)
      : null;

    return { totalSets, doneSets, pct, skippedCount, sundayActive, analytics };
  }

  function renderWeeklySummary() {
    const stats = calculateWeeklyStats();
    const setsEl = document.getElementById('metric-sets-done');
    const volEl = document.getElementById('metric-volume-kg');
    const daysEl = document.getElementById('metric-days-status');
    const progBar = document.getElementById('weekly-progress-bar');
    const progText = document.getElementById('weekly-progress-text');
    const compactWeekPctEl = document.getElementById('compact-week-pct');

    if (setsEl) setsEl.textContent = `${stats.doneSets} / ${stats.totalSets}`;
    if (volEl && stats.analytics) {
      volEl.textContent = `${stats.analytics.completedWeeklyVolumeKg} / ${stats.analytics.totalWeeklyVolumeKg} kg`;
    }
    if (daysEl) {
      daysEl.textContent = stats.sundayActive
        ? 'Domingo Activo (Reprogramado)'
        : 'Lun–Sáb (Dom libre)';
    }
    if (progBar) {
      progBar.value = stats.pct;
      progBar.style.setProperty('--progress-hue', String(140 + Math.round(stats.pct * 0.2)));
    }
    if (progText) {
      progText.textContent = `${stats.pct}% completado (${stats.doneSets} series)`;
    }
    if (compactWeekPctEl) {
      compactWeekPctEl.textContent = `${stats.pct}% (${stats.doneSets}/${stats.totalSets})`;
    }
  }

  function isRestDay(dayKey) {
    const d = state.schedule[dayKey];
    if (!d) return false;
    // Si el día tiene ejercicios, NUNCA es día de descanso
    if (Array.isArray(d.exercises) && d.exercises.length > 0) {
      return false;
    }
    return true;
  }

  function renderDayTabs() {
    const listEl = document.getElementById('day-tabs-list');
    if (!listEl) return;
    listEl.innerHTML = '';

    for (const dayKey of DAYS_ORDER) {
      const day = state.schedule[dayKey];
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'day-tab-btn';
      btn.dataset.day = dayKey;

      if (state.selectedDay === dayKey) {
        btn.setAttribute('aria-current', 'page');
      }
      if (day.status === 'skipped_to_sunday') {
        btn.classList.add('is-skipped');
      }
      if (dayKey === 'domingo' && day.exercises.length > 0) {
        btn.classList.add('is-sunday-active');
      }

      const dayTotalSets = day.exercises.reduce((acc, ex) => acc + (Number(ex.sets) || 4), 0);
      const dayDoneSets = day.exercises.reduce(
        (acc, ex) => acc + (ex.completedSets || []).filter(Boolean).length,
        0
      );
      const isCompleted = isDayCompleted(dayKey) || (dayTotalSets > 0 && dayDoneSets === dayTotalSets);
      if (isCompleted) {
        btn.classList.add('is-completed', 'is-culminated-red');
      } else {
        btn.classList.remove('is-completed', 'is-culminated-red');
      }

      const shortSpan = document.createElement('span');
      shortSpan.className = 'tab-short';
      shortSpan.textContent = day.shortName;

      const isRest = isRestDay(dayKey);
      const groupSpan = document.createElement('span');
      groupSpan.className = 'tab-group';
      groupSpan.textContent =
        day.status === 'skipped_to_sunday'
          ? '→ DOM'
          : isRest
            ? '🌿 Descanso'
            : (day.muscleGroup ? day.muscleGroup.split('·')[0].trim() : 'Entreno');

      const dotSpan = document.createElement('span');
      dotSpan.className = 'tab-dot';
      dotSpan.setAttribute('aria-hidden', 'true');

      btn.append(shortSpan, groupSpan, dotSpan);
      btn.addEventListener('click', () => {
        state.selectedDay = dayKey;
        saveState();
        renderAll();
      });

      li.appendChild(btn);
      listEl.appendChild(li);
    }
  }

  function renderDayHero() {
    const day = state.schedule[state.selectedDay];
    if (!day) return;

    const heroCard = document.getElementById('day-hero-card');
    const badgesEl = document.getElementById('day-badges');
    const titleEl = document.getElementById('day-title');
    const subtitleEl = document.getElementById('day-subtitle');
    const setsCounterEl = document.getElementById('day-sets-counter');
    const durationEl = document.getElementById('day-duration-pill');
    const volumePillEl = document.getElementById('day-volume-pill');
    const exceptionBtn = document.getElementById('btn-open-exception');
    const exceptionLabel = document.getElementById('btn-exception-label');
    const anatomyPanel = document.getElementById('day-anatomy-panel');
    const anatomyCollapsible = document.getElementById('anatomy-collapsible');
    const warmupChecklistCard = document.getElementById('warmup-checklist-card');
    const daySecondaryMenu = document.getElementById('day-secondary-menu');
    const startBtn = document.getElementById('btn-start-day-workout');
    const switchRestBtn = document.getElementById('btn-switch-rest-today');

    if (heroCard) {
      heroCard.style.setProperty('--day-hue', String(day.accentHue || 160));
    }

    const currentRealDay = detectDefaultDay();
    const isViewingToday = (state.selectedDay === currentRealDay);
    const isSunday = (state.selectedDay === 'domingo');
    const dayCompleted = isDayCompleted(state.selectedDay);
    const isRest = isRestDay(state.selectedDay);

    const organizeMenu = document.querySelector('.day-organize-menu');

    if (isRest) {
      // 1. Día de descanso: Solo subtítulo del día y panel de descanso
      // Sin grupo muscular, sin textos ni subtítulos de entrenamiento
      if (titleEl) {
        titleEl.textContent = `${day.dayName}: 🌿 Día de descanso`;
      }
      if (subtitleEl) {
        subtitleEl.textContent = '🌿 Día de descanso';
      }
      if (badgesEl) {
        badgesEl.innerHTML = '';
      }
      if (setsCounterEl) {
        setsCounterEl.textContent = '';
        setsCounterEl.style.display = 'none';
      }
      if (durationEl) {
        durationEl.textContent = '';
        durationEl.style.display = 'none';
      }
      if (volumePillEl) {
        volumePillEl.textContent = '';
        volumePillEl.style.display = 'none';
      }
      const canOrganizeRestDay = state.selectedDay !== 'domingo' || day.status === 'skipped_to_sunday';
      if (exceptionBtn) {
        if (canOrganizeRestDay) {
          exceptionBtn.style.display = '';
          exceptionBtn.hidden = false;
          if (exceptionLabel) {
            exceptionLabel.textContent = day.status === 'skipped_to_sunday'
              ? 'Revertir excepción y entrenar hoy'
              : 'Intercambiar o revertir día de descanso';
          }
        } else {
          exceptionBtn.style.display = 'none';
          exceptionBtn.hidden = true;
        }
      }
      if (anatomyCollapsible) {
        anatomyCollapsible.hidden = true;
      }
      if (warmupChecklistCard) {
        warmupChecklistCard.hidden = true;
      }
      if (daySecondaryMenu) {
        daySecondaryMenu.hidden = true;
      }
      if (switchRestBtn) {
        switchRestBtn.style.display = 'none';
        switchRestBtn.hidden = true;
      }
      if (organizeMenu) {
        organizeMenu.hidden = !canOrganizeRestDay;
        if (!canOrganizeRestDay) organizeMenu.removeAttribute('open');
      }

      if (startBtn) {
        startBtn.classList.remove('is-day-completed-cta', 'btn-move-muscle-cta', 'btn-sunday-recover-cta');
        // En día de descanso se muestra la información básica de descanso y NUNCA el botón de iniciar ejercicio
        startBtn.style.display = 'none';
        startBtn.hidden = true;
      }
      return;
    }

    // 2. Día de entrenamiento (incluyendo si fue trasladado a domingo u otro día)
    if (day.muscleGroup && day.muscleGroup.includes('Día de descanso')) {
      const firstEx = day.exercises && day.exercises[0];
      day.muscleGroup = firstEx ? (firstEx.muscle || 'Entrenamiento') : 'Entrenamiento';
    }
    if (day.title && day.title.includes('Día de descanso')) {
      day.title = day.muscleGroup;
    }
    if (day.subtitle && day.subtitle.includes('Día de descanso')) {
      day.subtitle = 'Sesión de entrenamiento programada';
    }

    if (badgesEl) {
      badgesEl.innerHTML = '';
      const muscleBadge = document.createElement('span');
      muscleBadge.className = 'badge badge-muscle';
      muscleBadge.textContent = day.muscleGroup;
      badgesEl.appendChild(muscleBadge);

      if (day.status === 'skipped_to_sunday') {
        const excBadge = document.createElement('span');
        excBadge.className = 'badge badge-exception';
        excBadge.textContent = 'Reprogramado al Domingo';
        badgesEl.appendChild(excBadge);
      } else if (day.status === 'reprogrammed' || day.status === 'shifted') {
        const repBadge = document.createElement('span');
        repBadge.className = 'badge badge-exception';
        repBadge.textContent = 'Entrenamiento Reprogramado';
        badgesEl.appendChild(repBadge);
      }
    }

    if (titleEl) {
      const cleanTitle = day.title.replace(/^[^:]+:\s*/, '').replace(/🌿\s*/g, '');
      titleEl.textContent = `${day.dayName}: ${cleanTitle}`;
    }
    if (subtitleEl) {
      // Se retira el texto redundante de ejercicios que se entrenarán debajo del título
      subtitleEl.textContent = '';
      subtitleEl.style.display = 'none';
    }

    const totalSets = day.exercises.reduce((acc, ex) => acc + (Number(ex.sets) || 4), 0);
    const doneSets = day.exercises.reduce(
      (acc, ex) => acc + (ex.completedSets || []).filter(Boolean).length,
      0
    );

    if (setsCounterEl) {
      setsCounterEl.textContent = `${day.exercises.length} ejercicios · ${doneSets}/${totalSets} series`;
      setsCounterEl.style.display = '';
    }
    if (durationEl) {
      if (day.estimatedMinutes > 0) {
        durationEl.textContent = `~${day.estimatedMinutes} min`;
        durationEl.style.display = '';
      } else {
        durationEl.textContent = '';
        durationEl.style.display = 'none';
      }
    }

    if (volumePillEl && GYM_VISUALS) {
      const analytics = GYM_VISUALS.computeAnalytics(state.schedule, DAYS_ORDER);
      const dayStat = analytics.perDay.find(d => d.id === state.selectedDay);
      if (dayStat) {
        volumePillEl.textContent = `${dayStat.doneKg} / ${dayStat.plannedKg} kg est.`;
        volumePillEl.style.display = '';
      }
    }

    if (anatomyPanel && GYM_VISUALS) {
      anatomyPanel.innerHTML = GYM_VISUALS.renderAnatomyMapSVG(day);
    }
    if (anatomyCollapsible) {
      anatomyCollapsible.hidden = false;
    }
    if (warmupChecklistCard) {
      warmupChecklistCard.hidden = false;
    }

    const canOrganizeTrainingDay = isViewingToday || state.selectedDay === 'domingo' || day.status === 'skipped_to_sunday';
    if (exceptionBtn && exceptionLabel) {
      if (!canOrganizeTrainingDay) {
        exceptionBtn.style.display = 'none';
        exceptionBtn.hidden = true;
      } else if (day.status === 'skipped_to_sunday') {
        exceptionBtn.style.display = '';
        exceptionBtn.hidden = false;
        exceptionLabel.textContent = 'Revertir excepción y entrenar hoy';
      } else {
        exceptionBtn.style.display = '';
        exceptionBtn.hidden = false;
        exceptionLabel.textContent = 'Modificar / Reprogramar día';
      }
    }

    if (startBtn) {
      startBtn.style.display = '';
      startBtn.hidden = false;
      startBtn.classList.remove('btn-move-muscle-cta', 'btn-sunday-recover-cta');
      if (isViewingToday) {
        if (dayCompleted) {
          startBtn.textContent = '🏆 Ver Estadísticas del Entrenamiento';
          startBtn.classList.add('is-day-completed-cta');
        } else {
          startBtn.textContent = 'Iniciar día de ejercicio';
          startBtn.classList.remove('is-day-completed-cta');
        }
      } else {
        startBtn.classList.remove('is-day-completed-cta');
        startBtn.classList.add('btn-move-muscle-cta');
        const targetDay = state.schedule[currentRealDay];
        const targetDayName = targetDay ? targetDay.dayName : 'Hoy';
        startBtn.textContent = `🔄 Mover entrenamiento a Hoy (${targetDayName})`;
      }
    }

    if (switchRestBtn) {
      if (isViewingToday) {
        switchRestBtn.style.display = '';
        switchRestBtn.hidden = false;
      } else {
        switchRestBtn.style.display = 'none';
        switchRestBtn.hidden = true;
      }
    }

    if (organizeMenu) {
      const hasVisibleOrganizeAction = canOrganizeTrainingDay || isViewingToday;
      organizeMenu.hidden = !hasVisibleOrganizeAction;
      if (!hasVisibleOrganizeAction) organizeMenu.removeAttribute('open');
    }



    const headerStartBtn = document.getElementById('btn-header-start-day');
    if (headerStartBtn) {
      headerStartBtn.hidden = true;
    }
  }

  function createExerciseCard(dayId, ex) {
    const li = document.createElement('li');
    li.className = 'exercise-card is-preview-only';
    li.dataset.exerciseId = ex.id;

    // Encabezado superior con el nombre del ejercicio (mantiene estructura esperada)
    const cardHeader = document.createElement('header');
    cardHeader.className = 'exercise-top exercise-card-header';

    const h3 = document.createElement('h3');
    h3.className = 'exercise-card-title';
    h3.textContent = ex.name;
    cardHeader.appendChild(h3);
    li.appendChild(cardHeader);

    // Layout visual: Ilustración rasterizada del ejercicio (solo muestra, sin textos de carga ni reps)
    const visualLayout = document.createElement('div');
    visualLayout.className = 'exercise-visual-layout';

    const illustrationWrap = document.createElement('div');
    illustrationWrap.className = 'exercise-illustration-wrap';
    if (GYM_VISUALS) {
      illustrationWrap.innerHTML = GYM_VISUALS.renderExerciseIllustrationSVG(ex, state.userProfile?.gender);
    }
    illustrationWrap.addEventListener('click', () => openSpriteViewerDialog(ex));
    illustrationWrap.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openSpriteViewerDialog(ex);
      }
    });

    visualLayout.appendChild(illustrationWrap);
    li.appendChild(visualLayout);

    return li;
  }

  let currentSetModeTarget = { dayId: null, exerciseId: null, selectedMode: 'normal' };

  function applyExerciseSetMode(dayId, exerciseId, newMode) {
    const day = state.schedule[dayId];
    if (!day) return null;
    const ex = day.exercises.find(e => e.id === exerciseId);
    if (!ex) return null;

    ex.setMode = newMode;
    const modeCatalog = (GYM_VISUALS && GYM_VISUALS.SET_MODE_CATALOG) || {};
    const meta = modeCatalog[newMode];
    if (meta && meta.restSeconds) {
      ex.restSeconds = meta.restSeconds;
    } else if (meta && meta.restFactor) {
      ex.restSeconds = Math.max(20, Math.round(75 * meta.restFactor));
    }
    triggerHaptic([35]);
    saveState();
    renderExercisesList();
    if (state.activeScreen === 'workout') {
      renderWorkoutFocusScreen();
    }
    const badgeText = meta?.badge || 'Serie Actualizada';
    showCelebrationToast(`⚡ ${badgeText}: descanso fijado en ${ex.restSeconds || 75}s.`);
    return ex;
  }

  function cycleExerciseSetMode(dayId, exerciseId) {
    const day = state.schedule[dayId];
    if (!day) return null;
    const ex = day.exercises.find(e => e.id === exerciseId);
    if (!ex) return null;

    const modesOrder = ['normal', 'dropset', 'superserie', 'restpause'];
    const currentIdx = modesOrder.indexOf(ex.setMode || 'normal');
    const nextMode = modesOrder[(currentIdx + 1) % modesOrder.length];
    return applyExerciseSetMode(dayId, exerciseId, nextMode) ? nextMode : null;
  }

  function openSetModeModal(dayId, exerciseId) {
    const day = state.schedule[dayId];
    if (!day) return;
    const ex = day.exercises.find(e => e.id === exerciseId);
    if (!ex) return;

    const currentMode = ex.setMode || 'normal';
    currentSetModeTarget = { dayId, exerciseId, selectedMode: currentMode };

    const dialog = document.getElementById('exercise-setmode-dialog');
    if (dialog) dialog.returnValue = '';
    const nameEl = document.getElementById('setmode-current-name');
    const metaEl = document.getElementById('setmode-current-meta');
    const listEl = document.getElementById('setmode-options-list');
    const proceedBtn = document.getElementById('btn-setmode-proceed');

    const modeCatalog = (GYM_VISUALS && GYM_VISUALS.SET_MODE_CATALOG) || {};
    const currentMeta = modeCatalog[currentMode] || modeCatalog.normal;

    if (nameEl) nameEl.textContent = ex.name;
    if (metaEl) {
      metaEl.textContent = `Modo actual: ${currentMeta?.badge || '🎯 Serie Normal'} · Descanso: ${ex.restSeconds || 75}s`;
    }

    const availableModes = ['normal', 'dropset', 'superserie', 'restpause'];

    const updateSelectedUI = (selectedKey) => {
      currentSetModeTarget.selectedMode = selectedKey;
      const targetMeta = modeCatalog[selectedKey] || modeCatalog.normal;
      if (proceedBtn) {
        proceedBtn.textContent = `✅ Continuar con ${targetMeta?.badge || 'este Modo'} (${targetMeta?.restSeconds || 75}s descanso)`;
      }
      if (listEl) {
        listEl.querySelectorAll('.setmode-option-card').forEach(card => {
          const isSelected = card.dataset.mode === selectedKey;
          card.classList.toggle('is-selected', isSelected);
          card.setAttribute('aria-checked', isSelected ? 'true' : 'false');
          const radioDot = card.querySelector('.setmode-radio-dot');
          if (radioDot) radioDot.textContent = isSelected ? '●' : '○';
        });
      }
    };

    if (listEl) {
      listEl.innerHTML = '';
      availableModes.forEach(modeKey => {
        const meta = modeCatalog[modeKey];
        if (!meta) return;

        const card = document.createElement('div');
        card.className = `setmode-option-card ${modeKey === currentMode ? 'is-selected' : ''}`;
        card.dataset.mode = modeKey;
        card.setAttribute('role', 'radio');
        card.setAttribute('aria-checked', modeKey === currentMode ? 'true' : 'false');
        card.tabIndex = 0;

        card.innerHTML = `
          <div class="setmode-card-header">
            <div class="setmode-card-title-group">
              <span class="setmode-radio-dot">${modeKey === currentMode ? '●' : '○'}</span>
              <strong class="setmode-card-title">${meta.title || meta.label}</strong>
            </div>
            <span class="btn-set-mode-chip mode-${modeKey} setmode-card-badge">${meta.badge}</span>
          </div>
          <div class="setmode-card-details">
            <div class="setmode-detail-row">
              <span class="setmode-detail-label">💪 Cómo desarrollarla:</span>
              <span class="setmode-detail-text">${meta.howToExecute || meta.label}</span>
            </div>
            <div class="setmode-detail-row">
              <span class="setmode-detail-label">⏳ Cómo descansar:</span>
              <span class="setmode-detail-text">${meta.howToRest || `Descanso de ${meta.restSeconds || 75}s`}</span>
            </div>
          </div>
        `;

        card.addEventListener('click', () => {
          updateSelectedUI(modeKey);
        });
        card.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            updateSelectedUI(modeKey);
          }
        });

        listEl.appendChild(card);
      });
    }

    updateSelectedUI(currentMode);

    if (dialog && typeof dialog.showModal === 'function') {
      try {
        dialog.showModal();
      } catch (_) {}
    } else if (dialog) {
      dialog.hidden = false;
    }
  }

  function closeSetModeModal() {
    const dlg = document.getElementById('exercise-setmode-dialog');
    if (dlg) {
      if (typeof dlg.close === 'function') dlg.close();
      else dlg.hidden = true;
    }
  }

  let currentRirTarget = { dayId: null, exerciseId: null, selectedRir: 'RIR 2' };

  function applyExerciseRir(dayId, exerciseId, newRir) {
    const day = state.schedule[dayId];
    if (!day) return null;
    const ex = day.exercises.find(e => e.id === exerciseId);
    if (!ex) return null;

    ex.targetRir = newRir;
    triggerHaptic([30]);
    saveState();
    renderExercisesList();
    if (state.activeScreen === 'workout') {
      renderWorkoutFocusScreen();
    }
    showCelebrationToast(`🎯 ${newRir}: nivel de esfuerzo registrado.`);
    return newRir;
  }

  function cycleExerciseRir(dayId, exerciseId) {
    const day = state.schedule[dayId];
    if (!day) return null;
    const ex = day.exercises.find(e => e.id === exerciseId);
    if (!ex) return null;

    const rirOrder = (GYM_VISUALS && GYM_VISUALS.RIR_ORDER) || ['RIR 2', 'RIR 1', 'RIR 0 (Fallo)', 'RIR 3'];
    const currentIdx = rirOrder.indexOf(ex.targetRir || 'RIR 2');
    const nextRir = rirOrder[(currentIdx + 1) % rirOrder.length];
    return applyExerciseRir(dayId, exerciseId, nextRir);
  }

  function openRirModal(dayId, exerciseId) {
    const day = state.schedule[dayId];
    if (!day) return;
    const ex = day.exercises.find(e => e.id === exerciseId);
    if (!ex) return;

    const currentRir = ex.targetRir || 'RIR 2';
    currentRirTarget = { dayId, exerciseId, selectedRir: currentRir };

    const dialog = document.getElementById('exercise-rir-dialog');
    if (dialog) dialog.returnValue = '';
    const nameEl = document.getElementById('rir-current-name');
    const metaEl = document.getElementById('rir-current-meta');
    const listEl = document.getElementById('rir-options-list');
    const proceedBtn = document.getElementById('btn-rir-proceed');

    if (nameEl) nameEl.textContent = ex.name;
    if (metaEl) metaEl.textContent = `Intensidad actual: 🎯 ${currentRir}`;

    const rirCatalog = (GYM_VISUALS && GYM_VISUALS.RIR_CATALOG) || {};
    const availableRir = (GYM_VISUALS && GYM_VISUALS.RIR_ORDER) || ['RIR 2', 'RIR 1', 'RIR 0 (Fallo)', 'RIR 3'];

    const updateSelectedRirUI = (selectedKey) => {
      currentRirTarget.selectedRir = selectedKey;
      if (proceedBtn) {
        proceedBtn.textContent = `✅ Continuar con ${selectedKey}`;
      }
      if (listEl) {
        listEl.querySelectorAll('.setmode-option-card').forEach(card => {
          const isSelected = card.dataset.rir === selectedKey;
          card.classList.toggle('is-selected', isSelected);
          card.setAttribute('aria-checked', isSelected ? 'true' : 'false');
          const radioDot = card.querySelector('.setmode-radio-dot');
          if (radioDot) radioDot.textContent = isSelected ? '●' : '○';
        });
      }
    };

    if (listEl) {
      listEl.innerHTML = '';
      availableRir.forEach(rirKey => {
        const meta = rirCatalog[rirKey] || {
          badge: `🎯 ${rirKey}`,
          title: rirKey,
          meaning: `Detenerse con ${rirKey} repeticiones antes del fallo muscular técnico.`,
          application: 'Ajuste de esfuerzo percibido para controlar la fatiga neuromuscular.'
        };

        const card = document.createElement('div');
        card.className = `setmode-option-card ${rirKey === currentRir ? 'is-selected' : ''}`;
        card.dataset.rir = rirKey;
        card.setAttribute('role', 'radio');
        card.setAttribute('aria-checked', rirKey === currentRir ? 'true' : 'false');
        card.tabIndex = 0;

        card.innerHTML = `
          <div class="setmode-card-header">
            <div class="setmode-card-title-group">
              <span class="setmode-radio-dot">${escapeHtml(rirKey === currentRir ? '●' : '○')}</span>
              <strong class="setmode-card-title">${escapeHtml(meta.title)}</strong>
            </div>
            <span class="btn-rir-chip setmode-card-badge">${escapeHtml(meta.badge)}</span>
          </div>
          <div class="setmode-card-details">
            <div class="setmode-detail-row">
              <span class="setmode-detail-label">🎯 Qué significa:</span>
              <span class="setmode-detail-text">${escapeHtml(meta.meaning)}</span>
            </div>
            <div class="setmode-detail-row">
              <span class="setmode-detail-label">💡 Cuándo aplicarlo:</span>
              <span class="setmode-detail-text">${escapeHtml(meta.application)}</span>
            </div>
          </div>
        `;

        card.addEventListener('click', () => {
          updateSelectedRirUI(rirKey);
        });
        card.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            updateSelectedRirUI(rirKey);
          }
        });

        listEl.appendChild(card);
      });
    }

    updateSelectedRirUI(currentRir);

    if (dialog && typeof dialog.showModal === 'function') {
      try {
        dialog.showModal();
      } catch (_) {}
    } else if (dialog) {
      dialog.hidden = false;
    }
  }

  function closeRirModal() {
    const dlg = document.getElementById('exercise-rir-dialog');
    if (dlg) {
      if (typeof dlg.close === 'function') dlg.close();
      else dlg.hidden = true;
    }
  }

  let currentTutTarget = { dayId: null, exerciseId: null };

  function openTutModal(dayId, exerciseId) {
    const day = state.schedule[dayId];
    if (!day) return;
    const ex = day.exercises.find(e => e.id === exerciseId);
    if (!ex) return;

    currentTutTarget = { dayId, exerciseId };

    const dialog = document.getElementById('exercise-tut-dialog');
    if (dialog) dialog.returnValue = '';
    const nameEl = document.getElementById('tut-current-name');
    const metaEl = document.getElementById('tut-current-meta');

    if (nameEl) nameEl.textContent = ex.name;
    if (metaEl) {
      metaEl.textContent = `Esquema: ${ex.sets || 4} × ${ex.reps || 12} reps · Cadencia recomendada: 3-1-1 (~60s por serie)`;
    }

    if (dialog && typeof dialog.showModal === 'function') {
      try {
        dialog.showModal();
      } catch (_) {}
    } else if (dialog) {
      dialog.hidden = false;
    }
  }

  function closeTutModal() {
    const dlg = document.getElementById('exercise-tut-dialog');
    if (dlg) {
      if (typeof dlg.close === 'function') dlg.close();
      else dlg.hidden = true;
    }
  }

  function formatExerciseRepsSummary(exercise) {
    if (GYM_VISUALS && typeof GYM_VISUALS.formatExerciseRepsSummary === 'function') {
      return GYM_VISUALS.formatExerciseRepsSummary(exercise);
    }
    if (!exercise) return '12 reps';
    if (Array.isArray(exercise.seriesReps) && exercise.seriesReps.length > 0) {
      const allEqual = exercise.seriesReps.every(r => r === exercise.seriesReps[0]);
      if (!allEqual) return `${exercise.seriesReps.join('-')} reps`;
      return `${exercise.seriesReps[0]} reps`;
    }
    return `${exercise.reps || 12} reps`;
  }

  function getExerciseSetReps(exercise, setIndex) {
    if (GYM_VISUALS && typeof GYM_VISUALS.getExerciseSetReps === 'function') {
      return GYM_VISUALS.getExerciseSetReps(exercise, setIndex);
    }
    if (!exercise) return 12;
    if (Array.isArray(exercise.seriesReps) && exercise.seriesReps[setIndex] !== undefined) {
      return Number(exercise.seriesReps[setIndex]) || Number(exercise.reps) || 12;
    }
    return Number(exercise.reps) || 12;
  }

  function cycleExerciseReps(dayId, exerciseId, forcePreset = null) {
    const day = state.schedule[dayId];
    if (!day) return null;
    const ex = day.exercises.find(e => e.id === exerciseId);
    if (!ex) return null;

    const presets = [
      { key: 6, label: '6 reps (Fuerza)', reps: 6, scheme: 'fixed', restSeconds: 90, seriesReps: (s) => Array(s).fill(6) },
      { key: 8, label: '8 reps (Fuerza/Hipertrofia)', reps: 8, scheme: 'fixed', restSeconds: 90, seriesReps: (s) => Array(s).fill(8) },
      { key: 10, label: '10 reps (Tensión Media)', reps: 10, scheme: 'fixed', restSeconds: 75, seriesReps: (s) => Array(s).fill(10) },
      { key: 12, label: '12 reps (Hipertrofia)', reps: 12, scheme: 'fixed', restSeconds: 75, seriesReps: (s) => Array(s).fill(12) },
      { key: 15, label: '15 reps (Bombeo / Quema)', reps: 15, scheme: 'fixed', restSeconds: 60, seriesReps: (s) => Array(s).fill(15) },
      { key: 'pyramid', label: 'Pirámide (12-10-8-6)', reps: 12, scheme: 'pyramid', restSeconds: 75, seriesReps: (s) => [12, 10, 8, 6, 6, 6, 6, 6].slice(0, s) }
    ];

    let nextPreset = null;
    if (forcePreset !== null && forcePreset !== undefined) {
      nextPreset = presets.find(p => p.key === forcePreset || p.key === Number(forcePreset)) || presets[3];
    } else {
      let currentKey = ex.repsScheme === 'pyramid' ? 'pyramid' : Number(ex.reps) || 12;
      const currentIdx = presets.findIndex(p => p.key === currentKey);
      const nextIdx = (currentIdx + 1) % presets.length;
      nextPreset = presets[nextIdx];
    }

    const currentSets = Number(ex.sets) || 4;
    ex.reps = nextPreset.reps;
    ex.repsScheme = nextPreset.scheme;
    ex.seriesReps = nextPreset.seriesReps(currentSets);
    ex.restSeconds = nextPreset.restSeconds;

    triggerHaptic([35, 25]);
    saveState();
    renderExercisesList();
    renderWorkoutFocusScreen();
    showCelebrationToast(`🔁 Reps dinámicas: ${nextPreset.label}`);
    return { reps: ex.reps, seriesReps: ex.seriesReps, repsScheme: ex.repsScheme, label: nextPreset.label };
  }

  function adjustExerciseSeriesCount(dayId, exerciseId, delta) {
    const day = state.schedule[dayId];
    if (!day) return null;
    const ex = day.exercises.find(e => e.id === exerciseId);
    if (!ex) return null;

    const currentSets = Number(ex.sets) || 4;
    const newSets = Math.max(1, Math.min(8, currentSets + delta));
    if (newSets === currentSets) return currentSets;

    ex.sets = newSets;
    const prevDone = Array.isArray(ex.completedSets) ? ex.completedSets : [];
    ex.completedSets = Array.from({ length: newSets }, (_, i) => Boolean(prevDone[i]));

    if (Array.isArray(ex.seriesReps)) {
      if (newSets > ex.seriesReps.length) {
        const lastVal = ex.seriesReps[ex.seriesReps.length - 1] || ex.reps || 12;
        while (ex.seriesReps.length < newSets) {
          ex.seriesReps.push(lastVal);
        }
      } else {
        ex.seriesReps = ex.seriesReps.slice(0, newSets);
      }
    }

    triggerHaptic([40]);
    saveState();
    renderExercisesList();
    renderWorkoutFocusScreen();
    showCelebrationToast(`📊 Series actualizadas a ${newSets} series`);
    return newSets;
  }

  function recordBodyMetrics(customMetrics) {
    const weightInput = document.getElementById('body-weight-kg');
    const fatInput = document.getElementById('body-fat-pct');
    const bicepsInput = document.getElementById('body-biceps-cm');
    const chestInput = document.getElementById('body-chest-cm');
    const waistInput = document.getElementById('body-waist-cm');

    const fields = [
      ['weightKg', weightInput, 30, 250, true],
      ['fatPct', fatInput, 4, 50, false],
      ['bicepsCm', bicepsInput, 20, 65, false],
      ['chestCm', chestInput, 60, 160, false],
      ['waistCm', waistInput, 50, 150, false]
    ];
    const values = {};
    for (const [key, input, min, max, required] of fields) {
      input?.setCustomValidity('');
      const raw = customMetrics ? customMetrics[key] : input?.value;
      if (raw === '' || raw === null || raw === undefined) {
        if (!required) { values[key] = null; continue; }
      } else {
        const value = Number(raw);
        if (Number.isFinite(value) && value >= min && value <= max) {
          values[key] = value;
          continue;
        }
      }
      input?.setCustomValidity(`Introduce un valor entre ${min} y ${max}.`);
      input?.reportValidity();
      showCelebrationToast(`Revisa tus medidas: introduce un valor entre ${min} y ${max}.`);
      return null;
    }
    const { weightKg, fatPct, bicepsCm, chestCm, waistCm } = values;

    if (!Array.isArray(state.bodyMetrics)) {
      state.bodyMetrics = [];
    }

    const prev = state.bodyMetrics[0] || null;
    const deltaWeight = prev ? Math.round((weightKg - prev.weightKg) * 10) / 10 : 0;
    const deltaBiceps = bicepsCm !== null && prev?.bicepsCm != null
      ? Math.round((bicepsCm - prev.bicepsCm) * 10) / 10 : null;

    const entry = {
      id: `bm-${Date.now()}`,
      dateISO: new Date().toISOString(),
      weightKg,
      fatPct,
      bicepsCm,
      chestCm,
      waistCm,
      deltaWeight,
      deltaBiceps
    };

    state.bodyMetrics.unshift(entry);
    state.bodyMetrics = state.bodyMetrics.slice(0, 24);
    triggerHaptic([50, 40]);
    saveState();
    renderBodyMetricsHistory();
    showCelebrationToast(`⚖️ Medida corporal registrada: ${weightKg} kg${bicepsCm === null ? '' : ` · Bíceps ${bicepsCm} cm`}`);
    return entry;
  }

  function renderBodyMetricsHistory() {
    const listEl = document.getElementById('body-metrics-history-list');
    if (!listEl) return;
    listEl.innerHTML = '';

    const records = Array.isArray(state.bodyMetrics) ? state.bodyMetrics : [];
    if (records.length === 0) {
      const emptyLi = document.createElement('li');
      emptyLi.className = 'history-item';
      emptyLi.innerHTML = `
        <div>
          <strong>Sin registros antropométricos aún</strong>
          <div><small>Guarda tu peso y perímetros semanales para medir hipertrofia real junto a tus cargas.</small></div>
        </div>
        <div><span>Meta: Control Semanal</span></div>
      `;
      listEl.appendChild(emptyLi);
      return;
    }

    for (const item of records) {
      const li = document.createElement('li');
      li.className = 'history-item';
      const dateStr = new Date(item.dateISO).toLocaleDateString('es-PE', {
        day: '2-digit',
        month: 'short'
      });
      const wSign = item.deltaWeight > 0 ? `+${item.deltaWeight}` : `${item.deltaWeight}`;
      const bSign = item.deltaBiceps == null ? '' : ` (${item.deltaBiceps > 0 ? '+' : ''}${item.deltaBiceps} cm)`;
      const measure = (value, unit) => value == null ? 'Sin registrar' : `${Number(value)}${unit}`;
      li.innerHTML = `
        <div>
          <strong>⚖️ ${escapeHtml(Number(item.weightKg))} kg · Grasa: ${escapeHtml(measure(item.fatPct, '%'))} · ${escapeHtml(dateStr)}</strong>
          <div><small>💪 Bíceps: ${escapeHtml(measure(item.bicepsCm, ' cm'))}${escapeHtml(bSign)} · 🦍 Torso: ${escapeHtml(measure(item.chestCm, ' cm'))} · Cintura: ${escapeHtml(measure(item.waistCm, ' cm'))}</small></div>
        </div>
        <div>
          <strong>Δ Peso: ${escapeHtml(wSign)} kg</strong>
        </div>
      `;
      listEl.appendChild(li);
    }
  }

  function preserveStartedSessions(nextSchedule, previousSchedule = state.schedule, configured = state.userProfile?.configured) {
    const protectedDays = new Set(DAYS_ORDER.filter(key => {
      const day = previousSchedule[key];
      return configured && day && (
        day.status === 'completed' || day.lastSessionRecord ||
        (day.exercises || []).some(ex => (ex.completedSets || []).some(Boolean)) ||
        state.workoutWarmupCompletedByDay?.[key] ||
        Object.values(state.warmupByDay?.[key] || {}).some(Boolean) ||
        Number(state.sessionStopwatchByDay?.[key]?.elapsedMs) > 0 ||
        (state.activeScreen === 'workout' && state.selectedDay === key)
      );
    }));
    for (const key of protectedDays) nextSchedule[key] = previousSchedule[key];
    const targetCount = Math.max(protectedDays.size, Number(state.userProfile?.daysPerWeek) || 6);
    let activeCount = DAYS_ORDER.filter(key => nextSchedule[key]?.exercises?.length).length;
    for (const key of [...DAYS_ORDER].reverse()) {
      if (activeCount <= targetCount) break;
      if (protectedDays.has(key) || !nextSchedule[key]?.exercises?.length) continue;
      nextSchedule[key] = { ...nextSchedule[key], title: '🌿 Día de descanso', subtitle: '🌿 Día de descanso',
        muscleGroup: '🌿 Día de descanso', exercises: [], isRestDay: true,
        estimatedMinutes: 0, status: 'rest_backup' };
      activeCount--;
    }
    return protectedDays;
  }

  function applyWorkoutTemplate(templateKey) {
    if (!GYM_VISUALS || !GYM_VISUALS.WORKOUT_TEMPLATES || !GYM_VISUALS.WORKOUT_TEMPLATES[templateKey]) {
      return false;
    }
    const tpl = GYM_VISUALS.WORKOUT_TEMPLATES[templateKey];
    state.activeTemplate = templateKey;

    const freshSchedule = state.userProfile?.configured && GYM_VISUALS.generatePersonalizedSchedule
      ? GYM_VISUALS.generatePersonalizedSchedule(state.userProfile, GYM_DATA.INITIAL_SCHEDULE)
      : deepClone(GYM_DATA.INITIAL_SCHEDULE);
    for (const dayKey of DAYS_ORDER) {
      const day = freshSchedule[dayKey];
      const override = tpl.dayOverrides && tpl.dayOverrides[dayKey];
      if (override) {
        if (override.title) day.title = override.title;
        if (override.subtitle) day.subtitle = override.subtitle;
      }
      day.exercises = (day.exercises || []).map(ex => ({
        ...ex,
        setMode: ex.userBase ? 'normal' : (override?.defaultSetMode || 'normal'),
        targetRir: ex.userBase ? 'RIR 2' : (override?.defaultRir || 'RIR 2'),
        completedSets: Array.from({ length: ex.sets || 4 }, () => false)
      }));
    }

    const preserved = preserveStartedSessions(freshSchedule);
    state.schedule = freshSchedule;
    saveState();
    renderAll();

    document.querySelectorAll('.btn-template-select').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.template === templateKey);
    });

    showCelebrationToast(`🧩 Plantilla aplicada: ${tpl.name}${preserved.size ? '. Se conservan las sesiones iniciadas o registradas.' : ''}`);
    return true;
  }

  function renderShareableSummaryCard() {
    const canvas = document.getElementById('share-card-canvas');
    if (!canvas || !GYM_VISUALS) return null;

    const analytics = GYM_VISUALS.computeAnalytics(state.schedule, DAYS_ORDER);
    const currentDay = state.schedule[state.selectedDay] || state.schedule.lunes;
    const prCount = (state.progressionHistory || []).length;

    const summaryPayload = {
      username: state.userProfile?.username || state.userProfile?.name || 'Atleta',
      palette: document.documentElement.dataset.palette || 'green',
      dayName: currentDay.dayName,
      title: currentDay.title,
      weeklyVolumeKg: analytics.completedWeeklyVolumeKg,
      completedSets: analytics.completedSetsCount,
      plannedSets: analytics.plannedSetsCount,
      prCount,
      template: state.activeTemplate || 'default_ppl'
    };
    canvas.dataset.renderedSummary = JSON.stringify(summaryPayload);

    try {
      const isJsDom = typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent || '');
      const ctx = !isJsDom && typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
      if (ctx) {
        const w = canvas.width || 720;
        const h = canvas.height || 400;

        // Fondo Oscuro Táctico
        const grad = ctx.createLinearGradient(0, 0, w, h);
        const theme = getComputedStyle(document.documentElement);
        const surface = theme.getPropertyValue('--ui-surface').trim() || '#1e2521';
        const soft = theme.getPropertyValue('--ui-soft').trim() || '#29322b';
        const ink = theme.getPropertyValue('--ui-ink').trim() || '#edf1e7';
        const muted = theme.getPropertyValue('--ui-muted').trim() || '#b1bcae';
        const accent = theme.getPropertyValue('--accent-emerald').trim() || '#b9d995';
        grad.addColorStop(0, surface);
        grad.addColorStop(1, soft);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Borde Esmeralda
        ctx.strokeStyle = accent;
        ctx.lineWidth = 4;
        ctx.strokeRect(12, 12, w - 24, h - 24);

        // Cabecera
        ctx.fillStyle = accent;
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText(`RENDO FIT · PROGRESO DE ${summaryPayload.username.toLocaleUpperCase('es')}`, 36, 56, w - 72);

        ctx.fillStyle = ink;
        ctx.font = 'bold 30px sans-serif';
        ctx.fillText(`${currentDay.dayName}: ${currentDay.title}`, 36, 102, w - 72);

        ctx.fillStyle = muted;
        ctx.font = '18px sans-serif';
        ctx.fillText('Tu constancia y tus avances de esta semana', 36, 138);

        // Bloques de KPIs
        const boxes = [
          { label: 'VOLUMEN SEMANAL', val: `${analytics.completedWeeklyVolumeKg} / ${analytics.totalWeeklyVolumeKg} kg`, color: '#10b981' },
          { label: 'SERIES COMPLETADAS', val: `${analytics.completedSetsCount} / ${analytics.plannedSetsCount}`, color: '#38bdf8' },
          { label: 'RÉCORDS / PRs', val: `${prCount} progresiones`, color: '#f59e0b' }
        ];

        boxes.forEach((b, idx) => {
          const bx = 36 + idx * 218;
          const by = 175;
          ctx.fillStyle = surface;
          ctx.fillRect(bx, by, 202, 110);
          ctx.strokeStyle = accent;
          ctx.lineWidth = 2;
          ctx.strokeRect(bx, by, 202, 110);

          ctx.fillStyle = muted;
          ctx.font = 'bold 13px sans-serif';
          ctx.fillText(b.label, bx + 14, by + 34);

          ctx.fillStyle = ink;
          ctx.font = 'bold 21px sans-serif';
          ctx.fillText(b.val, bx + 14, by + 74);
        });

        // Pie de tarjeta
        ctx.fillStyle = muted;
        ctx.font = '16px sans-serif';
        const dateNow = new Date().toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
        ctx.fillText(`${summaryPayload.username} · ${dateNow} · Tu ritmo, tu progreso.`, 36, 345, w - 72);
      }
    } catch (_) {
      // En entornos headless sin soporte nativo de canvas 2D se conserva dataset.renderedSummary
    }

    return summaryPayload;
  }

  async function shareNativeExport(data, filename, mime) {
    const runtime = window.Capacitor;
    const filesystem = runtime.registerPlugin?.('Filesystem') || runtime.Plugins?.Filesystem;
    const share = runtime.registerPlugin?.('Share') || runtime.Plugins?.Share;
    if (!filesystem?.writeFile || !filesystem?.stat || !share?.share) throw new Error('La exportación nativa no está disponible');
    const binary = typeof data === 'string' && data.startsWith('data:');
    const contents = binary ? data.slice(data.indexOf(',') + 1) : String(data);
    if (!contents) throw new Error('El archivo está vacío');
    const options = {path:'rendo-exports/' + filename,data:contents,directory:'CACHE',recursive:true};
    if (!binary) options.encoding = 'utf8';
    const file = await filesystem.writeFile(options);
    const metadata = await filesystem.stat({path:options.path,directory:options.directory});
    const expectedSize = binary ? atob(contents).length : new TextEncoder().encode(contents).length;
    if (metadata.size !== expectedSize) throw new Error('El archivo no se escribió completo');
    try {
      await share.share({ title: 'Rendo Fit', files: [file.uri], dialogTitle: 'Guardar o compartir ' + filename });
      return true;
    } catch (error) {
      if (/cancel/i.test(String(error?.message || error))) return false;
      throw error;
    }
  }

  function exportNativeFile(data, filename, mime) {
    if (!window.Capacitor?.isNativePlatform?.()) return false;
    shareNativeExport(data, filename, mime).then(shared => {
      if (!shared) showCelebrationToast('Exportación cancelada. Tus datos se conservan.');
    }).catch(error => {
      console.warn('No se pudo exportar el archivo', error?.message || String(error));
      showCelebrationToast('No se pudo abrir la exportación. Inténtalo de nuevo.');
    });
    return true;
  }

  function downloadShareableSummaryCard() {
    renderShareableSummaryCard();
    const canvas = document.getElementById('share-card-canvas');
    if (!canvas) return;
    try {
      const dataUrl = typeof canvas.toDataURL === 'function' ? canvas.toDataURL('image/png') : '';
      if (dataUrl && dataUrl.startsWith('data:image')) {
        if (exportNativeFile(dataUrl, `rendo-fit-${state.selectedDay}.png`, 'image/png')) return;
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = `rendo-fit-${state.selectedDay}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
    } catch (_) {
      // Ignore canvas export restrictions in headless tests
    }
    showCelebrationToast('📸 Tarjeta resumen generada lista para compartir');
  }

  function renderCalculatorModal() {
    if (!GYM_VISUALS || typeof GYM_VISUALS.calculatePlateBreakdown !== 'function') return null;
    const targetInput = document.getElementById('calc-target-kg');
    const barSelect = document.getElementById('calc-bar-kg');
    const repsInput = document.getElementById('calc-reps-done');
    const platesVisual = document.getElementById('calc-plates-visual');
    const summaryLine = document.getElementById('calc-plate-summary-line');
    const tbody1rm = document.getElementById('calc-1rm-tbody');

    const targetKg = Math.max(0, Number(targetInput?.value ?? 60) || 0);
    const barKg = Number(barSelect?.value ?? 20);
    const repsDone = Number(repsInput?.value) || 12;

    const breakdown = GYM_VISUALS.calculatePlateBreakdown(targetKg, barKg);
    const e1rm = GYM_VISUALS.calculateE1RM('kg', targetKg, repsDone);
    const zones = GYM_VISUALS.calculate1RMZones(e1rm);
    const perSideText = document.getElementById('calc-per-side-text');
    if (perSideText) perSideText.textContent = barKg === 0 ? `Carga indicada en máquina: ${targetKg} kg` : `${breakdown.perSideLoadedKg} kg por cada lado`;
    const pulleyLabel = document.getElementById('calc-pulley-equiv');
    if (pulleyLabel) pulleyLabel.textContent = 'Los niveles dependen de cada máquina';
    const maximumLabel = document.getElementById('calc-e1rm-badge');
    if (maximumLabel) maximumLabel.textContent = `1RM Est: ${e1rm} kg`;

    if (platesVisual) {
      platesVisual.innerHTML = '';
      if (barKg === 0) {
        const pill = document.createElement('span');
        pill.className = 'plate-pill';
        pill.textContent = `Carga indicada: ${targetKg} kg. Comprueba la placa de la polea.`;
        platesVisual.appendChild(pill);
      } else if (breakdown.platesPerSide.length === 0) {
        const pill = document.createElement('span');
        pill.className = 'plate-pill';
        pill.textContent = `Solo barra / soporte (${barKg} kg sin discos adicionales)`;
        platesVisual.appendChild(pill);
      } else {
        const colors = {
          25: '#ef4444',
          20: '#3b82f6',
          15: '#eab308',
          10: '#10b981',
          5: '#6366f1',
          2.5: '#ec4899',
          1.25: '#64748b'
        };
        for (const p of breakdown.platesPerSide) {
          const pill = document.createElement('span');
          pill.className = 'plate-pill';
          pill.style.setProperty('--plate-color', colors[p.weight] || 'var(--accent-emerald)');
          pill.textContent = `${p.count} × ${p.weight} kg`;
          platesVisual.appendChild(pill);
        }
      }
    }

    if (summaryLine) {
      summaryLine.textContent =
        barKg === 0
          ? `Usa los kilogramos indicados en la máquina; no hay una equivalencia universal entre kg y niveles. 1RM estimado: ${e1rm} kg.`
          : `Barra (${barKg} kg) + 2 × ${breakdown.perSideLoadedKg} kg = ${breakdown.achievedTotalKg} kg. ${targetKg < barKg ? 'El peso solicitado es menor que el de la barra.' : breakdown.shortfallKg ? `Faltan ${breakdown.shortfallKg} kg para el peso solicitado con los discos disponibles.` : 'Peso solicitado completo.'} 1RM Est.: ${e1rm} kg.`;
    }

    if (tbody1rm) {
      tbody1rm.innerHTML = '';
      for (const z of zones) {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><strong>${escapeHtml(z.pct)}%</strong></td>
          <td><strong>${escapeHtml(z.weightKg)} kg</strong></td>
          <td>${escapeHtml(z.reps)}</td>
          <td>${escapeHtml(z.zone)}</td>
        `;
        tbody1rm.appendChild(tr);
      }
    }

    return { breakdown, e1rm, zones };
  }

  function openCalculatorDialog(initialKg = 60, initialReps = 12) {
    const dialog = document.getElementById('calc-dialog');
    if (dialog) dialog.returnValue = '';
    const targetInput = document.getElementById('calc-target-kg');
    const repsInput = document.getElementById('calc-reps-done');

    if (targetInput && typeof initialKg === 'number') {
      targetInput.value = String(initialKg);
    }
    if (repsInput && typeof initialReps === 'number') {
      repsInput.value = String(initialReps);
    }

    renderCalculatorModal();
    if (dialog && typeof dialog.showModal === 'function') {
      dialog.showModal();
    }
  }

  function toggleWarmupStep(dayId, stepId) {
    if (!state.warmupByDay || typeof state.warmupByDay !== 'object') {
      state.warmupByDay = {};
    }
    if (!state.warmupByDay[dayId]) {
      state.warmupByDay[dayId] = {};
    }
    const nextVal = !state.warmupByDay[dayId][stepId];
    state.warmupByDay[dayId][stepId] = nextVal;
    if (nextVal) triggerHaptic([35]);
    saveState();
    renderWarmupChecklist();
  }

  function completeAllWarmupSteps(dayId) {
    const day = state.schedule[dayId];
    if (!day || !GYM_VISUALS || typeof GYM_VISUALS.getWarmupProtocolForDay !== 'function') return;
    const steps = GYM_VISUALS.getWarmupProtocolForDay(day);
    if (!state.warmupByDay || typeof state.warmupByDay !== 'object') {
      state.warmupByDay = {};
    }
    state.warmupByDay[dayId] = {};
    for (const s of steps) {
      state.warmupByDay[dayId][s.id] = true;
    }
    triggerHaptic([50, 40, 50]);
    saveState();
    renderWarmupChecklist();
    showCelebrationToast('🔥 ¡Calentamiento articular completado! Listo para tus series efectivas.');
  }

  let activeWarmupPreviewTarget = null;

  function getWarmupStepVisual(step, day) {
    return GYM_VISUALS.getWarmupStepVisual(step, day, state.userProfile?.gender);
  }

  function openWarmupPreviewDialog(step, visual, dayId = state.selectedDay) {
    const dialog = document.getElementById('warmup-preview-dialog');
    if (dialog) dialog.returnValue = '';
    if (!dialog) return;

    activeWarmupPreviewTarget = { step, visual, dayId };

    const titleEl = document.getElementById('warmup-preview-title');
    const imgEl = document.getElementById('warmup-preview-img');
    const durEl = document.getElementById('warmup-preview-duration');
    const statusEl = document.getElementById('warmup-preview-status');
    const instructionEl = document.getElementById('warmup-preview-instruction');
    const btnToggle = document.getElementById('btn-toggle-warmup-complete');

    const dayWarmupMap = (state.warmupByDay && state.warmupByDay[dayId]) || {};
    const isDone = Boolean(dayWarmupMap[step.id]);

    if (titleEl) titleEl.textContent = visual.title;
    if (imgEl) {
      imgEl.src = visual.imgUrl;
      imgEl.alt = visual.title;
      imgEl.hidden = true;
      const previewFrame = imgEl.parentElement;
      previewFrame.setAttribute('role', 'img');
      previewFrame.setAttribute('aria-label', visual.title);
      let animation = previewFrame.querySelector('.warmup-sprite-frame');
      if (!animation) {
        animation = document.createElement('div');
        animation.className = 'warmup-sprite-frame';
        previewFrame.appendChild(animation);
      }
      animation.style.cssText = `background-image:url('${visual.animUrl || visual.imgUrl}');${visual.frameStyle || ''}`;
    }
    if (durEl) durEl.textContent = `⏱️ ${step.duration}`;
    if (statusEl) {
      statusEl.textContent = isDone ? '✓ Completado' : 'Pendiente de activación';
      statusEl.className = `warmup-status-badge ${isDone ? 'is-done' : ''}`;
    }
    if (instructionEl) instructionEl.textContent = visual.instruction;
    if (btnToggle) {
      btnToggle.textContent = isDone ? '↩️ Desmarcar Calentamiento' : '✓ Marcar Calentamiento como Completado';
      btnToggle.className = isDone ? 'btn-ghost' : 'btn-primary';
    }

    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }

  function closeWarmupPreviewDialog() {
    const dialog = document.getElementById('warmup-preview-dialog');
    if (!dialog) return;
    if (typeof dialog.close === 'function') {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
    activeWarmupPreviewTarget = null;
  }

  function renderWarmupChecklist() {
    const card = document.getElementById('warmup-checklist-card');
    const titleEl = document.getElementById('warmup-title-text');
    const pillEl = document.getElementById('warmup-progress-pill');
    const listEl = document.getElementById('warmup-steps-list');
    if (!card || !listEl || !GYM_VISUALS || typeof GYM_VISUALS.getWarmupProtocolForDay !== 'function') return;

    const dayId = state.selectedDay;
    const day = state.schedule[dayId];
    if (!day || !day.exercises || day.exercises.length === 0 || isRestDay(dayId)) {
      card.hidden = true;
      return;
    }
    card.hidden = false;

    const baseSteps = GYM_VISUALS.getWarmupProtocolForDay(day);
    const steps = [...baseSteps];

    const condKey = state.userProfile?.physicalCondition || state.userProfile?.limitations || 'none';
    const condObj = (typeof THERAPEUTIC_CONDITIONS !== 'undefined' && THERAPEUTIC_CONDITIONS[condKey]) ? THERAPEUTIC_CONDITIONS[condKey] : null;

    if (state.integratedTherapyActive && condObj && Array.isArray(condObj.exercises)) {
      for (const th of condObj.exercises) {
        steps.push({
          id: th.id,
          label: `${condObj.icon} ${th.name} [Correctivo]`,
          duration: th.duration || '2-3 min',
          isTherapy: true,
          therapyData: th
        });
      }
    }

    listEl.innerHTML = '';
    // En la página principal, el calentamiento solo muestra la descripción del ejercicio
    for (const step of steps) {
      const li = document.createElement('li');
      li.className = 'warmup-step-item warmup-desc-only';
      li.dataset.stepId = step.id;

      if (step.isTherapy) {
        li.innerHTML = `
          <div class="warmup-desc-card" style="border-left: 3px solid #38bdf8;">
            <strong class="warmup-desc-title" style="color: #38bdf8;">${escapeHtml(step.label)} (${escapeHtml(step.duration)})</strong>
            <p class="warmup-desc-text">${escapeHtml(step.therapyData.instruction)}</p>
            <small style="color: #fbbf24; font-weight: 700; display: block; margin-top: 4px;">🎯 Prescripción: ${escapeHtml(step.therapyData.prescription)}</small>
          </div>
        `;
      } else {
        const visual = getWarmupStepVisual(step, day);
        li.innerHTML = `
          <div class="warmup-desc-card">
            <strong class="warmup-desc-title">🔥 ${escapeHtml(step.label)} (${escapeHtml(step.duration)})</strong>
            <p class="warmup-desc-text">${escapeHtml(visual.instruction)}</p>
          </div>
        `;
      }
      listEl.appendChild(li);
    }

    if (titleEl) {
      const muscle = day.muscleGroup ? day.muscleGroup.split('·')[0].trim() : 'Músculo';
      titleEl.textContent = `Calentamiento (${muscle}) - 5 min`;
    }
    if (pillEl) {
      pillEl.innerHTML = `<span class="warmup-step-count">${escapeHtml(steps.length)}</span> <span class="warmup-step-label">pasos de activación</span>`;
      pillEl.classList.remove('is-done');
    }
  }

  function renderProgressionHistory() {
    const prList = document.getElementById('pr-history-list');
    if (!prList) return;
    prList.innerHTML = '';

    const records = Array.isArray(state.progressionHistory) ? state.progressionHistory : [];
    if (records.length === 0) {
      // Mostrar resumen base de las 3 marcas iniciales del usuario con su 1RM estimado
      const lunesEx = state.schedule.lunes?.exercises || [];
      const baseItems = lunesEx.filter(e => e.userBase);
      for (const ex of baseItems) {
        const e1rm = GYM_VISUALS && typeof GYM_VISUALS.calculateE1RM === 'function'
          ? GYM_VISUALS.calculateE1RM(ex.loadType, ex.loadValue, ex.reps)
          : 0;
        const unitLabel = ex.loadType === 'nivel' ? `Nivel ${ex.loadValue}` : `${ex.loadValue} kg`;
        const li = document.createElement('li');
        li.className = 'history-item';
        li.innerHTML = `
          <div>
            <strong>★ Base: ${escapeHtml(ex.name)}</strong>
            <div><small>Marca inicial configurada (${escapeHtml(ex.sets)} × ${escapeHtml(ex.reps)} reps)</small></div>
          </div>
          <div>
            <strong>${escapeHtml(unitLabel)}</strong> · <span>${e1rm == null ? '1RM: requiere carga en kg' : `1RM Est: ${escapeHtml(e1rm)} kg`}</span>
          </div>
        `;
        prList.appendChild(li);
      }
      return;
    }

    for (const item of records) {
      const li = document.createElement('li');
      li.className = 'history-item';
      const dateStr = new Date(item.dateISO).toLocaleDateString('es-PE', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      });
      li.innerHTML = `
        <div>
          <strong>📈 ${escapeHtml(item.exerciseName)} (${escapeHtml(item.dayName)})</strong>
          <div><small>${escapeHtml(dateStr)} · Subida: ${escapeHtml(item.prevLabel)} → ${escapeHtml(item.unitLabel)}</small></div>
        </div>
        <div>
          <strong>${escapeHtml(item.unitLabel)}</strong> · <span>${item.e1rmKg == null || item.loadType === 'nivel' || item.loadType === 'corporal' || /^Nivel\b/i.test(item.unitLabel || '') ? '1RM: requiere carga en kg' : `1RM Est: ${escapeHtml(item.e1rmKg)} kg`}</span>
        </div>
      `;
      prList.appendChild(li);
    }
  }

  function renderExercisesList() {
    const listEl = document.getElementById('exercises-list');
    const headingEl = document.getElementById('exercises-heading');
    const statusSection = document.getElementById('plan-status-section');
    if (!listEl) return;
    listEl.innerHTML = '';

    const currentDay = state.schedule[state.selectedDay];
    if (!currentDay) return;

    if (headingEl) {
      headingEl.textContent = '';
    }

    if (currentDay.exercises.length === 0) {
      if (statusSection) statusSection.hidden = false;
      listEl.hidden = false;
      const emptyLi = document.createElement('li');
      emptyLi.className = 'empty-day-box';

      if (currentDay.status === 'skipped_to_sunday') {
        const h3 = document.createElement('h3');
        h3.textContent = `📅 Día reprogramado al Domingo`;
        const p = document.createElement('p');
        p.textContent = `Marcaste que el ${currentDay.dayName} no se entrenará. Tu rutina completa te espera en la pestaña del Domingo.`;

        const actionsDiv = document.createElement('div');
        actionsDiv.className = 'quick-import-days';

        const btnGoSun = document.createElement('button');
        btnGoSun.type = 'button';
        btnGoSun.className = 'btn-primary';
        btnGoSun.textContent = 'Ir a la rutina en Domingo →';
        btnGoSun.addEventListener('click', () => {
          state.selectedDay = 'domingo';
          saveState();
          renderAll();
        });

        const btnRevert = document.createElement('button');
        btnRevert.type = 'button';
        btnRevert.className = 'btn-secondary';
        btnRevert.textContent = 'Revertir y entrenar hoy';
        btnRevert.addEventListener('click', () => revertSkippedDay(state.selectedDay));

        actionsDiv.append(btnGoSun, btnRevert);
        emptyLi.append(h3, p, actionsDiv);
      } else {
        const details = document.createElement('details');
        details.className = 'overview-accordion rest-day-collapse';
        details.id = 'rest-day-collapsible';

        const summary = document.createElement('summary');
        summary.className = 'rest-day-summary';
        summary.innerHTML = `
          <div class="summary-header-wrap">
            <h3 class="rest-day-title">🌿 Día de descanso</h3>
            <span class="rest-day-toggle-hint">Ver pautas de recuperación y descanso ▾</span>
          </div>
        `;

        const content = document.createElement('div');
        content.className = 'overview-content rest-day-body';

        const p = document.createElement('p');
        p.className = 'rest-day-lead';
        p.textContent =
          'Hoy es tu día de descanso semanal y recuperación neuromuscular. Puedes aprovechar para hidratarte, recargar energía y reparar tejidos musculares para la semana.';

        const basicsGrid = document.createElement('div');
        basicsGrid.className = 'rest-day-basics-grid';
        basicsGrid.innerHTML = `
          <div class="rest-basic-card">
            <span class="rest-basic-icon">🔋</span>
            <div>
              <strong>Recuperación Neuromuscular</strong>
              <small>Reparación de fibras musculares y síntesis proteica.</small>
            </div>
          </div>
          <div class="rest-basic-card">
            <span class="rest-basic-icon">💧</span>
            <div>
              <strong>Hidratación y Nutrición</strong>
              <small>Mantén 2.5 - 3.5 L de agua e ingesta adecuada de nutrientes.</small>
            </div>
          </div>
          <div class="rest-basic-card">
            <span class="rest-basic-icon">🛌</span>
            <div>
              <strong>Sueño y Descanso Reparador</strong>
              <small>7 - 9 horas de sueño para regenerar el sistema nervioso.</small>
            </div>
          </div>
          <div class="rest-basic-card">
            <span class="rest-basic-icon">🧘</span>
            <div>
              <strong>Movilidad y Salud Articular</strong>
              <small>Alivia la tensión muscular y recarga energía para la siguiente sesión.</small>
            </div>
          </div>
        `;

        content.append(p, basicsGrid);
        details.append(summary, content);
        emptyLi.append(details);
        initSmoothCollapsibles();
      }

      listEl.appendChild(emptyLi);
      return;
    }

    // En la ventana de entrenamiento no se renderizan tarjetas ni imágenes de ejercicios
    listEl.hidden = true;
    if (statusSection) statusSection.hidden = true;
  }

  function renderAnalyticsDashboard() {
    if (!GYM_VISUALS) return;
    const data = GYM_VISUALS.computeAnalytics(state.schedule, DAYS_ORDER);

    const kpiDoneKg = document.getElementById('kpi-done-kg');
    const kpiPlannedKg = document.getElementById('kpi-planned-kg');
    const kpiDoneReps = document.getElementById('kpi-done-reps');
    const kpiPlannedReps = document.getElementById('kpi-planned-reps');
    const kpiKcal = document.getElementById('kpi-kcal');
    const kpiSessions = document.getElementById('kpi-sessions-count');

    if (kpiDoneKg) kpiDoneKg.textContent = `${data.completedWeeklyVolumeKg} kg`;
    if (kpiPlannedKg) kpiPlannedKg.textContent = `de ${data.totalWeeklyVolumeKg} kg programados`;
    if (kpiDoneReps) kpiDoneReps.textContent = String(data.totalRepsDone);
    if (kpiPlannedReps) kpiPlannedReps.textContent = `de ${data.totalRepsPlanned} reps (4×12)`;
    if (kpiKcal) kpiKcal.textContent = `${data.estimatedKcal} kcal`;
    if (kpiSessions) kpiSessions.textContent = String((state.history || []).length);

    // 1. Renderizar Gráfico de Barras Diario
    const barsChart = document.getElementById('daily-bars-chart');
    if (barsChart) {
      barsChart.innerHTML = '';
      for (const dayInfo of data.perDay) {
        const col = document.createElement('div');
        col.className = 'bar-col';
        if (dayInfo.doneSets === 0 && dayInfo.plannedSets > 0) {
          col.classList.add('is-planned-only');
        }

        const pct =
          dayInfo.plannedSets > 0
            ? dayInfo.doneSets > 0
              ? Math.round((dayInfo.doneSets / dayInfo.plannedSets) * 100)
              : 18
            : 0;

        const valSpan = document.createElement('span');
        valSpan.className = 'bar-val';
        valSpan.textContent = `${dayInfo.doneSets}/${dayInfo.plannedSets}`;

        const track = document.createElement('div');
        track.className = 'bar-track';

        const fill = document.createElement('div');
        fill.className = 'bar-fill';
        fill.style.setProperty('--bar-pct', `${pct}%`);
        track.appendChild(fill);

        const daySpan = document.createElement('span');
        daySpan.className = 'bar-day';
        daySpan.textContent = dayInfo.shortName;

        col.append(valSpan, track, daySpan);
        col.addEventListener('click', () => {
          state.selectedDay = dayInfo.id;
          saveState();
          renderAll();
        });
        barsChart.appendChild(col);
      }
    }

    // 2. Renderizar Donut Chart (conic-gradient) + Tabla Semántica Accesible
    const donutEl = document.getElementById('muscle-donut-chart');
    const centerTotalEl = document.getElementById('donut-center-total');
    const tbodyEl = document.getElementById('muscle-stats-tbody');

    const entries = Object.entries(data.muscleMap).map(([name, item], index) =>
      [name, { ...item, color: `var(--chart-color-${index + 1}, ${item.color})` }]);
    const totalPlannedSets = entries.reduce((acc, [, item]) => acc + item.sets, 0) || 1;

    if (centerTotalEl) {
      centerTotalEl.textContent = String(totalPlannedSets);
    }

    if (donutEl) {
      let accPct = 0;
      const stops = [];
      for (const [, item] of entries) {
        const slicePct = (item.sets / totalPlannedSets) * 100;
        const start = accPct.toFixed(1);
        accPct += slicePct;
        const end = accPct.toFixed(1);
        stops.push(`${item.color} ${start}% ${end}%`);
      }
      donutEl.style.background = `conic-gradient(${stops.join(', ')})`;
    }

    if (tbodyEl) {
      tbodyEl.innerHTML = '';
      for (const [groupName, item] of entries) {
        const tr = document.createElement('tr');
        const tdName = document.createElement('td');
        const dot = document.createElement('span');
        dot.className = 'swatch-dot';
        dot.style.setProperty('--swatch-color', item.color);
        tdName.append(dot, document.createTextNode(groupName));

        const tdDone = document.createElement('td');
        tdDone.textContent = `${item.completedSets}`;

        const tdTarget = document.createElement('td');
        tdTarget.textContent = `${item.sets} series`;

        tr.append(tdName, tdDone, tdTarget);
        tbodyEl.appendChild(tr);
      }
    }

    // 3. Renderizar Historial de Entrenamientos
    const historyList = document.getElementById('workout-history-list');
    if (historyList) {
      historyList.innerHTML = '';
      if (!state.history || state.history.length === 0) {
        const emptyLi = document.createElement('li');
        emptyLi.className = 'history-item';
        emptyLi.textContent = 'Aquí aparecerán tus entrenamientos cuando termines o registres una sesión. El borrador de arriba es independiente del historial.';
        historyList.appendChild(emptyLi);
      } else {
        for (const item of state.history) {
          const li = document.createElement('li');
          li.className = `history-item ${item.status === 'completed' ? 'is-completed-session' : 'is-truncated-session'}`;
          const dateStr = item.formattedDate || new Date(item.dateISO).toLocaleDateString('es-PE', {
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit'
          });
          const durBadge = item.durationText ? ` · ⏱️ ${item.durationText}` : '';
          const noteLine = item.sessionNote ? `<div class="history-session-note"><small>${escapeHtml(item.sessionNote)}</small></div>` : '';
          const statusBadge = item.status === 'completed'
            ? '<span class="history-badge-completed">✓ Culminado</span>'
            : '<span class="history-badge-truncated">⚠️ Truncado</span>';

          li.innerHTML = `
            <div>
              <div style="display: flex; align-items: center; gap: 8px;">
                <strong>${escapeHtml(item.dayName)}: ${escapeHtml(item.title)}</strong>
                ${statusBadge}
              </div>
              <div><small>${escapeHtml(dateStr)}${escapeHtml(durBadge)}</small></div>
              ${noteLine}
            </div>
            <div style="text-align: right;">
              <strong style="color: #ef4444;">${escapeHtml(item.setsDone)}/${escapeHtml(item.setsPlanned)} series (${escapeHtml(item.completionRate || '100%')})</strong>
              <div><span>🏋️ ${escapeHtml(item.volumeKg)} kg</span> · <small>${escapeHtml(item.totalRepsDone || 0)} reps</small></div>
            </div>
          `;
          const editor = document.createElement('details'); editor.className = 'history-note-editor';
          const summary = document.createElement('summary'); summary.textContent = item.sessionNote ? 'Editar o borrar nota' : 'Añadir una nota';
          const label = document.createElement('label'); label.textContent = `Nota de la sesión de ${item.dayName}`;
          const input = document.createElement('textarea'); input.rows = 3; input.maxLength = 1000; input.value = item.sessionNote || ''; label.append(input);
          const actions = document.createElement('div'); actions.className = 'journal-actions';
          const save = document.createElement('button'); save.type = 'button'; save.className = 'btn-secondary'; save.textContent = 'Guardar nota';
          save.addEventListener('click', () => updateHistorySessionNote(item.id, input.value));
          const clear = document.createElement('button'); clear.type = 'button'; clear.className = 'btn-ghost'; clear.textContent = 'Borrar nota'; clear.disabled = !item.sessionNote;
          clear.addEventListener('click', () => updateHistorySessionNote(item.id, ''));
          actions.append(save, clear); editor.append(summary, label, actions); li.append(editor);
          historyList.appendChild(li);
        }
      }
    }
  }

  function renderWeeklyMatrix() {
    const grid = document.getElementById('weekly-matrix-grid');
    if (!grid) return;
    grid.innerHTML = '';

    for (const dayKey of DAYS_ORDER) {
      const day = state.schedule[dayKey];
      const card = document.createElement('div');
      card.className = 'matrix-day-card';

      const header = document.createElement('div');
      header.className = 'matrix-day-header';

      const strong = document.createElement('strong');
      strong.textContent = day.dayName;

      const completed = isDayCompleted(dayKey);
      if (completed) {
        card.classList.add('is-completed', 'is-culminated-red');
      }

      const statusSpan = document.createElement('span');
      statusSpan.className = 'matrix-day-status';
      if (completed) {
        statusSpan.classList.add('is-culminated-red-badge');
      }

      statusSpan.textContent =
        day.status === 'skipped_to_sunday'
          ? 'Movido a Dom'
          : completed
            ? '✓ Culminado'
            : day.exercises.length === 0
              ? 'Descanso'
              : `${day.exercises.length} ejercicios`;

      header.append(strong, statusSpan);

      const titleDiv = document.createElement('div');
      titleDiv.className = 'matrix-day-title';
      titleDiv.textContent = day.title;

      const countDiv = document.createElement('div');
      countDiv.className = 'matrix-day-ex-count';
      if (day.exercises.length > 0) {
        const previewNames = day.exercises
          .slice(0, 2)
          .map(e => e.name)
          .join(' · ');
        countDiv.textContent = previewNames;
      } else {
        countDiv.textContent = 'Disponible para excepciones';
      }

      card.append(header, titleDiv, countDiv);
      card.addEventListener('click', () => {
        state.selectedDay = dayKey;
        saveState();
        renderAll();
      });

      grid.appendChild(card);
    }
  }

  // Módulo Master: Sustitución Inteligente ("Máquina Ocupada") y Alternativas Biomecánicas
  let currentSwapTarget = { dayId: null, exerciseId: null };

  function swapExerciseAlternative(dayId, exerciseId, chosenAlt = null) {
    const day = state.schedule[dayId];
    if (!day) return null;
    const ex = day.exercises.find(e => e.id === exerciseId);
    if (!ex) return null;

    if (!chosenAlt && ex.isSwappedAlternative && ex.originalSnapshot) {
      ex.name = ex.originalSnapshot.name;
      ex.equipment = ex.originalSnapshot.equipment;
      ex.spriteType = ex.originalSnapshot.spriteType;
      if (ex.originalSnapshot.loadType) ex.loadType = ex.originalSnapshot.loadType;
      if (typeof ex.originalSnapshot.loadValue !== 'undefined') ex.loadValue = ex.originalSnapshot.loadValue;
      ex.note = ex.originalSnapshot.note;
      ex.isSwappedAlternative = false;
      delete ex.originalSnapshot;
      triggerHaptic([35]);
      saveState();
      renderExercisesList();
      if (state.activeScreen === 'workout') {
        renderWorkoutFocusScreen();
      }
      showCelebrationToast(`↩️ Ejercicio restaurado: ${ex.name}`);
      return ex;
    }

    const detectedKey = GYM_VISUALS ? GYM_VISUALS.detectExerciseAnimationType(ex) : 'back_row_seated';
    let altMeta = chosenAlt;

    if (!altMeta) {
      if (GYM_VISUALS && typeof GYM_VISUALS.getExerciseAlternatives === 'function') {
        const alts = GYM_VISUALS.getExerciseAlternatives(ex);
        if (alts && alts.length > 0) {
          const first = alts[0];
          altMeta = {
            altName: first.name,
            altEquipment: first.equipment,
            altSpriteType: first.spriteType,
            loadType: first.loadType,
            loadValue: first.loadValue,
            altNote: first.reason
          };
        }
      }
      if (!altMeta && GYM_VISUALS && GYM_VISUALS.EXERCISE_ALTERNATIVES_MAP) {
        altMeta = GYM_VISUALS.EXERCISE_ALTERNATIVES_MAP[detectedKey] ||
          GYM_VISUALS.EXERCISE_ALTERNATIVES_MAP.back_row_seated;
      }
    }

    if (!altMeta) return null;

    if (!ex.originalSnapshot) {
      ex.originalSnapshot = {
        name: ex.name,
        equipment: ex.equipment,
        spriteType: ex.spriteType || detectedKey,
        loadType: ex.loadType,
        loadValue: ex.loadValue,
        note: ex.note
      };
    }

    ex.name = altMeta.altName || altMeta.name;
    ex.equipment = altMeta.altEquipment || altMeta.equipment;
    const targetSprite = altMeta.altSpriteType || altMeta.spriteType;
    if (targetSprite) {
      ex.spriteType = String(targetSprite).replace(/_/g, '-');
    }
    ex.note = altMeta.altNote || altMeta.reason || ex.note;
    if (altMeta.loadType) ex.loadType = altMeta.loadType;
    if (typeof altMeta.loadValue !== 'undefined') ex.loadValue = altMeta.loadValue;
    ex.isSwappedAlternative = true;

    triggerHaptic([45, 35]);
    saveState();
    renderExercisesList();
    if (state.activeScreen === 'workout') {
      renderWorkoutFocusScreen();
    }
    showCelebrationToast(`🔄 Alternativa activada: ${ex.name}`);
    return ex;
  }

  function openExerciseSwapModal(dayId, exerciseId) {
    const day = state.schedule[dayId];
    if (!day) return;
    const ex = day.exercises.find(e => e.id === exerciseId);
    if (!ex) return;

    currentSwapTarget = { dayId, exerciseId };
    const dialog = document.getElementById('exercise-swap-dialog');
    if (dialog) dialog.returnValue = '';
    const nameEl = document.getElementById('swap-current-name');
    const metaEl = document.getElementById('swap-current-meta');
    const listEl = document.getElementById('swap-alternatives-list');
    const btnRestore = document.getElementById('btn-restore-swap-original');

    if (nameEl) nameEl.textContent = ex.name;
    if (metaEl) {
      const loadStr = ex.loadType === 'nivel' ? `Nivel ${ex.loadValue}` : `${ex.loadValue} kg`;
      metaEl.textContent = `${ex.sets || 4} × ${ex.reps || 12} reps · ${loadStr} · ${ex.equipment || 'Máquina'}`;
    }

    if (btnRestore) {
      btnRestore.hidden = !Boolean(ex.isSwappedAlternative && ex.originalSnapshot);
    }

    if (listEl) {
      listEl.innerHTML = '';
      const alts = (GYM_VISUALS && typeof GYM_VISUALS.getExerciseAlternatives === 'function')
        ? GYM_VISUALS.getExerciseAlternatives(ex)
        : [];

      const categoryLabels = {
        cable: { badge: '🟡 Polea / Cable', cls: 'cat-cable' },
        machine: { badge: '🔴 Máquina Guiada', cls: 'cat-machine' },
        free_weight: { badge: '🟢 Peso Libre / Mancuerna', cls: 'cat-freeweight' }
      };

      if (alts.length === 0) {
        listEl.innerHTML = '<p class="swap-empty">No se encontraron alternativas directas para este movimiento.</p>';
      } else {
        alts.forEach(alt => {
          const catInfo = categoryLabels[alt.category] || { badge: '⚡ Alternativa', cls: 'cat-generic' };
          const spriteInfo = (GYM_VISUALS && typeof GYM_VISUALS.getExerciseSpriteInfo === 'function')
            ? GYM_VISUALS.getExerciseSpriteInfo(alt, state.userProfile?.gender)
            : { spriteUrl: '', cssModifier: 'sprite-unavailable', row: 'single' };
          const rowClass = spriteInfo.row === 'bottom' ? 'sprite-row-bottom' : 'sprite-row-top';

          const card = document.createElement('div');
          card.className = `swap-card ${catInfo.cls}`;
          card.innerHTML = `
            <div class="swap-card-top">
              <span class="swap-badge ${catInfo.cls}">${catInfo.badge}</span>
              <span class="swap-equip">${escapeHtml(alt.equipment)}</span>
            </div>
            <div class="swap-card-preview-box ${spriteInfo.cssModifier || ''} ${rowClass}" title="${escapeHtml(alt.name)}">
              <div class="swap-card-preview-frame" style="background-image: ${spriteInfo.spriteUrl ? `url('${spriteInfo.spriteUrl}')` : 'none'};"></div>
            </div>
            <h4 class="swap-name">${escapeHtml(alt.name)}</h4>
            <p class="swap-reason">${escapeHtml(alt.reason)}</p>
            <div class="swap-card-footer">
              <button type="button" class="btn-primary btn-apply-this-swap">⚡ Usar este Ejercicio</button>
            </div>
          `;
          card.querySelector('.btn-apply-this-swap').addEventListener('click', () => {
            swapExerciseAlternative(dayId, exerciseId, alt);
            if (dialog && typeof dialog.close === 'function') {
              dialog.close();
            }
          });
          listEl.appendChild(card);
        });
      }
    }

    if (dialog && typeof dialog.showModal === 'function') {
      try {
        dialog.showModal();
      } catch (_) {}
    }
  }

  // =========================================================================
  // CATÁLOGO DE INVESTIGACIÓN CLÍNICA Y BIOMECÁNICA: EJERCICIOS CORRECTIVOS
  // =========================================================================

  const THERAPEUTIC_CONDITIONS = {
    flat_feet_fasciitis: {
      id: 'flat_feet_fasciitis',
      name: 'Pie Plano y Fascitis Plantar',
      icon: '🦶',
      badge: 'Rehabilitación Podal & Bóveda Plantar',
      shortDesc: 'Colapso del arco medial, pronación del retropié y sobrecarga mecánica en la fascia plantar.',
      biomechanics: 'El pie plano se produce por insuficiencia del músculo tibial posterior y debilidad de los músculos intrínsecos del pie (flexor corto del hallux, abductor del dedo gordo y lumbricales), lo que provoca la caída del arco longitudinal interno y sobretensión constante sobre la fascia plantar. Este protocolo restaura el trípode podal, fortalece la bóveda y descomprime las inserciones calcáneas.',
      exercises: [
        {
          id: 'therapy_short_foot',
          name: 'Short Foot (Pie Corto de Janda)',
          target: 'Musculatura Intrínseca (Flexor corto y abductor del hallux)',
          prescription: '3 series × 10 reps (Sostener 5-8 seg)',
          duration: '3 min',
          instruction: 'Descalzo con la planta plana en el suelo, desliza la cabeza del primer metatarsiano hacia el talón para elevar el arco medial SIN doblar ni encoger los dedos en garra. Sostén la contracción durante 5 a 8 segundos antes de relajar.',
          caution: 'Trípode podal: Mantén en contacto firme el talón, la base del primer metatarso y la del quinto metatarso sin despegarlos.'
        },
        {
          id: 'therapy_fascia_ball_roll',
          name: 'Liberación Miofascial con Pelota de Tenis/Golf',
          target: 'Aponeurosis Plantar y Fascia Profunda',
          prescription: '2 a 3 minutos continuos por pie',
          duration: '3 min',
          instruction: 'De pie o sentado, rueda lentamente una pelota semirrígida bajo la planta del pie desde el calcáneo hasta la base de los metatarsos. Aplica presión constante y, al detectar puntos gatillo, mantén la presión estática respirando profundo.',
          caution: 'Presión firme pero tolerable (4/10 de molestia); no generes dolor agudo que provoque defensa muscular.'
        },
        {
          id: 'therapy_calf_ball_raise',
          name: 'Elevación de Talones con Pelota entre Maléolos',
          target: 'Tibial Posterior y Flexor Largo',
          prescription: '3 series × 12-15 repeticiones',
          duration: '4 min',
          instruction: 'Coloca una pelota de tenis apretada firmemente entre ambos tobillos (maléolos mediales). Sube a puntillas contrayendo gemelos y manteniendo la pelota aprisionada para forzar la inversión calcánea y reclutar activamente el tibial posterior.',
          caution: 'Evita que los tobillos se abran hacia afuera al descender; realiza una bajada excéntrica controlada de 2 a 3 segundos.'
        },
        {
          id: 'therapy_hallux_stretch',
          name: 'Estiramiento DiGiovanni de Fascia y Hallux',
          target: 'Banda Medial de la Fascia Plantar',
          prescription: '3 series × 30 seg por cada pie',
          duration: '2 min',
          instruction: 'Cruza la pierna afectada sobre la otra rodilla. Con una mano sujeta los dedos de los pies (en especial el dedo gordo) y llévalos hacia atrás en dorsiflexión máxima hacia la tibia, mientras con la otra mano palpas la tensión de la fascia en el arco.',
          caution: 'Tracción constante y elástica sin rebotes; ideal realizarlo antes del apoyo tras periodos de descanso.'
        },
        {
          id: 'therapy_towel_curls',
          name: 'Recogida de Toalla con Dedos (Toe Curls)',
          target: 'Flexores Cortos y Lumbricales Podales',
          prescription: '3 series × 12 contracciones completas',
          duration: '3 min',
          instruction: 'Siéntate descalzo en una silla con los talones firmemente apoyados en el borde de una toalla extendida en el suelo. Mediante la flexión y agarre de los dedos, arruga y arrastra la toalla hacia ti.',
          caution: 'El talón no debe despegarse del suelo durante la tracción.'
        }
      ]
    },
    knees: {
      id: 'knees',
      name: 'Molestias en Rodillas (Tendinitis & Meniscos)',
      icon: '🦵',
      badge: 'Protección de Tendón Rotuliano',
      shortDesc: 'Disminución del estrés femororrotuliano y control del valgo dinámico con glúteo medio.',
      biomechanics: 'La tendinopatía rotuliana responde eficazmente a contracciones isométricas que inducen analgesia cortical y tendinosa, mientras el fortalecimiento de abductores y rotadores externos de cadera previene el colapso medial de la rodilla.',
      exercises: [
        {
          id: 'therapy_spanish_squats',
          name: 'Spanish Squats Isométricas con Banda',
          target: 'Tendón Rotuliano y Vasto Medial',
          prescription: '4 series × 45 segundos isométricos',
          duration: '4 min',
          instruction: 'Engancha una banda resistente detrás del pliegue de las rodillas. Desciende a 70-90° manteniendo tibias perfectamente verticales y torso erguido. Sostén la posición isométrica descargando la tensión articular.',
          caution: 'No permitas que las rodillas sobrepasen la punta de los pies; mantén el peso en la mitad trasera de la planta.'
        },
        {
          id: 'therapy_monster_walks',
          name: 'Monster Walks / Pasos con Minibanda',
          target: 'Glúteo Medio y Estabilizadores de Cadera',
          prescription: '3 series × 15 pasos por lado',
          duration: '3 min',
          instruction: 'Coloca una banda elástica circular por encima de las rodillas o tobillos. Da pasos laterales controlados manteniendo tensión permanente y rodillas alineadas con el segundo dedo del pie.',
          caution: 'No permitas que las rodillas colapsen hacia adentro al dar el paso.'
        },
        {
          id: 'therapy_single_leg_bridge',
          name: 'Puente Glúteo Unipodal con Isometría',
          target: 'Glúteo Mayor y Cadena Posterior',
          prescription: '3 series × 10 reps por pierna (3s arriba)',
          duration: '3 min',
          instruction: 'Boca arriba con una pierna flexionada y la otra en el aire. Empuja desde el talón para elevar la pelvis hasta alinear rodilla, cadera y hombro, sosteniendo 3 segundos arriba con máxima contracción.',
          caution: 'Mantén la pelvis nivelada sin rotaciones asimétricas.'
        }
      ]
    },
    lower_back: {
      id: 'lower_back',
      name: 'Molestia Lumbar / Espalda Baja',
      icon: '🛡️',
      badge: 'Estabilidad Espinal McGill',
      shortDesc: 'Protocolo McGill Big 3 para rigidez de core y eliminación de compresión axial.',
      biomechanics: 'Sustituye la flexión y torsión lumbar por co-contracción de los músculos estabilizadores de la columna (transverso abdominal, multífidos y cuadrado lumbar), protegiendo discos y articulaciones facetarias.',
      exercises: [
        {
          id: 'therapy_mcgill_birddog',
          name: 'McGill Bird-Dog (Perro de Caza)',
          target: 'Multífidos, Glúteos y Dorsal Ancho',
          prescription: '3 series piramidales (6-4-2 reps de 8s)',
          duration: '3 min',
          instruction: 'En posición cuadrúpeda con abdomen en brace, extiende simultáneamente brazo derecho y pierna izquierda en línea con el torso sin arquear la zona lumbar ni balancear la pelvis.',
          caution: 'Extiende hacia atrás y adelante en longitud, no patees hacia el techo para evitar hiperextensión lumbar.'
        },
        {
          id: 'therapy_mcgill_sideplank',
          name: 'McGill Side Plank (Plancha Lateral)',
          target: 'Cuadrado Lumbar y Oblicuos',
          prescription: '3 series × 20-30 seg por lado',
          duration: '3 min',
          instruction: 'Apóyate sobre el codo manteniendo una línea recta desde la cabeza hasta los pies (o rodillas para menor palanca). Eleva la pelvis y mantén la contracción abdominal firme.',
          caution: 'No dejes caer la cadera hacia el suelo ni gires el torso hacia el frente.'
        },
        {
          id: 'therapy_mcgill_curlup',
          name: 'McGill Curl-Up Modificado',
          target: 'Recto Abdominal sin Flexión Lumbar',
          prescription: '3 series × 8 repeticiones (6s en tensión)',
          duration: '3 min',
          instruction: 'Boca arriba con manos bajo el hueco de la curvatura lumbar para sostener la lordosis natural. Una pierna flexionada y otra estirada. Despega levemente la parte alta de los hombros sin doblar cuello ni columna baja.',
          caution: 'No tires del cuello ni aplanes la zona lumbar contra las manos.'
        }
      ]
    },
    shoulders: {
      id: 'shoulders',
      name: 'Molestia en Hombros (Manguito Rotador)',
      icon: '💪',
      badge: 'Plano Escapular y Coaptación',
      shortDesc: 'Apertura del espacio subacromial y rotación externa en plano escapular.',
      biomechanics: 'Fortalece la rotación externa y la función del serrato anterior y trapecio inferior, estabilizando la escápula y reduciendo el rozamiento del tendón del supraespinoso en movimientos sobre la cabeza.',
      exercises: [
        {
          id: 'therapy_rotator_cuff_band',
          name: 'Rotaciones Externas con Banda y Toalla Axilar',
          target: 'Infraespinoso y Redondo Menor',
          prescription: '3 series × 15 repeticiones',
          duration: '3 min',
          instruction: 'Codo flexionado a 90° pegado al costado sujetando una toalla enrollada. Rota el antebrazo hacia afuera tirando de la banda sin despegar el codo ni mover la columna.',
          caution: 'La toalla no debe caerse; asegura una rotación glenohumeral pura sin compensar con tronco.'
        },
        {
          id: 'therapy_wall_slides',
          name: 'Wall Slides Escapulares en W-Y',
          target: 'Serrato Anterior y Trapecio Inferior',
          prescription: '3 series × 10 repeticiones lentas',
          duration: '3 min',
          instruction: 'De espaldas o frente a la pared con antebrazos en W. Deslízalos hacia arriba hasta formar una Y mientras elevas y rotas las escápulas activamente.',
          caution: 'Mantén costillas bajas y core firme sin arquear la espalda lumbar.'
        },
        {
          id: 'therapy_face_pull_rot',
          name: 'Face Pulls con Rotación Externa',
          target: 'Romboides, Deltoides Posterior y Manguito',
          prescription: '3 series × 15 repeticiones',
          duration: '3 min',
          instruction: 'Tracciona la cuerda o banda hacia la frente separando las manos y asegurando que los puños terminen detrás de los codos al final del tirón.',
          caution: 'No encojas los hombros hacia las orejas.'
        }
      ]
    },
    wrists: {
      id: 'wrists',
      name: 'Molestia en Muñecas (Túnel Carpiano)',
      icon: '✋',
      badge: 'Descompresión y Movilidad Carpiana',
      shortDesc: 'Deslizamiento neurodinámico del nervio mediano y fuerza isométrica neutra.',
      biomechanics: 'Reduce la presión en el túnel carpiano mediante neurodinámica suave y previene tendinitis en flexores/extensores del antebrazo fortaleciendo en agarre neutro sin torsión.',
      exercises: [
        {
          id: 'therapy_median_nerve_glide',
          name: 'Deslizamiento Neurodinámico del Nervio Mediano',
          target: 'Nervio Mediano y Retináculo Flexor',
          prescription: '3 series × 10 oscilaciones suaves',
          duration: '2 min',
          instruction: 'Con el brazo estirado lateralmente a 90°, extiende la muñeca y los dedos mientras inclinas la cabeza hacia el mismo hombro; al regresar la cabeza, flexiona ligeramente la muñeca.',
          caution: 'Movimiento fluido y suave sin forzar sensaciones eléctricas o dolor.'
        },
        {
          id: 'therapy_wrist_ext_flex_stretch',
          name: 'Estiramiento Suave de Flexores y Extensores',
          target: 'Músculos Flexores y Extensores del Antebrazo',
          prescription: '3 series × 25 seg por lado',
          duration: '2 min',
          instruction: 'Extiende el brazo con palma hacia arriba y ayuda con la otra mano a llevar suavemente la mano hacia atrás manteniendo el codo extendido.',
          caution: 'Tracción progresiva sin forzar la articulación radiocarpiana.'
        },
        {
          id: 'therapy_neutral_grip_hold',
          name: 'Agarre Neutro Isométrico con Toalla / Barra Gruesa',
          target: 'Estabilizadores Estáticos de Muñeca',
          prescription: '3 series × 30 segundos de prensión',
          duration: '2 min',
          instruction: 'Aprieta firmemente una toalla enrollada o mango grueso manteniendo la muñeca en posición 100% neutra sin desviación cubital ni radial.',
          caution: 'No hiperextiendas la muñeca durante la presión.'
        }
      ]
    },
    none: {
      id: 'none',
      name: 'Sin Restricciones Articulares',
      icon: '✨',
      badge: 'Entrenamiento Completo 100%',
      shortDesc: 'Aparato locomotor en estado óptimo sin limitaciones mecánicas.',
      biomechanics: 'Tu estructura articular y muscular se encuentra en condiciones óptimas para ejecutar los patrones de movimiento estándar con sobrecarga progresiva regular.',
      exercises: []
    }
  };

  // Módulo de Onboarding y Perfil Biométrico Dinámico
  function getUserProfile() {
    return deepClone(state.userProfile);
  }

  function getTherapeuticConditions() {
    return deepClone(THERAPEUTIC_CONDITIONS);
  }

  function updateProfilePreviewFromInputs() {
    const previewEl = document.getElementById('profile-preview-text');
    if (!previewEl) return;

    const gender = document.getElementById('profile-gender-select')?.value || 'male';
    const weight = Number(document.getElementById('profile-weight-input')?.value) || 75;
    const height = Number(document.getElementById('profile-height-input')?.value) || 175;
    const level = document.getElementById('profile-level-select')?.value || 'intermediate';
    const goal = document.getElementById('profile-goal-select')?.value || 'hypertrophy';
    const days = Number(document.getElementById('profile-days-select')?.value) || 6;

    const condSelect = document.getElementById('profile-conditions-select');
    const limitsSelect = document.getElementById('profile-limitations-select');
    const condVal = condSelect?.value || limitsSelect?.value || 'none';

    // Sincronizar selectores
    if (condSelect && limitsSelect) {
      if (document.activeElement === condSelect) limitsSelect.value = condSelect.value;
      else if (document.activeElement === limitsSelect) condSelect.value = limitsSelect.value;
    }

    const heightM = height / 100;
    const bmi = (weight / (heightM * heightM)).toFixed(1);

    const goalDescriptions = {
      hypertrophy: '4 series × 10-12 reps · 75s descanso (Volumen óptimo y congestión)',
      strength: '4-5 series × 6-8 reps · 90-120s descanso (Alta tensión mecánica y fuerza)',
      fat_loss: '3-4 series × 12-15 reps · 60s descanso (Densidad metabólica y definición)',
      health: '3 series × 12-15 reps · 60-75s descanso (Acondicionamiento y longevidad)'
    };

    const levelDescriptions = {
      beginner: 'Principiante: RIR 3-4 (Cargas controladas al 72% para asimilar patrones)',
      intermediate: 'Intermedio: RIR 1-2 (Cargas base 100% con sobrecarga progresiva)',
      advanced: 'Avanzado: RIR 0-1 (Cargas altas 125% cerca del fallo muscular)'
    };

    const condObj = THERAPEUTIC_CONDITIONS[condVal] || THERAPEUTIC_CONDITIONS.none;
    const condHintEl = document.getElementById('profile-condition-preview');
    if (condHintEl) {
      if (condVal === 'flat_feet_fasciitis') {
        condHintEl.innerHTML = `🦶 <strong>Pie Plano y Fascitis Plantar:</strong> Se activará el protocolo podal de 5 ejercicios clínicos (Short Foot, masaje miofascial, tibial posterior, estiramiento DiGiovanni) integrados directamente en tu calentamiento.`;
      } else if (condVal === 'knees') {
        condHintEl.innerHTML = `🦵 <strong>Cuidado de Rodillas:</strong> Se priorizan Spanish Squats isométricas y trabajo de glúteo medio, sustituyendo sentadillas profundas.`;
      } else if (condVal === 'lower_back') {
        condHintEl.innerHTML = `🛡️ <strong>Cuidado Lumbar:</strong> Se activa el protocolo McGill Big 3 (Bird-dog, side plank, curl-up) y se eliminan cargas axiales compresivas.`;
      } else if (condVal === 'shoulders') {
        condHintEl.innerHTML = `💪 <strong>Cuidado de Hombros:</strong> Se priorizan rotadores externos, plano escapular a 30° y descompresión subacromial.`;
      } else if (condVal === 'wrists') {
        condHintEl.innerHTML = `✋ <strong>Cuidado de Muñecas:</strong> Se integran deslizamientos del nervio mediano y agarres neutros para descompresión del túnel carpiano.`;
      } else {
        condHintEl.innerHTML = `✨ <strong>Sin restricciones:</strong> Rutina regular 100% estándar con sobrecarga progresiva regular.`;
      }
    }

    const genderText = gender === 'female' ? 'Mujer' : 'Hombre';
    previewEl.innerHTML = `
      <strong>Perfil:</strong> ${escapeHtml(genderText)}, ${escapeHtml(weight)} kg, ${escapeHtml(height)} cm (IMC ${escapeHtml(bmi)}).<br>
      <strong>Intensidad:</strong> ${escapeHtml(levelDescriptions[level] || levelDescriptions.intermediate)}.<br>
      <strong>Objetivo:</strong> ${escapeHtml(goalDescriptions[goal] || goalDescriptions.hypertrophy)}.<br>
      <strong>Cuidado Articular:</strong> ${escapeHtml(condObj.icon)} ${escapeHtml(condObj.name)}.<br>
      <strong>Frecuencia:</strong> ${escapeHtml(days)} días/semana con acomodación inteligente ante imprevistos.
    `;
  }

  function openProfileOnboardingDialog(isFirstTime = false) {
    const dialog = document.getElementById('profile-onboarding-dialog');
    if (dialog) dialog.returnValue = '';
    if (!dialog) return;

    const p = state.userProfile || {};
    const nameInput = document.getElementById('profile-name-input');
    const genderSelect = document.getElementById('profile-gender-select');
    const ageInput = document.getElementById('profile-age-input');
    const weightInput = document.getElementById('profile-weight-input');
    const heightInput = document.getElementById('profile-height-input');
    const levelSelect = document.getElementById('profile-level-select');
    const goalSelect = document.getElementById('profile-goal-select');
    const daysSelect = document.getElementById('profile-days-select');
    const limitsSelect = document.getElementById('profile-limitations-select');
    const condSelect = document.getElementById('profile-conditions-select');
    const btnCancel = document.getElementById('btn-cancel-profile');

    const condVal = p.physicalCondition || p.limitations || 'none';

    if (nameInput) { nameInput.value = hasUsername() ? (p.username || p.name || '') : ''; nameInput.setCustomValidity(''); }
    if (genderSelect) genderSelect.value = p.gender || 'male';
    if (ageInput) ageInput.value = p.age || 28;
    if (weightInput) weightInput.value = p.weightKg || 75;
    if (heightInput) heightInput.value = p.heightCm || 175;
    if (levelSelect) levelSelect.value = p.fitnessLevel || 'intermediate';
    if (goalSelect) goalSelect.value = p.primaryGoal || 'hypertrophy';
    if (daysSelect) daysSelect.value = String(p.daysPerWeek || 6);
    if (limitsSelect) limitsSelect.value = condVal;
    if (condSelect) condSelect.value = condVal;

    if (btnCancel) {
      btnCancel.hidden = !hasUsername();
    }
    document.getElementById('btn-close-profile-dialog').hidden = !hasUsername();
    dialog.setAttribute('closedby', hasUsername() ? 'any' : 'none');
    updateProfilePreviewFromInputs();

    if (typeof dialog.showModal === 'function') {
      try {
        dialog.showModal();
      } catch (_) {
        dialog.setAttribute('open', '');
      }
    } else {
      dialog.setAttribute('open', '');
    }
    dialog.hidden = false;
    dialog.setAttribute('open', '');
    // Opening an existing profile should not summon the keyboard and hide
    // most of the form in landscape. Registration still starts at the name.
    if (!hasUsername()) nameInput?.focus({preventScroll: true});
  }

  function saveUserProfile(profileData) {
    const username = normalizeUsername(profileData.username ?? profileData.name ?? 'Atleta');
    if (username.length < 2 || username.length > 30) throw new RangeError('Escribe un nombre de usuario de 2 a 30 caracteres.');
    const previousProfile = state.userProfile || {};
    const condVal = (profileData.physicalCondition || profileData.limitations || 'none').trim();
    state.userProfile = {
      configured: true,
      name: username,
      username,
      gender: profileData.gender || 'male',
      age: Number(profileData.age) || 28,
      weightKg: Number(profileData.weightKg) || 75,
      heightCm: Number(profileData.heightCm) || 175,
      fitnessLevel: profileData.fitnessLevel || 'intermediate',
      primaryGoal: profileData.primaryGoal || 'hypertrophy',
      daysPerWeek: Number(profileData.daysPerWeek) || 6,
      limitations: condVal,
      physicalCondition: condVal,
      updatedAt: new Date().toISOString()
    };

    const trainingChanged = !previousProfile.configured || ['gender', 'age', 'weightKg', 'heightCm', 'fitnessLevel', 'primaryGoal', 'daysPerWeek', 'physicalCondition']
      .some(key => state.userProfile[key] !== (key === 'physicalCondition' ? (previousProfile.physicalCondition || previousProfile.limitations || 'none') : previousProfile[key]));
    let preservedSessions = 0;
    if (trainingChanged && GYM_VISUALS && typeof GYM_VISUALS.generatePersonalizedSchedule === 'function') {
      const previousSchedule = state.schedule;
      const nextSchedule = GYM_VISUALS.generatePersonalizedSchedule(state.userProfile, GYM_DATA.INITIAL_SCHEDULE);
      const protectedDays = preserveStartedSessions(nextSchedule, previousSchedule, previousProfile.configured);
      preservedSessions = protectedDays.size;
      state.schedule = nextSchedule;
    }
    if (trainingChanged) enforceRestDaysCount();
    saveState();
    renderAll();
    if (trainingChanged) playScheduleRecalcAnimation();
    triggerHaptic([60, 40, 80]);
    showCelebrationToast(trainingChanged
      ? `Rutina personalizada para ${username}${preservedSessions ? `. Se conservan ${preservedSessions} sesiones iniciadas o registradas.` : ''}`
      : `Nombre de usuario actualizado: ${username}`);
    return state.userProfile;
  }

  function setPhysicalCondition(condKey) {
    if (!THERAPEUTIC_CONDITIONS[condKey]) condKey = 'none';
    if (!state.userProfile) state.userProfile = { configured: true };
    state.userProfile.physicalCondition = condKey;
    state.userProfile.limitations = condKey;

    if (GYM_VISUALS && typeof GYM_VISUALS.generatePersonalizedSchedule === 'function') {
      const nextSchedule = GYM_VISUALS.generatePersonalizedSchedule(state.userProfile, GYM_DATA.INITIAL_SCHEDULE);
      preserveStartedSessions(nextSchedule);
      state.schedule = nextSchedule;
    }

    enforceRestDaysCount();
    saveState();
    renderAll();
    const condObj = THERAPEUTIC_CONDITIONS[condKey];
    showCelebrationToast(`🩺 Condición actualizada: ${condObj.icon} ${condObj.name}`);
    return state.userProfile;
  }

  function applyTherapyWarmupAction(forcedDayId) {
    const dayId = forcedDayId || state.selectedDay;
    state.integratedTherapyActive = true;
    renderWarmupChecklist();
    renderCorrectiveTherapyPanel();

    const condKey = state.userProfile?.physicalCondition || state.userProfile?.limitations || 'flat_feet_fasciitis';
    const condObj = THERAPEUTIC_CONDITIONS[condKey] || THERAPEUTIC_CONDITIONS.flat_feet_fasciitis;

    showCelebrationToast(`🩺 Ejercicios de ${condObj.name} integrados al calentamiento de hoy`);
    triggerHaptic([60, 40, 80]);
    saveState();
  }

  function renderCorrectiveTherapyPanel() {
    const collapsible = document.getElementById('corrective-therapy-collapsible');
    if (!collapsible) return;

    const condKey = state.userProfile?.physicalCondition || state.userProfile?.limitations || 'none';
    // Si el usuario no tiene condición, mostramos por defecto Pie Plano / Fascitis como protocolo clínico de muestra
    const activeKey = (condKey !== 'none' && THERAPEUTIC_CONDITIONS[condKey]) ? condKey : 'flat_feet_fasciitis';
    const condObj = THERAPEUTIC_CONDITIONS[activeKey] || THERAPEUTIC_CONDITIONS.flat_feet_fasciitis;

    const iconEl = document.getElementById('therapy-condition-icon');
    const titleEl = document.getElementById('therapy-title-text');
    const pillEl = document.getElementById('therapy-condition-pill');
    const introEl = document.getElementById('therapy-clinical-intro');
    const gridEl = document.getElementById('therapy-exercises-grid');
    const applyBtn = document.getElementById('btn-apply-therapy-warmup');

    if (iconEl) iconEl.textContent = condObj.icon;
    if (titleEl) titleEl.textContent = `Terapia Articular & Ejercicios Correctivos: ${condObj.name}`;
    if (pillEl) pillEl.textContent = `${condObj.exercises.length} Ejercicios Clínicos`;

    if (introEl) {
      introEl.innerHTML = `
        <div style="margin-bottom: 4px;">
          <span style="font-size: 0.72rem; font-weight: 800; text-transform: uppercase; color: #38bdf8; letter-spacing: 0.04em;">🔬 BASE BIOMECÁNICA & CLÍNICA</span>
        </div>
        <strong>Diagnóstico & Causa Mecánica:</strong> ${escapeHtml(condObj.biomechanics)}
      `;
    }

    if (gridEl) {
      gridEl.innerHTML = condObj.exercises.map(ex => `
        <div class="therapy-exercise-card" data-therapy-id="${ex.id}">
          <div class="therapy-card-top">
            <strong class="therapy-card-title">${condObj.icon} ${ex.name}</strong>
            <span class="therapy-target-tag">${ex.target}</span>
          </div>
          <div class="therapy-prescription-badge">
            <span>⏱️ ${ex.prescription}</span>
            <span>· ${ex.duration}</span>
          </div>
          <p class="therapy-instruction-text"><strong>Técnica de Ejecución:</strong> ${ex.instruction}</p>
          <div class="therapy-caution-box">
            <strong>⚠️ Precaución Biomecánica:</strong> ${ex.caution}
          </div>
        </div>
      `).join('');
    }

    if (applyBtn) {
      if (state.integratedTherapyActive) {
        applyBtn.textContent = '✅ Integrados a la Sesión de Hoy';
        applyBtn.classList.add('is-applied');
      } else {
        applyBtn.textContent = '➕ Integrar a mi Sesión de Calentamiento de Hoy';
        applyBtn.classList.remove('is-applied');
      }

      if (!applyBtn.dataset.boundListener) {
        applyBtn.dataset.boundListener = 'true';
        applyBtn.addEventListener('click', () => {
          applyTherapyWarmupAction();
        });
      }
    }
  }

  let activeRehabInspectKey = 'flat_feet_fasciitis';

  function renderTherapeuticRehabHub() {
    const hubContent = document.getElementById('therapeutic-hub-content');
    const hubBadge = document.getElementById('rehab-hub-condition-badge');
    if (!hubContent) return;

    const currentKey = state.userProfile?.physicalCondition || state.userProfile?.limitations || 'none';
    const condKeys = ['flat_feet_fasciitis', 'knees', 'lower_back', 'shoulders', 'wrists'];

    if (hubBadge) {
      const currentObj = THERAPEUTIC_CONDITIONS[currentKey] || THERAPEUTIC_CONDITIONS.none;
      hubBadge.textContent = `${currentObj.icon} ${currentObj.name}`;
    }

    const activeObj = THERAPEUTIC_CONDITIONS[activeRehabInspectKey] || THERAPEUTIC_CONDITIONS.flat_feet_fasciitis;
    const isThisConditionActive = (currentKey === activeRehabInspectKey);

    hubContent.innerHTML = `
      <p class="overview-intro">
        Consulta la biblioteca de biomecánica clínica y prescribe ejercicios de rehabilitación para corregir patrones motores, proteger articulaciones y resolver lesiones como pie plano, fascitis plantar o molestias axiales.
      </p>

      <div class="rehab-tabs-row" id="rehab-tabs-row">
        ${condKeys.map(key => {
          const c = THERAPEUTIC_CONDITIONS[key];
          const isSelected = (key === activeRehabInspectKey);
          return `
            <button type="button" class="rehab-tab-btn ${isSelected ? 'is-active' : ''}" data-rehab-key="${key}">
              ${c.icon} ${c.name}
            </button>
          `;
        }).join('')}
      </div>

      <div class="rehab-protocol-detail" style="background: rgba(30, 41, 59, 0.5); border: 1px solid rgba(56, 189, 248, 0.25); border-radius: 10px; padding: 14px; margin-top: 10px;">
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 10px;">
          <div>
            <span style="font-size: 0.74rem; font-weight: 800; color: #38bdf8; text-transform: uppercase;">${activeObj.badge}</span>
            <h3 style="font-size: 1.05rem; font-weight: 800; color: #f8fafc; margin: 2px 0 0 0;">${activeObj.icon} ${activeObj.name}</h3>
          </div>
          <button type="button" id="btn-activate-hub-condition" class="btn-primary" style="font-size: 0.8rem; padding: 6px 14px;">
            ${isThisConditionActive ? '✓ Condición Actual en mi Perfil' : '🎯 Establecer como mi Condición Activa'}
          </button>
        </div>

        <p style="font-size: 0.84rem; line-height: 1.5; color: #cbd5e1; margin-bottom: 12px;">
          <strong>Explicación Biomecánica:</strong> ${activeObj.biomechanics}
        </p>

        <div class="therapy-exercises-grid">
          ${activeObj.exercises.map(ex => `
            <div class="therapy-exercise-card" data-therapy-id="${ex.id}">
              <div class="therapy-card-top">
                <strong class="therapy-card-title">${activeObj.icon} ${ex.name}</strong>
                <span class="therapy-target-tag">${ex.target}</span>
              </div>
              <div class="therapy-prescription-badge">
                <span>⏱️ ${ex.prescription}</span>
                <span>· ${ex.duration}</span>
              </div>
              <p class="therapy-instruction-text"><strong>Técnica de Ejecución:</strong> ${ex.instruction}</p>
              <div class="therapy-caution-box">
                <strong>⚠️ Precaución:</strong> ${ex.caution}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    // Asignar eventos a las pestañas del Hub
    hubContent.querySelectorAll('.rehab-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeRehabInspectKey = btn.dataset.rehabKey;
        renderTherapeuticRehabHub();
      });
    });

    const activateBtn = document.getElementById('btn-activate-hub-condition');
    if (activateBtn && !isThisConditionActive) {
      activateBtn.addEventListener('click', () => {
        setPhysicalCondition(activeRehabInspectKey);
      });
    }
  }

  function renderUserProfileSummary() {
    const p = state.userProfile;
    const headerTag = document.getElementById('header-profile-tag');
    if (headerTag) {
      if (p && p.configured) {
        headerTag.textContent = `${p.name || 'Atleta'} · ${p.weightKg || 75}kg`;
        headerTag.title = `Perfil activo: ${p.name || 'Atleta'} (${p.weightKg || 75}kg) · ${p.fitnessLevel}`;
      } else {
        headerTag.textContent = 'Mi Perfil';
        headerTag.title = 'Configurar parámetros de perfil de entrenamiento';
      }
    }

    const summaryEl = document.getElementById('profile-card-summary');
    if (!summaryEl) return;

    if (!p || !p.configured) {
      summaryEl.innerHTML = `
        <div class="profile-empty-state">
          <p>⚠️ Aún no has configurado tu perfil biométrico inicial.</p>
          <button type="button" id="btn-quick-onboarding" class="btn-primary" style="margin-top: 8px;">
            🚀 Configurar mi Perfil Ahora
          </button>
        </div>
      `;
      document.getElementById('btn-quick-onboarding')?.addEventListener('click', () => {
        openProfileOnboardingDialog(false);
      });
      return;
    }

    const heightM = (p.heightCm || 175) / 100;
    const bmi = ((p.weightKg || 75) / (heightM * heightM)).toFixed(1);
    const genderLabel = p.gender === 'female' ? 'Mujer' : 'Hombre';
    const goalLabels = {
      hypertrophy: '💪 Hipertrofia Muscular',
      strength: '🏋️ Fuerza Máxima y Potencia',
      fat_loss: '🔥 Definición y Pérdida Grasa',
      health: '🧘 Salud y Acondicionamiento'
    };
    const levelLabels = {
      beginner: '🟢 Principiante (RIR 3-4)',
      intermediate: '🟡 Intermedio (RIR 1-2)',
      advanced: '🔴 Avanzado (RIR 0-1)'
    };

    const condKey = p.physicalCondition || p.limitations || 'none';
    const condObj = THERAPEUTIC_CONDITIONS[condKey] || THERAPEUTIC_CONDITIONS.none;

    summaryEl.innerHTML = `
      <div class="profile-summary-grid">
        <div class="profile-metric-tile">
          <span class="pm-label">Atleta</span>
          <strong class="pm-val">${escapeHtml(p.username || p.name || 'Atleta')} (${escapeHtml(genderLabel)})</strong>
        </div>
        <div class="profile-metric-tile">
          <span class="pm-label">Biometría</span>
          <strong class="pm-val">${escapeHtml(p.weightKg)} kg · ${escapeHtml(p.heightCm)} cm · ${escapeHtml(p.age)} años</strong>
          <small class="pm-sub">IMC: ${escapeHtml(bmi)}</small>
        </div>
        <div class="profile-metric-tile">
          <span class="pm-label">Nivel & RIR</span>
          <strong class="pm-val">${escapeHtml(levelLabels[p.fitnessLevel] || p.fitnessLevel)}</strong>
        </div>
        <div class="profile-metric-tile">
          <span class="pm-label">Objetivo</span>
          <strong class="pm-val">${escapeHtml(goalLabels[p.primaryGoal] || p.primaryGoal)}</strong>
        </div>
        <div class="profile-metric-tile">
          <span class="pm-label">Frecuencia</span>
          <strong class="pm-val">${escapeHtml(p.daysPerWeek)} días semanales</strong>
        </div>
        <div class="profile-metric-tile">
          <span class="pm-label">Cuidado Articular</span>
          <strong class="pm-val">${escapeHtml(condObj.icon)} ${escapeHtml(condObj.name)}</strong>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // SISTEMA DE TROFEOS DE PROGRESIÓN, AVATARES DE GÉNERO Y MENÚ PRINCIPAL v2.0
  // =========================================================================

  const TROPHY_TIERS = [
    { tier: 0, months: 0, name: 'Aspirante al Hierro', symbol: '🔰', desc: 'Comenzando el camino del entrenamiento' },
    { tier: 1, months: 1, name: 'Guerrero de Bronce', symbol: '🥉', desc: '1 mes de disciplina completado' },
    { tier: 2, months: 2, name: 'Titán de Plata', symbol: '🥈', desc: '2 meses de consistencia implacable' },
    { tier: 3, months: 3, name: 'Campeón de Oro', symbol: '🥇', desc: '3 meses de dominio del entrenamiento' },
    { tier: 4, months: 4, name: 'Levantador de Bronce', symbol: '🏋️', desc: '4 meses forjando técnica en mancuernas' },
    { tier: 5, months: 5, name: 'Poder de Mancuerna Plata', symbol: '🦾', desc: '5 meses de sobrecarga progresiva' },
    { tier: 6, months: 6, name: 'Maestro de Mancuernas Oro', symbol: '🏋️‍♂️', desc: 'Medio año ininterrumpido de fuerza pura' },
    { tier: 7, months: 7, name: 'Fuerza Balística Bronce', symbol: '🪨', desc: '7 meses desarrollando potencia funcional' },
    { tier: 8, months: 8, name: 'Potencia Funcional Plata', symbol: '⚡', desc: '8 meses de resistencia y estabilidad' },
    { tier: 9, months: 9, name: 'Titán de Pesa Rusa Oro', symbol: '💥', desc: '9 meses de acondicionamiento de élite' },
    { tier: 10, months: 10, name: 'Placa Olímpica de Bronce', symbol: '💿', desc: '10 meses cargando discos pesados' },
    { tier: 11, months: 11, name: 'Pilar de Carga Plata', symbol: '🛡️', desc: '11 meses de tonelaje y marcas récord' },
    { tier: 12, months: 12, name: 'Leyenda Suprema del Olimpo', symbol: '👑', desc: '1 año completo de transformación y gloria' }
  ];

  // Catálogo de Etapas de Evolución Estética del Atleta (Arte 9-Bits Estilizado de Trazo Suave)
  const AVATAR_STAGES = [
    {
      stage: 1,
      name: 'Principiante',
      levelName: 'Nivel 1: Principiante',
      title: 'Físico Base Inicial',
      desc: 'Camiseta de algodón clásica holgada y tono muscular inicial de arranque.',
      attire: 'Algodón clásico holgado',
      physique: 'Tono muscular inicial en deltoides y torso',
      requiredMonths: 0,
      maleImage: 'assets/avatars/avatar_male_stage1.jpg',
      femaleImage: 'assets/avatars/avatar_female_stage1.jpg'
    },
    {
      stage: 2,
      name: 'Tonificado',
      levelName: 'Nivel 2: Tonificado',
      title: 'Definición Inicial',
      desc: 'Camisilla deportiva ceñida, trapecios firmes y deltoides con definición perceptible.',
      attire: 'Camisilla deportiva ceñida',
      physique: 'Hombros más firmes y trapecios atléticos',
      requiredMonths: 2,
      maleImage: 'assets/avatars/avatar_male_stage2.jpg',
      femaleImage: 'assets/avatars/avatar_female_stage2.jpg'
    },
    {
      stage: 3,
      name: 'Atlético',
      levelName: 'Nivel 3: Atlético',
      title: 'Definición Notable',
      desc: 'Prenda técnica de tirantes, muñequera deportiva y deltoides redondeados marcados.',
      attire: 'Top técnico y muñequera deportiva',
      physique: 'Deltoides esculpidos, clavícula y pecho marcados',
      requiredMonths: 4,
      maleImage: 'assets/avatars/avatar_male_stage3.jpg',
      femaleImage: 'assets/avatars/avatar_female_stage3.jpg'
    },
    {
      stage: 4,
      name: 'Avanzado',
      levelName: 'Nivel 4: Avanzado',
      title: 'Definición Esculpida',
      desc: 'Compresión técnica con vivos neón, estriaciones en hombros y separación muscular.',
      attire: 'Compresión técnica con vivos neón',
      physique: 'Hombros estriados, vascularidad y tono notable',
      requiredMonths: 7,
      maleImage: 'assets/avatars/avatar_male_stage4.jpg',
      femaleImage: 'assets/avatars/avatar_female_stage4.jpg'
    },
    {
      stage: 5,
      name: 'Élite',
      levelName: 'Nivel 5: Élite',
      title: 'Físico de Olimpo',
      desc: 'Atuendo de campeonato con acentos dorados, máxima rocosidad y vascularidad atlética.',
      attire: 'Atuendo pro de campeonato con acentos dorados',
      physique: 'Máxima rocosidad 3D, deltoides estriados y aura de victoria',
      requiredMonths: 10,
      maleImage: 'assets/avatars/avatar_male_stage5.jpg',
      femaleImage: 'assets/avatars/avatar_female_stage5.jpg'
    }
  ];

  let selectedPreviewAvatarStage = null;

  function getUserAvatarProgressionStatus() {
    const p = state.userProfile || {};
    const gender = (p.gender === 'female') ? 'female' : 'male';
    const completedDays = getTotalCompletedWorkoutsCount();
    const monthDays = getDaysPerMonthForUser();

    let currentStageIndex = 0;
    for (let i = AVATAR_STAGES.length - 1; i >= 0; i--) {
      const reqDays = AVATAR_STAGES[i].requiredMonths * monthDays;
      if (completedDays >= reqDays) {
        currentStageIndex = i;
        break;
      }
    }

    const currentStage = AVATAR_STAGES[currentStageIndex];
    const nextStage = AVATAR_STAGES[currentStageIndex + 1] || null;
    const nextRequiredDays = nextStage ? (nextStage.requiredMonths * monthDays) : null;
    const imageSrc = (gender === 'female') ? currentStage.femaleImage : currentStage.maleImage;

    return {
      gender,
      completedDays,
      monthDays,
      currentStage,
      currentStageIndex,
      stageNumber: currentStage.stage,
      nextStage,
      nextRequiredDays,
      imageSrc,
      stages: AVATAR_STAGES
    };
  }

  function getDaysPerMonthForUser() {
    const daysPerWeek = Number(state.userProfile?.daysPerWeek) || 6;
    return Math.max(12, Math.round(daysPerWeek * 4));
  }

  function isCompletedSessionRecord(record) {
    if (record?.status) return record.status === 'completed';
    return Number(record?.setsPlanned) > 0 && Number(record?.setsDone) >= Number(record.setsPlanned);
  }

  function migrateCompletedSessionCounter(saved, version) {
    if (version === 1) return;
    const history = saved.history || [];
    // Once old records have been capped, their lifetime total cannot be reconstructed.
    // Only repair the known off-by-one/partial-session bug when the full history is available.
    if (history.length > 0 && history.length < 30 && Number(saved.totalCompletedDays) <= history.length + 1) {
      saved.totalCompletedDays = history.filter(isCompletedSessionRecord).length;
    }
    saved.completedCounterVersion = 1;
  }

  function getTotalCompletedWorkoutsCount() {
    const fromHistory = (state.history || []).filter(isCompletedSessionRecord).length;
    const directTotal = Number(state.totalCompletedDays) || 0;
    return Math.max(fromHistory, directTotal);
  }

  function getTrophyProgressionStatus() {
    const completedDays = getTotalCompletedWorkoutsCount();
    const monthDays = getDaysPerMonthForUser();

    let currentTierIndex = 0;
    for (let i = TROPHY_TIERS.length - 1; i >= 1; i--) {
      const requiredDays = TROPHY_TIERS[i].months * monthDays;
      if (completedDays >= requiredDays) {
        currentTierIndex = i;
        break;
      }
    }

    const currentTier = TROPHY_TIERS[currentTierIndex];
    const nextTier = TROPHY_TIERS[currentTierIndex + 1] || null;
    const currentTierRequired = currentTier.months * monthDays;
    const nextTierRequired = nextTier ? (nextTier.months * monthDays) : currentTierRequired;
    const daysIntoCurrentTier = Math.max(0, completedDays - currentTierRequired);
    const tierSpanDays = nextTier ? Math.max(1, nextTierRequired - currentTierRequired) : 1;
    const progressPercent = nextTier
      ? Math.min(100, Math.round((daysIntoCurrentTier / tierSpanDays) * 100))
      : 100;

    return {
      completedDays,
      monthDays,
      currentTier,
      nextTier,
      currentTierRequired,
      nextTierRequired,
      progressPercent
    };
  }

  function checkAndTriggerTrophyUnlock(prevCompletedCount, newCompletedCount) {
    const monthDays = getDaysPerMonthForUser();
    let oldTier = 0;
    for (let i = TROPHY_TIERS.length - 1; i >= 1; i--) {
      if (prevCompletedCount >= TROPHY_TIERS[i].months * monthDays) {
        oldTier = i;
        break;
      }
    }

    let newTier = 0;
    for (let i = TROPHY_TIERS.length - 1; i >= 1; i--) {
      if (newCompletedCount >= TROPHY_TIERS[i].months * monthDays) {
        newTier = i;
        break;
      }
    }

    if (newTier > oldTier) {
      state.unlockedTrophyTier = newTier;
      saveState();
      openTrophyCelebrationDialog(TROPHY_TIERS[newTier]);
      return true;
    }
    return false;
  }

  function openTrophyCelebrationDialog(tier) {
    if (!tier) return;
    const dialog = document.getElementById('trophy-celebration-dialog');
    if (dialog) dialog.returnValue = '';
    if (!dialog) return;

    const symbolEl = document.getElementById('trophy-pendulum-symbol');
    const titleEl = document.getElementById('trophy-dialog-title');
    const denomEl = document.getElementById('trophy-rank-denomination');
    const descEl = document.getElementById('trophy-dialog-desc');
    const haloEl = document.getElementById('trophy-flash-halo');
    const pendulumBox = document.getElementById('trophy-pendulum-box');

    if (symbolEl) symbolEl.textContent = tier.symbol;
    if (titleEl) titleEl.textContent = `¡Has completado satisfactoriamente ${tier.months} mes${tier.months > 1 ? 'es' : ''} de entrenamiento!`;
    if (denomEl) denomEl.textContent = tier.name;
    if (descEl) {
      const monthDays = getDaysPerMonthForUser();
      const totalDays = tier.months * monthDays;
      descEl.textContent = `Has forjado una disciplina inquebrantable alcanzando ${totalDays} sesiones completadas de fuerza e hipertrofia.`;
    }

    if (pendulumBox) {
      pendulumBox.style.animation = 'none';
      void pendulumBox.offsetWidth;
      pendulumBox.style.animation = 'trophyPendulumSwing 2s cubic-bezier(0.25, 1, 0.5, 1) forwards';
    }

    if (haloEl) {
      haloEl.style.animation = 'none';
      void haloEl.offsetWidth;
      haloEl.style.animation = 'trophyFlashSurprise 1.4s ease-out forwards';
    }

    triggerHaptic([70, 50, 100, 60, 120]);
    playCompletionTone();

    if (typeof dialog.showModal === 'function') {
      try { dialog.showModal(); } catch (_) { dialog.hidden = false; dialog.setAttribute('open', ''); }
    } else {
      dialog.hidden = false;
      dialog.setAttribute('open', '');
    }
  }

  function closeTrophyCelebrationDialog() {
    const dialog = document.getElementById('trophy-celebration-dialog');
    if (!dialog) return;
    if (typeof dialog.close === 'function') {
      try { dialog.close(); } catch (_) {}
    } else {
      dialog.hidden = true;
      dialog.removeAttribute('open');
    }
  }

  function openTrophyCabinetDialog() {
    const dialog = document.getElementById('trophy-cabinet-dialog');
    if (dialog) dialog.returnValue = '';
    const grid = document.getElementById('trophy-tiers-grid');
    const summary = document.getElementById('trophy-cabinet-summary');
    if (!dialog || !grid) return;

    const status = getTrophyProgressionStatus();
    if (summary) {
      summary.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <div>
            <strong style="color:#fbbf24; font-size:1.1rem;">🏆 Rango Actual: ${status.currentTier.name}</strong>
            <div style="color:#94a3b8; font-size:0.85rem;">${status.completedDays} entrenamientos completados en total</div>
          </div>
          <span style="background:rgba(245,158,11,0.2); color:#fbbf24; border:1px solid #f59e0b; border-radius:8px; padding:4px 10px; font-weight:800; font-size:0.85rem;">
            ${status.nextTier ? `Próximo: ${status.nextTier.name} (${status.completedDays}/${status.nextTierRequired} días)` : '¡Máxima Gloria Alcanzada!'}
          </span>
        </div>
      `;
    }

    grid.innerHTML = '';
    const monthDays = getDaysPerMonthForUser();

    TROPHY_TIERS.forEach(t => {
      if (t.tier === 0) return;
      const reqDays = t.months * monthDays;
      const isUnlocked = status.completedDays >= reqDays;

      const card = document.createElement('div');
      card.className = `trophy-tier-card ${isUnlocked ? 'is-unlocked' : 'is-locked'}`;
      card.innerHTML = `
        <span class="trophy-tier-card-symbol">${t.symbol}</span>
        <strong class="trophy-tier-card-name">${t.name}</strong>
        <span class="trophy-tier-card-req">${isUnlocked ? '✅ Desbloqueado' : `🔒 ${reqDays} días (Mes ${t.months})`}</span>
      `;
      grid.appendChild(card);
    });

    if (typeof dialog.showModal === 'function') {
      try { dialog.showModal(); } catch (_) { dialog.hidden = false; dialog.setAttribute('open', ''); }
    } else {
      dialog.hidden = false;
      dialog.setAttribute('open', '');
    }
  }

  function closeTrophyCabinetDialog() {
    const dialog = document.getElementById('trophy-cabinet-dialog');
    if (!dialog) return;
    if (typeof dialog.close === 'function') {
      try { dialog.close(); } catch (_) {}
    } else {
      dialog.hidden = true;
      dialog.removeAttribute('open');
    }
  }

  function renderUserAvatarAndTrophies() {
    const p = state.userProfile || {};
    const gender = (p.gender === 'female') ? 'female' : 'male';
    const avatarEmoji = (gender === 'female') ? '🏋️‍♀️' : '🏋️‍♂️';
    const genderLabel = (gender === 'female') ? 'Mujer' : 'Hombre';
    const userName = (p.name || 'Atleta').trim();
    const avatarStatus = getUserAvatarProgressionStatus();
    const avatarImgSrc = avatarStatus.imageSrc;

    // 1. Avatar en cabecera (esquina superior izquierda)
    const headerAvatar = document.getElementById('header-user-avatar-symbol');
    const headerImg = document.getElementById('header-user-avatar-img');
    const headerCircle = document.getElementById('header-user-avatar-circle');
    const headerName = document.getElementById('header-user-name');
    const headerGender = document.getElementById('header-user-gender-pill');
    if (headerAvatar) headerAvatar.textContent = avatarEmoji;
    if (headerImg) {
      headerImg.src = avatarImgSrc;
      headerImg.alt = `Avatar ${userName} - ${avatarStatus.currentStage.name}`;
      headerImg.hidden = false;
    }
    if (headerCircle) headerCircle.classList.add('has-raster-avatar');
    if (headerName) headerName.textContent = userName;
    if (headerGender) headerGender.textContent = genderLabel;

    // 2. Avatar en Menú Principal (Home)
    const homeAvatar = document.getElementById('home-user-avatar-symbol');
    const homeImg = document.getElementById('home-user-avatar-img');
    const homeCircle = document.getElementById('home-user-avatar-circle');
    const homeName = document.getElementById('home-user-name');
    const homeGender = document.getElementById('home-user-gender-pill');
    if (homeAvatar) homeAvatar.textContent = avatarEmoji;
    if (homeImg) {
      homeImg.src = avatarImgSrc;
      homeImg.alt = `Avatar ${userName} - ${avatarStatus.currentStage.name}`;
      homeImg.hidden = false;
    }
    if (homeCircle) homeCircle.classList.add('has-raster-avatar');
    if (homeName) homeName.textContent = userName;
    if (homeGender) homeGender.textContent = genderLabel;

    // 3. Avatar en Pantalla de Perfil
    const profileAvatar = document.getElementById('profile-avatar-emoji');
    const profileImg = document.getElementById('profile-avatar-img');
    const profileBox = document.getElementById('profile-fullscreen-avatar');
    const profileScreenName = document.getElementById('profile-screen-heading');
    const profileGenderBadge = document.getElementById('profile-gender-badge');
    if (profileAvatar) profileAvatar.textContent = avatarEmoji;
    if (profileImg) {
      profileImg.src = avatarImgSrc;
      profileImg.alt = `Avatar ${userName} - ${avatarStatus.currentStage.name}`;
      profileImg.hidden = false;
    }
    if (profileBox) profileBox.classList.add('has-raster-avatar');
    if (profileScreenName) profileScreenName.textContent = userName;
    if (profileGenderBadge) profileGenderBadge.textContent = genderLabel;

    // 4. Trofeos en cabecera y en Menú Principal (esquina superior derecha)
    const status = getTrophyProgressionStatus();
    const currentTier = status.currentTier;

    const hTrophySym = document.getElementById('header-trophy-symbol');
    const hTrophyName = document.getElementById('header-trophy-tier-name');
    const hTrophyDays = document.getElementById('header-trophy-days-pill');
    if (hTrophySym) hTrophySym.textContent = currentTier.symbol;
    if (hTrophyName) hTrophyName.textContent = currentTier.name;
    if (hTrophyDays) {
      if (status.nextTier) {
        hTrophyDays.textContent = `${status.completedDays}/${status.nextTierRequired} días (Mes ${currentTier.months || 1})`;
      } else {
        hTrophyDays.textContent = `${status.completedDays} días · Nivel Máximo`;
      }
    }

    const homeTrophySym = document.getElementById('home-trophy-symbol');
    const homeTrophyName = document.getElementById('home-trophy-tier-name');
    const homeTrophyDays = document.getElementById('home-trophy-days-pill');
    if (homeTrophySym) homeTrophySym.textContent = currentTier.symbol;
    if (homeTrophyName) homeTrophyName.textContent = currentTier.name;
    if (homeTrophyDays) {
      if (status.nextTier) {
        homeTrophyDays.textContent = `${status.completedDays}/${status.nextTierRequired} días · ${status.progressPercent}%`;
      } else {
        homeTrophyDays.textContent = `${status.completedDays} días · Nivel Máximo`;
      }
    }
  }

  function renderHomeDashboard() {
    const p = state.userProfile || {};
    const greetingEl = document.getElementById('home-greeting-title');
    if (greetingEl) {
      greetingEl.textContent = `¡A entrenar, ${p.name || 'Atleta'}!`;
    }

    const currentDayKey = detectDefaultDay();
    const day = state.schedule[currentDayKey];
    if (!day) return;

    const dayTag = document.getElementById('home-today-day-tag');
    const muscleEl = document.getElementById('home-today-muscle');
    const metaEl = document.getElementById('home-today-meta');
    const heroDesc = document.getElementById('hero-workout-desc');

    if (isRestDay(currentDayKey)) {
      if (dayTag) dayTag.textContent = `Hoy: ${day.dayName}`;
      if (muscleEl) muscleEl.textContent = '🌿 Día de Descanso Programado';
      if (metaEl) metaEl.textContent = 'Recuperación Biológica y Articular Activa';
      if (heroDesc) heroDesc.textContent = 'Hoy es tu día de descanso programado. Toca para ver tu semana o ajustar horarios.';
    } else {
      const exCount = (day.exercises || []).length;
      const setsCount = (day.exercises || []).reduce((acc, ex) => acc + (Number(ex.sets) || 4), 0);
      if (dayTag) dayTag.textContent = `Hoy: ${day.dayName}`;
      if (muscleEl) muscleEl.textContent = day.title || day.muscleGroup;
      if (metaEl) metaEl.textContent = `${exCount} Ejercicios · ~${day.estimatedMinutes || 55} min · ${setsCount} Series`;
      if (heroDesc) heroDesc.textContent = `Rutina: ${day.muscleGroup} (${exCount} ejercicios). Toca para iniciar.`;
    }
  }

  function renderUserProfileScreen() {
    const p = state.userProfile || {};
    const gender = (p.gender === 'female') ? 'female' : 'male';
    const avatarEmoji = (gender === 'female') ? '🏋️‍♀️' : '🏋️‍♂️';
    const genderLabel = (gender === 'female') ? 'Mujer' : 'Hombre';
    const userName = (p.name || 'Atleta').trim();
    const weight = Number(p.weightKg) || 75;
    const height = Number(p.heightCm) || 175;
    const age = Number(p.age) || 28;
    const heightM = height / 100;
    const bmi = ((weight) / (heightM * heightM)).toFixed(1);
    const days = Number(p.daysPerWeek) || 6;

    const levelLabels = {
      beginner: 'Nivel Principiante',
      intermediate: 'Nivel Intermedio',
      advanced: 'Nivel Avanzado'
    };
    const goalLabels = {
      hypertrophy: 'Hipertrofia Muscular',
      strength: 'Fuerza Máxima y Potencia',
      fat_loss: 'Definición y Pérdida Grasa',
      health: 'Salud y Condición Física'
    };

    const avatarEl = document.getElementById('profile-avatar-emoji');
    const nameEl = document.getElementById('profile-screen-heading');
    const genderEl = document.getElementById('profile-gender-badge');
    const levelEl = document.getElementById('profile-level-badge');
    const weightEl = document.getElementById('profile-card-weight');
    const heightEl = document.getElementById('profile-card-height');
    const ageEl = document.getElementById('profile-card-age');
    const bmiEl = document.getElementById('profile-card-bmi');
    const daysEl = document.getElementById('profile-card-days');
    const goalEl = document.getElementById('profile-card-goal');
    const condEl = document.getElementById('profile-card-condition');

    if (avatarEl) avatarEl.textContent = avatarEmoji;
    if (nameEl) nameEl.textContent = userName;
    if (genderEl) genderEl.textContent = genderLabel;
    if (levelEl) levelEl.textContent = levelLabels[p.fitnessLevel] || 'Nivel Intermedio';
    if (weightEl) weightEl.textContent = `${weight} kg`;
    if (heightEl) heightEl.textContent = `${height} cm`;
    if (ageEl) ageEl.textContent = `${age} años`;
    if (bmiEl) bmiEl.textContent = `${bmi} IMC`;
    if (daysEl) daysEl.textContent = `${days} días / semana`;
    if (goalEl) goalEl.textContent = goalLabels[p.primaryGoal] || 'Hipertrofia Muscular';

    if (condEl) {
      const condKey = p.physicalCondition || p.limitations || 'none';
      const condObj = (typeof THERAPEUTIC_CONDITIONS !== 'undefined' && THERAPEUTIC_CONDITIONS[condKey])
        ? THERAPEUTIC_CONDITIONS[condKey]
        : { icon: '✨', name: 'Sin Restricciones' };
      condEl.textContent = `${condObj.icon} ${condObj.name}`;
    }

    // Renderizar Card de Evolución Estética del Atleta (Arte 9-Bits Progresivo)
    const avatarStatus = getUserAvatarProgressionStatus();
    const currentStage = avatarStatus.currentStage;
    const activeStage = (selectedPreviewAvatarStage !== null && AVATAR_STAGES[selectedPreviewAvatarStage])
      ? AVATAR_STAGES[selectedPreviewAvatarStage]
      : currentStage;
    const isInspectingCurrent = (activeStage.stage === currentStage.stage);

    const levelTag = document.getElementById('avatar-current-level-tag');
    const bigImg = document.getElementById('avatar-evolution-preview-img');
    const titleEl = document.getElementById('avatar-preview-stage-title');
    const descEl = document.getElementById('avatar-preview-stage-desc');
    const chipEl = document.getElementById('avatar-preview-stage-chip');
    const musclesEl = document.getElementById('avatar-preview-perk-muscles');
    const attireEl = document.getElementById('avatar-preview-perk-attire');
    const resetPreviewBtn = document.getElementById('btn-reset-avatar-preview');
    const trackContainer = document.getElementById('avatar-stages-track');

    if (levelTag) levelTag.textContent = currentStage.levelName;
    if (bigImg) {
      bigImg.src = (gender === 'female') ? activeStage.femaleImage : activeStage.maleImage;
      bigImg.alt = `Evolución ${activeStage.title} - ${genderLabel}`;
    }
    if (titleEl) titleEl.textContent = activeStage.title;
    if (descEl) descEl.textContent = activeStage.desc;
    if (chipEl) {
      chipEl.textContent = isInspectingCurrent ? 'Etapa Actual' : 'Vista Previa';
      chipEl.style.borderColor = isInspectingCurrent ? '#10b981' : '#38bdf8';
      chipEl.style.color = isInspectingCurrent ? '#34d399' : '#38bdf8';
      chipEl.style.background = isInspectingCurrent ? 'rgba(16, 185, 129, 0.2)' : 'rgba(56, 189, 248, 0.2)';
    }
    if (musclesEl) musclesEl.textContent = `💪 Músculos: ${activeStage.physique}`;
    if (attireEl) attireEl.textContent = `🎽 Atuendo: ${activeStage.attire}`;
    if (resetPreviewBtn) {
      resetPreviewBtn.hidden = isInspectingCurrent;
    }

    if (trackContainer) {
      trackContainer.innerHTML = '';
      AVATAR_STAGES.forEach((stageItem, idx) => {
        const isCurrent = (stageItem.stage === currentStage.stage);
        const isPreviewing = (stageItem.stage === activeStage.stage);
        const thumbSrc = (gender === 'female') ? stageItem.femaleImage : stageItem.maleImage;
        const requiredDays = stageItem.requiredMonths * avatarStatus.monthDays;
        const isUnlocked = (avatarStatus.completedDays >= requiredDays);

        const card = document.createElement('div');
        card.className = `avatar-stage-card ${isCurrent ? 'is-current-stage' : ''} ${isPreviewing ? 'is-previewing' : ''} ${isUnlocked ? 'is-unlocked' : 'is-locked'}`;
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', '0');
        card.setAttribute('data-stage-index', String(idx));
        card.title = `Ver ${stageItem.title} (${stageItem.name})`;

        const reqLabel = (stageItem.requiredMonths === 0)
          ? 'Inicio'
          : `Mes ${stageItem.requiredMonths} (${requiredDays}d)`;

        card.innerHTML = `
          <img class="avatar-stage-thumb" src="${escapeHtml(thumbSrc)}" alt="${escapeHtml(stageItem.name)}">
          <div class="avatar-stage-meta">
            <span class="avatar-stage-name">${escapeHtml(stageItem.name)}</span>
            <span class="avatar-stage-req">${escapeHtml(reqLabel)}</span>
            <span class="avatar-stage-status-badge">${escapeHtml(isCurrent ? 'Actual' : (isUnlocked ? 'Desbloqueado' : 'Próximo'))}</span>
          </div>
        `;

        card.addEventListener('click', () => {
          selectedPreviewAvatarStage = idx;
          renderUserProfileScreen();
        });

        trackContainer.appendChild(card);
      });
    }
  }

  function accommodateMissedDayAction(missedDayKey, strategyKey) {
    if (!GYM_VISUALS || typeof GYM_VISUALS.accommodateMissedDay !== 'function') {
      showCelebrationToast('⚠️ Módulo de acomodación no disponible');
      return;
    }
    const result = GYM_VISUALS.accommodateMissedDay(state.schedule, missedDayKey, strategyKey);
    if (result && result.schedule) {
      state.schedule = result.schedule;
    }
    saveState();
    renderExercisesList();
    renderDayTabs();
    if (state.activeScreen === 'workout') {
      renderWorkoutFocusScreen();
    }
    triggerHaptic([50, 40, 50]);
    showCelebrationToast(result.message);
  }

  function toggleDeloadMode(forceState) {
    const nextState = typeof forceState === 'boolean' ? forceState : !state.deloadModeActive;
    if (nextState === state.deloadModeActive) return state.deloadModeActive;

    state.deloadModeActive = nextState;
    for (const dayKey of DAYS_ORDER) {
      const day = state.schedule[dayKey];
      for (const ex of day.exercises) {
        if (nextState) {
          ex.preDeloadSnapshot = {
            loadValue: ex.loadValue,
            targetRir: ex.targetRir || 'RIR 2'
          };
          if (ex.loadType === 'nivel') {
            ex.loadValue = Math.max(1, Math.round(Number(ex.loadValue) * 0.8));
          } else {
            ex.loadValue = Math.max(2.5, Math.round(Number(ex.loadValue) * 0.8 * 2) / 2);
          }
          ex.targetRir = 'RIR 3';
        } else if (ex.preDeloadSnapshot) {
          ex.loadValue = ex.preDeloadSnapshot.loadValue;
          ex.targetRir = ex.preDeloadSnapshot.targetRir;
          delete ex.preDeloadSnapshot;
        }
      }
    }

    triggerHaptic([50, 40]);
    saveState();
    renderAll();
    showCelebrationToast(
      state.deloadModeActive
        ? '🛡️ Modo Semana de Descarga activo (-20% carga y RIR 3 para recuperación articular)'
        : '🔥 Modo Intensidad Normal restaurado (100% de tus cargas titulares)'
    );
    return state.deloadModeActive;
  }

  // Módulo Master: Nutrición Deportiva, Macros, Agua y Suplementación
  function getLatestUserBodyWeight() {
    if (Array.isArray(state.bodyMetrics) && state.bodyMetrics.length > 0) {
      return Number(state.bodyMetrics[0].weightKg) || 74.5;
    }
    const profileWeight = Number(state.userProfile?.weightKg);
    if (Number.isFinite(profileWeight) && profileWeight > 0) return profileWeight;
    const inputEl = document.getElementById('body-weight-kg');
    return Number(inputEl?.value) || 74.5;
  }

  function setNutritionGoal(goalKey) {
    if (!state.nutrition || typeof state.nutrition !== 'object') {
      state.nutrition = { goal: 'hipertrofia', waterMl: 0, creatineTaken: false, postProteinTaken: false };
    }
    state.nutrition.goal = goalKey;
    saveState();
    renderNutritionDashboard();
    return state.nutrition;
  }

  function addHydrationWater(deltaMl) {
    if (!state.nutrition || typeof state.nutrition !== 'object') {
      state.nutrition = { goal: 'hipertrofia', waterMl: 0, creatineTaken: false, postProteinTaken: false };
    }
    state.nutrition.waterMl = Math.max(0, Math.min(6000, (Number(state.nutrition.waterMl) || 0) + Number(deltaMl)));
    triggerHaptic([30]);
    saveState();
    renderNutritionDashboard();
    renderGamificationDashboard();
    return state.nutrition.waterMl;
  }

  function resetHydrationWater() {
    if (state.nutrition) {
      state.nutrition.waterMl = 0;
      saveState();
      renderNutritionDashboard();
      renderGamificationDashboard();
    }
  }

  function toggleSupplementCheck(field) {
    if (!state.nutrition || typeof state.nutrition !== 'object') {
      state.nutrition = { goal: 'hipertrofia', waterMl: 0, creatineTaken: false, postProteinTaken: false };
    }
    state.nutrition[field] = !state.nutrition[field];
    triggerHaptic([35]);
    saveState();
    renderNutritionDashboard();
    return state.nutrition[field];
  }

  function renderNutritionDashboard() {
    if (!GYM_VISUALS || typeof GYM_VISUALS.calculateNutritionPlan !== 'function') return null;
    const weightKg = getLatestUserBodyWeight();
    const goalKey = state.nutrition?.goal || 'hipertrofia';
    const currentDay = state.schedule[state.selectedDay];
    const workoutMins = currentDay?.estimatedMinutes || 60;

    const plan = GYM_VISUALS.calculateNutritionPlan(weightKg, goalKey, workoutMins);

    const goalSelect = document.getElementById('nutrition-goal-select');
    if (goalSelect && goalSelect.value !== goalKey) {
      goalSelect.value = goalKey;
    }

    const kcalEl = document.getElementById('macro-kcal-val');
    const weightRefEl = document.getElementById('macro-weight-ref');
    const protEl = document.getElementById('macro-protein-val');
    const carbsEl = document.getElementById('macro-carbs-val');
    const fatEl = document.getElementById('macro-fat-val');
    const preTipEl = document.getElementById('nutrition-pre-tip');
    const postTipEl = document.getElementById('nutrition-post-tip');

    if (kcalEl) kcalEl.textContent = `${plan.targetKcal} kcal`;
    if (weightRefEl) weightRefEl.textContent = `Base: ${plan.weightKg} kg`;
    if (protEl) protEl.textContent = `${plan.proteinGrams} g`;
    if (carbsEl) carbsEl.textContent = `${plan.carbsGrams} g`;
    if (fatEl) fatEl.textContent = `${plan.fatGrams} g`;
    if (preTipEl) preTipEl.textContent = plan.preWorkoutTip;
    if (postTipEl) postTipEl.textContent = plan.postWorkoutTip;

    const waterMl = Number(state.nutrition?.waterMl) || 0;
    const waterPct = Math.min(100, Math.round((waterMl / plan.targetWaterMl) * 100));
    const waterLabelEl = document.getElementById('water-current-label');
    const waterFillEl = document.getElementById('water-progress-fill');
    if (waterLabelEl) {
      waterLabelEl.textContent = `${waterMl} / ${plan.targetWaterMl} ml consumidos (${waterPct}%)`;
    }
    if (waterFillEl) {
      waterFillEl.style.width = `${waterPct}%`;
    }

    const btnCreatine = document.getElementById('btn-toggle-creatine');
    if (btnCreatine) {
      const taken = Boolean(state.nutrition?.creatineTaken);
      btnCreatine.setAttribute('aria-pressed', taken ? 'true' : 'false');
      btnCreatine.textContent = `${taken ? '✅' : '⬜'} ⚡ Creatina Monohidrato (5g hoy)`;
    }

    const btnPostProt = document.getElementById('btn-toggle-post-protein');
    if (btnPostProt) {
      const taken = Boolean(state.nutrition?.postProteinTaken);
      btnPostProt.setAttribute('aria-pressed', taken ? 'true' : 'false');
      btnPostProt.textContent = `${taken ? '✅' : '⬜'} 🥤 Batido / Comida Post-Entreno Cumplida`;
    }

    return plan;
  }

  // Módulo Master: Gamificación, Heatmap de 28 días y Medallas Tácticas
  function renderGamificationDashboard() {
    if (!GYM_VISUALS || typeof GYM_VISUALS.evaluateAchievements !== 'function') return null;
    const analytics = GYM_VISUALS.computeAnalytics(state.schedule, DAYS_ORDER);
    const achievements = GYM_VISUALS.evaluateAchievements(state, analytics);
    const heatmap = GYM_VISUALS.buildConsistencyHeatmap(state, analytics);

    const streakEl = document.getElementById('streak-badge-pill');
    if (streakEl) {
      const unlockedCount = achievements.filter(a => a.unlocked).length;
      streakEl.textContent = `🔥 Racha: ${heatmap.streakWeeks} Sem. · 🏅 ${unlockedCount}/${achievements.length} Trofeos`;
    }

    const heatmapGrid = document.getElementById('consistency-heatmap-grid');
    if (heatmapGrid) {
      heatmapGrid.innerHTML = '';
      for (const cell of heatmap.cells) {
        const div = document.createElement('div');
        div.className = `heatmap-cell level-${cell.level} ${cell.isToday ? 'is-today' : ''}`;
        div.title = `${cell.dayLabel}: ${cell.level > 0 ? 'Día activo / entrenado' : 'Descanso / sin registro'}`;
        div.textContent = cell.dayLabel;
        heatmapGrid.appendChild(div);
      }
    }

    const achGrid = document.getElementById('achievements-grid');
    if (achGrid) {
      achGrid.innerHTML = '';
      for (const ach of achievements) {
        const card = document.createElement('div');
        card.className = `achievement-card ${ach.unlocked ? 'is-unlocked' : ''}`;
        card.dataset.badgeId = ach.id;
        card.innerHTML = `
          <span class="achievement-icon" aria-hidden="true">${escapeHtml(ach.icon)}</span>
          <div class="achievement-body">
            <strong>${escapeHtml(ach.title)}</strong>
            <p>${escapeHtml(ach.desc)}</p>
            <span class="achievement-status">${escapeHtml(ach.unlocked ? '✓ DESBLOQUEADO' : '🔒 EN PROGRESO')} · ${escapeHtml(ach.progressText)}</span>
          </div>
        `;
        achGrid.appendChild(card);
      }
    }

    return { achievements, heatmap };
  }

  // Módulo Legend 1: Semáforo de Recuperación Muscular (24h/48h/72h) y Readiness Score
  function updateReadinessMetrics(partial = {}) {
    if (!state.readiness || typeof state.readiness !== 'object') {
      state.readiness = { sleepHours: 7.5, energyLevel: 4, domsLevel: 2 };
    }
    if (partial.sleepHours !== undefined) {
      state.readiness.sleepHours = Math.max(0, Math.min(24, Number.isFinite(Number(partial.sleepHours)) ? Number(partial.sleepHours) : state.readiness.sleepHours));
    }
    if (partial.energyLevel !== undefined) {
      state.readiness.energyLevel = Math.max(1, Math.min(5, Number(partial.energyLevel) || 4));
    }
    if (partial.domsLevel !== undefined) {
      state.readiness.domsLevel = Math.max(1, Math.min(5, Number(partial.domsLevel) || 2));
    }
    saveState();
    return renderRecoveryAndReadinessDashboard();
  }

  function renderRecoveryAndReadinessDashboard() {
    if (!GYM_VISUALS || typeof GYM_VISUALS.calculateReadinessAndMuscleRecovery !== 'function') return null;
    const analytics = GYM_VISUALS.computeAnalytics(state.schedule, DAYS_ORDER);
    const data = GYM_VISUALS.calculateReadinessAndMuscleRecovery(state, analytics);

    const sleepInput = document.getElementById('readiness-sleep-hours');
    const energySelect = document.getElementById('readiness-energy-level');
    const domsSelect = document.getElementById('readiness-doms-level');
    if (sleepInput && Number(sleepInput.value) !== data.sleepHours) {
      sleepInput.value = String(data.sleepHours);
    }
    if (energySelect && Number(energySelect.value) !== data.energyLevel) {
      energySelect.value = String(data.energyLevel);
    }
    if (domsSelect && Number(domsSelect.value) !== data.domsLevel) {
      domsSelect.value = String(data.domsLevel);
    }

    const pillEl = document.getElementById('readiness-score-pill');
    if (pillEl) {
      pillEl.textContent = `${data.statusBadge.split(' ')[0]} Readiness: ${data.readinessScore}% · ${data.statusBadge.replace(/^[^\s]+\s/, '')}`;
    }

    const recEl = document.getElementById('readiness-recommendation-text');
    if (recEl) {
      recEl.textContent = data.recommendation;
    }

    const gridEl = document.getElementById('muscle-recovery-grid');
    if (gridEl) {
      gridEl.innerHTML = '';
      for (const item of data.muscleRecoveryList) {
        const card = document.createElement('div');
        card.className = 'recovery-muscle-card';
        card.innerHTML = `
          <div class="recovery-muscle-top">
            <strong>${escapeHtml(item.groupName)}</strong>
            <span style="color: ${escapeHtml(item.stateColor)}; font-weight: 800;">${escapeHtml(item.recoveryPct)}%</span>
          </div>
          <div class="recovery-bar-track">
            <div class="recovery-bar-fill" style="width: ${escapeHtml(item.recoveryPct)}%; background: ${escapeHtml(item.stateColor)};"></div>
          </div>
          <div class="recovery-muscle-sub">
            <span>${escapeHtml(item.stateLabel)}</span>
            <strong>${escapeHtml(item.completedSets)}/${escapeHtml(item.targetSets)} series (${escapeHtml(item.restWindow)})</strong>
          </div>
        `;
        gridEl.appendChild(card);
      }
    }

    return data;
  }

  // Módulo Legend 2: Asistente de Doble Progresión Inteligente (1 toque al dominar 4×12)
  function getSmartProgressionSuggestions(dayId = state.selectedDay) {
    const day = state.schedule[dayId];
    if (!day || !Array.isArray(day.exercises)) return [];
    const suggestions = [];
    for (const ex of day.exercises) {
      const totalSets = Number(ex.sets) || 4;
      const doneCount = (ex.completedSets || []).filter(Boolean).length;
      if (doneCount === totalSets && totalSets > 0) {
        const nextLoadValue = ex.loadType === 'nivel' ? Number(ex.loadValue) + 1 : Number(ex.loadValue) + 2.5;
        suggestions.push({
          dayId,
          exerciseId: ex.id,
          exerciseName: ex.name,
          loadType: ex.loadType,
          currentLoad: ex.loadValue,
          suggestedLoad: nextLoadValue
        });
      }
    }
    return suggestions;
  }

  function applySmartProgressionSuggestion(dayId, exerciseId) {
    const day = state.schedule[dayId];
    if (!day) return null;
    const ex = day.exercises.find(e => e.id === exerciseId);
    if (!ex) return null;

    const prevLoad = Number(ex.loadValue) || 0;
    const nextLoad = ex.loadType === 'nivel' ? prevLoad + 1 : prevLoad + 2.5;
    ex.loadValue = nextLoad;

    const prEntry = recordProgressionEntry(dayId, ex, prevLoad, nextLoad);
    triggerHaptic([60, 40, 80]);
    saveState();
    renderAll();
    const label = ex.loadType === 'nivel' ? `Nivel ${nextLoad}` : `${nextLoad} kg`;
    showCelebrationToast(`🚀 ¡Doble Progresión Aplicada! ${ex.name} subió a ${label}`);
    return { exercise: ex, prEntry, nextLoad };
  }

  // Módulo Legend 3: Bitácora de Sensaciones y Exportación a Excel (.CSV)
  function setSessionJournalNote(noteText, dayId = state.selectedDay) {
    if (!state.journalNotesByDay || typeof state.journalNotesByDay !== 'object') {
      state.journalNotesByDay = {};
    }
    state.journalNotesByDay[dayId] = String(noteText || '');
    const inputEl = document.getElementById('session-journal-note');
    if (inputEl && inputEl.value !== state.journalNotesByDay[dayId]) {
      inputEl.value = state.journalNotesByDay[dayId];
    }
    saveState();
    renderJournalControls();
    return state.journalNotesByDay[dayId];
  }

  function renderJournalControls() {
    const note = state.journalNotesByDay?.[state.selectedDay] || '';
    const label = document.getElementById('journal-day-label');
    if (label) label.textContent = `Nota para ${state.schedule[state.selectedDay]?.dayName || 'este entrenamiento'}`;
    const clear = document.getElementById('btn-clear-journal-note'); if (clear) clear.disabled = !note;
    const status = document.getElementById('journal-note-status');
    if (status) status.textContent = note ? 'Borrador guardado en este dispositivo' : 'Sin borrador para este día';
    const tags = note.split(' · ');
    document.querySelectorAll('.btn-journal-tag').forEach(button => button.setAttribute('aria-pressed', String(tags.includes(button.dataset.tag))));
  }

  function updateHistorySessionNote(recordId, value) {
    const record = state.history.find(item => item.id === recordId); if (!record) return false;
    record.sessionNote = String(value ?? '').slice(0, 1000).trim();
    const mirror = state.schedule[record.dayId]?.lastSessionRecord;
    if (mirror?.id === recordId) mirror.sessionNote = record.sessionNote;
    saveState(); renderAnalyticsDashboard();
    showCelebrationToast(record.sessionNote ? 'Nota de la sesión guardada' : 'Nota borrada. El entrenamiento se conserva en tu historial.');
    return true;
  }

  function exportWorkoutCsv() {
    if (!GYM_VISUALS || typeof GYM_VISUALS.generateCsvReportContent !== 'function') return '';
    const csvContent = GYM_VISUALS.generateCsvReportContent(state, DAYS_ORDER);
    if (exportNativeFile(csvContent, `rendo-fit-reporte-${state.selectedDay}.csv`, 'text/csv;charset=utf-8')) return csvContent;
    try {
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `rendo-fit-reporte-${state.selectedDay}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (_) {
      // Ignore blob download restrictions in headless JSDOM
    }
    showCelebrationToast('📊 Reporte completo exportado en formato Excel (.CSV)');
    return csvContent;
  }

  // =========================================================================
  // Módulo Focus UI v1.8 & v2.0: Navegación Direccional Multi-Pantalla y Menú Principal
  // =========================================================================
  const SCREENS_ORDER = ['home', 'plan', 'workout', 'stats', 'coach', 'hub', 'profile'];
  const MAIN_SCREENS_ORDER = ['home', 'plan', 'stats', 'coach', 'hub', 'profile'];

  function syncScreenVisibility(direction = 'right') {
    const activeScreen = SCREENS_ORDER.includes(state.activeScreen) ? state.activeScreen : 'plan';
    const mainEl = document.getElementById('main-content');
    if (mainEl) {
      mainEl.dataset.activeScreen = activeScreen;
    }

    const isWorkout = activeScreen === 'workout';
    document.body.classList.toggle('in-workout-screen', isWorkout);

    document.querySelectorAll('[data-screen-panel]').forEach(panel => {
      const isCurrent = panel.dataset.screenPanel === activeScreen;
      panel.hidden = !isCurrent;
      panel.classList.toggle('is-active-screen', isCurrent);
      if (isCurrent && !isWorkout) {
        panel.classList.remove('slide-in-right', 'slide-in-left');
        void panel.offsetWidth;
        panel.classList.add(direction === 'right' ? 'slide-in-right' : 'slide-in-left');
      }
    });

    document.querySelectorAll('#bottom-app-nav .bottom-nav-btn').forEach(btn => {
      const isCurrent = btn.dataset.navScreen === activeScreen;
      btn.classList.toggle('is-active', isCurrent);
      if (isCurrent) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
    });

    document.body.dataset.activeScreen = activeScreen;

    const SCREEN_TITLES = {
      plan: 'Entrenamiento',
      stats: 'Estadísticas',
      coach: 'Tu entrenador',
      hub: 'Configuración',
      profile: 'Mi Perfil',
      workout: 'Entrenamiento'
    };
    const headerTitleEl = document.getElementById('header-screen-title');
    if (headerTitleEl) {
      headerTitleEl.textContent = SCREEN_TITLES[activeScreen] || 'Entrenamiento';
    }

    const dayTabsNav = document.getElementById('day-tabs-nav');
    if (dayTabsNav) {
      dayTabsNav.hidden = (activeScreen !== 'plan');
    }

    const metricsDrawer = document.getElementById('header-metrics-drawer');
    if (metricsDrawer) {
      metricsDrawer.hidden = (activeScreen !== 'stats');
    }

    const appHeader = document.querySelector('.app-header');
    if (appHeader) {
      appHeader.hidden = isWorkout;
    }

    const bottomNav = document.getElementById('bottom-app-nav');
    if (bottomNav) {
      bottomNav.hidden = isWorkout;
    }

    const appFooter = document.querySelector('.app-footer');
    if (appFooter) {
      appFooter.hidden = isWorkout || (activeScreen === 'home');
    }

    if (activeScreen === 'home') {
      renderHomeDashboard();
    } else if (activeScreen === 'profile') {
      renderUserProfileScreen();
    }
    document.dispatchEvent(new Event('gym:screen-change'));
  }

  function switchAppScreen(targetScreen, options = {}) {
    if (!SCREENS_ORDER.includes(targetScreen)) return state.activeScreen;
    const prevIdx = MAIN_SCREENS_ORDER.indexOf(state.activeScreen || 'plan');
    const nextIdx = MAIN_SCREENS_ORDER.indexOf(targetScreen);
    const direction = (nextIdx >= prevIdx || prevIdx === -1) ? 'right' : 'left';

    state.activeScreen = targetScreen;
    if (typeof options.exerciseIndex === 'number' && options.exerciseIndex >= -1) {
      state.activeExerciseIndex = options.exerciseIndex;
    }
    saveState();
    syncScreenVisibility(direction);
    renderWorkoutFocusScreen();
    return state.activeScreen;
  }

  function startDayWorkoutSession(dayId = state.selectedDay, exerciseIndex = null) {
    stopRestTimer();
    if (DAYS_ORDER.includes(dayId)) {
      state.selectedDay = dayId;
    }
    const targetDayId = state.selectedDay;

    // Si el día ya está culminado, no abrir la interfaz de entrenamiento sino mostrar directamente las estadísticas
    if (isDayCompleted(targetDayId)) {
      const sessionRecord = (state.history || []).find(h => h.dayId === targetDayId) || (state.history && state.history[0]);
      const projection = calculateNextWorkoutProjection(targetDayId);
      openWorkoutResultsDialog(sessionRecord, projection);
      showCelebrationToast('🏆 Entrenamiento del día ya culminado. Mostrando estadísticas.');
      return {
        activeScreen: state.activeScreen,
        dayId: targetDayId,
        isCompleted: true
      };
    }

    const day = state.schedule[state.selectedDay];
    const exercises = day?.exercises || [];

    state.workoutWarmupCompletedByDay = state.workoutWarmupCompletedByDay || {};
    state.activeWarmupStepByDay = state.activeWarmupStepByDay || {};
    let isWarmupDone = Boolean(state.workoutWarmupCompletedByDay[targetDayId]);

    let targetIdx = 0;
    if (typeof exerciseIndex === 'number' && exerciseIndex >= 0 && exerciseIndex < exercises.length) {
      targetIdx = exerciseIndex;
      state.workoutWarmupCompletedByDay[targetDayId] = true;
      isWarmupDone = true;
    } else if (!isWarmupDone) {
      targetIdx = -1; // Fase inicial de calentamiento obligatoria (paso a paso)
      if (typeof state.activeWarmupStepByDay[targetDayId] !== 'number' || state.activeWarmupStepByDay[targetDayId] < 0) {
        state.activeWarmupStepByDay[targetDayId] = 0;
      }
    } else {
      const firstIncomplete = exercises.findIndex(ex => {
        const total = Number(ex.sets) || 4;
        const done = (ex.completedSets || []).filter(Boolean).length;
        return done < total;
      });
      targetIdx = firstIncomplete >= 0 ? firstIncomplete : 0;
    }

    state.activeExerciseIndex = targetIdx;
    if (!stopwatchState.running) {
      startSessionStopwatch();
    }
    switchAppScreen('workout', { exerciseIndex: targetIdx, instant: true });
    renderAll();
    return {
      activeScreen: state.activeScreen,
      dayId: state.selectedDay,
      activeExerciseIndex: state.activeExerciseIndex,
      exercise: targetIdx >= 0 ? (exercises[targetIdx] || null) : null
    };
  }

  let pendingWorkoutLaunch = null;

  function openConfirmStartWorkoutDialog(dayId = state.selectedDay, exerciseIndex = null) {
    const targetDayId = DAYS_ORDER.includes(dayId) ? dayId : state.selectedDay;

    // Si el día ya está culminado, no mostrar confirmación de inicio ni interfaz de entrenamiento, sino estadísticas
    if (isDayCompleted(targetDayId)) {
      const sessionRecord = (state.history || []).find(h => h.dayId === targetDayId) || (state.history && state.history[0]);
      const projection = calculateNextWorkoutProjection(targetDayId);
      openWorkoutResultsDialog(sessionRecord, projection);
      showCelebrationToast('🏆 Entrenamiento del día ya culminado. Mostrando estadísticas.');
      return;
    }

    const day = state.schedule[targetDayId];
    if (!day) {
      startDayWorkoutSession(targetDayId, exerciseIndex);
      return;
    }

    pendingWorkoutLaunch = { dayId: targetDayId, exerciseIndex };

    const dialog = document.getElementById('workout-confirm-start-dialog');
    if (dialog) dialog.returnValue = '';
    const titleEl = document.getElementById('confirm-start-day-title');
    const subEl = document.getElementById('confirm-start-day-subtitle');

    const totalSets = (day.exercises || []).reduce((acc, ex) => acc + (Number(ex.sets) || 4), 0);
    if (titleEl) {
      titleEl.textContent = `${day.dayName.toUpperCase()} · ${day.muscleGroup.toUpperCase()}`;
    }
    if (subEl) {
      subEl.textContent = `${day.exercises.length} ejercicios programados · ${totalSets} series en total`;
    }

    if (dialog && typeof dialog.showModal === 'function') {
      try {
        dialog.showModal();
      } catch (_) {
        startDayWorkoutSession(targetDayId, exerciseIndex);
      }
    } else {
      startDayWorkoutSession(targetDayId, exerciseIndex);
    }
  }

  function closeConfirmStartWorkoutDialog() {
    pendingWorkoutLaunch = null;
    const dialog = document.getElementById('workout-confirm-start-dialog');
    if (dialog && typeof dialog.close === 'function') {
      try { dialog.close(); } catch (_) {}
    }
  }

  function exitWorkoutScreen() {
    stopRestTimer();
    stopWarmupStepTimer();
    switchAppScreen('plan', { instant: true });
    renderAll();
    return state.activeScreen;
  }

  function renderFocusWarmupContent(day) {
    const listEl = document.getElementById('focus-warmup-exercises-list');
    if (!listEl) return;
    listEl.innerHTML = '';

    const steps = getWarmupStepsForDay(day);
    if (steps.length === 0) return;

    state.activeWarmupStepByDay = state.activeWarmupStepByDay || {};
    const dayId = state.selectedDay;
    const rawStepIdx = Number(state.activeWarmupStepByDay[dayId] || 0);
    const stepIdx = Math.max(0, Math.min(steps.length - 1, rawStepIdx));
    state.activeWarmupStepByDay[dayId] = stepIdx;

    const warmupHeading = document.getElementById('focus-warmup-heading');
    if (warmupHeading) {
      warmupHeading.textContent = `🔥 Calentamiento — Paso ${stepIdx + 1} de ${steps.length}`;
    }

    const prevWarmupBtn = document.getElementById('btn-prev-focus-warmup');
    if (prevWarmupBtn) {
      prevWarmupBtn.hidden = true;
      prevWarmupBtn.disabled = true;
    }

    const finishWarmupBtn = document.getElementById('btn-finish-focus-warmup');
    if (finishWarmupBtn) {
      finishWarmupBtn.textContent = stepIdx < steps.length - 1
        ? `✓ Paso completado — Siguiente (${stepIdx + 2}/${steps.length})`
        : '✓ Calentamiento Terminado — Continuar al Ejercicio 1';
    }

    const step = steps[stepIdx];
    const visual = step.isTherapy
      ? { ...getWarmupStepVisual({ id: 'w1', label: step.label }, day), title: step.label, instruction: `${step.therapyData.instruction} (🎯 ${step.therapyData.prescription})` }
      : getWarmupStepVisual(step, day);

    const defaultSecs = parseWarmupDurationSeconds(step.duration);
    const isTimingThis = Boolean(warmupTimerInterval && warmupTimerStepId === step.id);
    const shownSecs = isTimingThis ? warmupTimerRemaining : defaultSecs;
    const mins = Math.floor(shownSecs / 60);
    const secs = shownSecs % 60;
    const timerText = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    const card = document.createElement('div');
    card.className = 'warmup-exercise-card exercise-card is-warmup-focus-card';
    card.innerHTML = `
      <header class="exercise-card-header warmup-card-header">
        <div class="warmup-card-title-row">
          <span class="badge-warmup-tag">🔥 CALENTAMIENTO · PASO ${stepIdx + 1} DE ${steps.length}</span>
          <span class="warmup-dur-pill">⏱️ ${step.duration}</span>
        </div>
        <h3 class="exercise-name warmup-exercise-name">${visual.title || step.label}</h3>
      </header>

      <div class="exercise-visual-layout warmup-visual-layout">
        <div class="warmup-animated-frame warmup-sprite-box exercise-sprite-box" title="Recorrido de calentamiento en 3 fases: Inicio → Recorrido → Activación">
          <div class="warmup-sprite-frame" style="background-image: url('${visual.animUrl || visual.imgUrl}');${visual.frameStyle || ''}"></div>
          <div class="sprite-overlay-bottom">
            <div class="sprite-phase-pills" aria-hidden="true">
              <span class="phase-pill-dot dot-1"></span>
              <span class="phase-pill-dot dot-2"></span>
              <span class="phase-pill-dot dot-3"></span>
              <span class="phase-pill-text">1·2·3 FASES</span>
            </div>
            <span class="sprite-zoom-hint">Animación</span>
          </div>
        </div>

        <div class="warmup-details-col">
          <div class="warmup-phases-strip">
            <span class="warmup-phase-item"><strong class="phase-num">1</strong> Inicio</span>
            <span class="warmup-phase-arrow">→</span>
            <span class="warmup-phase-item"><strong class="phase-num">2</strong> Recorrido</span>
            <span class="warmup-phase-arrow">→</span>
            <span class="warmup-phase-item is-peak"><strong class="phase-num">3</strong> Activación</span>
          </div>
          <div class="warmup-instruction-box">
            <strong class="warmup-instruction-label">🎯 Recorrido Biomecánico y Técnica:</strong>
            <p class="warmup-exercise-desc">${visual.instruction}</p>
          </div>
          <div class="warmup-step-timer-row">
            <span id="warmup-step-timer-digits" class="warmup-step-timer-digits">${timerText}</span>
            <button type="button" id="btn-warmup-step-timer" class="btn-secondary btn-sm">
              ${isTimingThis ? '⏹️ Detener tiempo' : `⏱️ Iniciar tiempo (${defaultSecs}s)`}
            </button>
          </div>
        </div>
      </div>
    `;
    listEl.appendChild(card);

    const timerBtn = card.querySelector('#btn-warmup-step-timer');
    if (timerBtn) {
      timerBtn.addEventListener('click', () => {
        if (warmupTimerInterval && warmupTimerStepId === step.id) {
          stopWarmupStepTimer();
          renderFocusWarmupContent(day);
          return;
        }
        stopWarmupStepTimer();
        warmupTimerStepId = step.id;
        warmupTimerRemaining = defaultSecs;
        renderFocusWarmupContent(day);
        warmupTimerInterval = setInterval(() => {
          warmupTimerRemaining -= 1;
          const digitsEl = document.getElementById('warmup-step-timer-digits');
          if (warmupTimerRemaining <= 0) {
            stopWarmupStepTimer();
            playCompletionTone();
            showCelebrationToast(`✅ Tiempo de "${visual.title || step.label}" completado.`);
            renderFocusWarmupContent(day);
            return;
          }
          if (digitsEl) {
            const m = Math.floor(warmupTimerRemaining / 60);
            const s = warmupTimerRemaining % 60;
            digitsEl.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
          }
        }, 1000);
      });
    }
  }

  function advanceWarmupStepOrFinish() {
    const dayId = state.selectedDay;
    const day = state.schedule[dayId];
    const steps = getWarmupStepsForDay(day);
    state.activeWarmupStepByDay = state.activeWarmupStepByDay || {};
    const currentIdx = Number(state.activeWarmupStepByDay[dayId] || 0);
    stopWarmupStepTimer();

    if (currentIdx < steps.length - 1) {
      state.activeWarmupStepByDay[dayId] = currentIdx + 1;
      triggerHaptic([30]);
      saveState();
      renderWorkoutFocusScreen();
    } else {
      finishWorkoutWarmupAndUnlock();
    }
  }

  function prevWarmupStep() {
    const dayId = state.selectedDay;
    state.activeWarmupStepByDay = state.activeWarmupStepByDay || {};
    const currentIdx = Number(state.activeWarmupStepByDay[dayId] || 0);
    if (currentIdx <= 0) return;
    stopWarmupStepTimer();
    state.activeWarmupStepByDay[dayId] = currentIdx - 1;
    saveState();
    renderWorkoutFocusScreen();
  }

  function finishWorkoutWarmupAndUnlock() {
    const dayId = state.selectedDay;
    stopWarmupStepTimer();
    state.workoutWarmupCompletedByDay = state.workoutWarmupCompletedByDay || {};
    state.workoutWarmupCompletedByDay[dayId] = true;
    state.activeExerciseIndex = 0;
    triggerHaptic([40, 20, 60]);
    showCelebrationToast('🔥 ¡Calentamiento culminado! Primer ejercicio desbloqueado.');
    saveState();
    renderWorkoutFocusScreen();
  }

  function selectFocusExercise(index) {
    const day = state.schedule[state.selectedDay];
    const exercises = day?.exercises || [];
    const numIdx = Number(index);
    const dayId = state.selectedDay;
    state.workoutWarmupCompletedByDay = state.workoutWarmupCompletedByDay || {};
    const isWarmupDone = Boolean(state.workoutWarmupCompletedByDay[dayId]);

    // Si el calentamiento ya terminó, no se puede volver atrás al calentamiento
    if (numIdx === -1) {
      if (isWarmupDone) return null;
      state.activeExerciseIndex = -1;
      saveState();
      renderWorkoutFocusScreen();
      return null;
    }

    // Si no ha terminado el calentamiento, no se puede saltar a otro ejercicio
    if (!isWarmupDone && numIdx >= 0) {
      showCelebrationToast('🔒 Debes completar la fase inicial de calentamiento para desbloquear los ejercicios.');
      triggerHaptic([60, 40, 60]);
      return null;
    }

    if (exercises.length === 0) return null;
    const clamped = Math.max(0, Math.min(exercises.length - 1, numIdx || 0));
    const requiredIdx = getMaxUnlockedExerciseIndex(dayId);
    if (clamped !== requiredIdx) {
      showCelebrationToast(`🔒 Solo se muestra el ejercicio activo actual (Ejercicio ${requiredIdx + 1}).`);
      triggerHaptic([60, 40, 60]);
      return null;
    }

    state.activeExerciseIndex = clamped;
    saveState();
    renderWorkoutFocusScreen();
    return exercises[clamped];
  }

  function renderWorkoutFocusScreen() {
    const day = state.schedule[state.selectedDay];
    const exercises = day?.exercises || [];
    const totalDaySets = exercises.reduce((acc, ex) => acc + (Number(ex.sets) || 4), 0);
    const doneDaySets = exercises.reduce((acc, ex) => acc + (ex.completedSets || []).filter(Boolean).length, 0);

    const dayProgressBadge = document.getElementById('focus-day-progress-badge');
    if (dayProgressBadge) {
      dayProgressBadge.style.display = 'none';
    }

    const dayNameLabel = document.getElementById('focus-day-name-label');
    if (dayNameLabel && day) {
      dayNameLabel.textContent = `${day.dayName.toUpperCase()} · ${day.muscleGroup.toUpperCase()}`;
    }

    const pillsContainer = document.getElementById('focus-stepper-pills');
    const counterLabel = document.getElementById('focus-ex-counter-label');
    const prevBtn = document.getElementById('btn-focus-prev-ex');
    const nextBtn = document.getElementById('btn-focus-next-ex');

    if (exercises.length === 0) {
      if (counterLabel) counterLabel.textContent = 'Sin ejercicios programados';
      if (pillsContainer) pillsContainer.innerHTML = '';
      return null;
    }

    state.workoutWarmupCompletedByDay = state.workoutWarmupCompletedByDay || {};
    const isWarmupDone = Boolean(state.workoutWarmupCompletedByDay[state.selectedDay]);

    if (state.activeExerciseIndex >= exercises.length || state.activeExerciseIndex < -1) {
      state.activeExerciseIndex = isWarmupDone ? 0 : -1;
    }

    const isWarmupActive = (state.activeExerciseIndex === -1);
    const focusWarmupView = document.getElementById('focus-warmup-view');
    const focusExerciseCard = document.getElementById('focus-exercise-card');
    const stepperCard = document.querySelector('.focus-stepper-card');

    // Durante el calentamiento: SOLO se muestran los ejercicios de calentamiento
    if (isWarmupActive) {
      if (stepperCard) stepperCard.hidden = true;
      if (focusWarmupView) focusWarmupView.hidden = false;
      if (focusExerciseCard) focusExerciseCard.hidden = true;
      if (counterLabel) {
        counterLabel.textContent = 'Fase de Calentamiento Articular';
      }
      if (prevBtn) {
        prevBtn.disabled = true;
        prevBtn.hidden = true;
      }
      if (nextBtn) {
        nextBtn.disabled = true;
        nextBtn.hidden = true;
      }

      if (pillsContainer) {
        pillsContainer.innerHTML = `
          <div class="focus-warmup-stepper-badge">
            🔥 Calentamiento y Activación Articular (Obligatorio)
          </div>
        `;
      }

      renderFocusWarmupContent(day);
      return null;
    }

    // Una vez culminado el calentamiento, SOLO se muestra el ejercicio activo actual (1 a la vez)
    if (stepperCard) stepperCard.hidden = false;
    if (focusWarmupView) focusWarmupView.hidden = true;
    if (focusExerciseCard) focusExerciseCard.hidden = false;
    if (prevBtn) {
      prevBtn.hidden = true;
      prevBtn.disabled = true;
    }
    if (nextBtn) {
      nextBtn.hidden = true;
      nextBtn.disabled = true;
    }

    const idx = state.activeExerciseIndex;
    const ex = exercises[idx];

    if (pillsContainer && ex) {
      pillsContainer.innerHTML = '';
      const activeTotal = Number(ex.sets) || 4;
      const activeDone = (ex.completedSets || []).filter(Boolean).length;
      const isActiveDone = activeDone === activeTotal && activeTotal > 0;

      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = `focus-step-pill is-active ${isActiveDone ? 'is-completed' : ''}`;
      pill.dataset.exerciseIndex = String(idx);
      pill.setAttribute('aria-label', `Ejercicio actual ${idx + 1}: ${ex.name}`);
      pill.textContent = isActiveDone ? `✓ Ejercicio ${idx + 1}` : `Ejercicio ${idx + 1}`;
      pillsContainer.appendChild(pill);
    }

    if (counterLabel) {
      counterLabel.textContent = `Ejercicio ${idx + 1} de ${exercises.length}`;
    }

    // 1. Ilustración / Sprite en 3 Fases (Solo imagen limpia sin texto superpuesto)
    const spriteStage = document.getElementById('focus-sprite-stage');
    if (spriteStage && GYM_VISUALS) {
      const spriteInfo = GYM_VISUALS.getExerciseSpriteInfo(ex, state.userProfile?.gender);
      const rowClass = spriteInfo.row === 'bottom' ? 'sprite-row-bottom' : 'sprite-row-top';
      const animType = GYM_VISUALS.detectExerciseAnimationType(ex);
      spriteStage.innerHTML = `
        <div class="focus-sprite-box ${spriteInfo.cssModifier || ''} ${rowClass}" data-anim-type="${animType}">
          <div class="focus-sprite-frame" style="background-image: ${spriteInfo.spriteUrl ? `url('${spriteInfo.spriteUrl}')` : 'none'};"></div>
        </div>
      `;
    }

    // 2. Encabezado del Ejercicio y Ficha de Ayuda
    const muscleBadge = document.getElementById('focus-ex-muscle-badge');
    const equipBadge = document.getElementById('focus-ex-equip-badge');
    const titleEl = document.getElementById('focus-ex-title');
    const restEl = document.getElementById('focus-help-rest');
    const rirEl = document.getElementById('focus-help-rir');
    const helpNoteEl = document.getElementById('focus-help-note');
    if (muscleBadge) muscleBadge.textContent = `${ex.muscle || 'Músculo Principal'}`;
    if (equipBadge) equipBadge.textContent = `${ex.equipment || 'Polea / Máquina'}`;
    if (titleEl) titleEl.textContent = ex.name;
    if (restEl) restEl.textContent = `${ex.restSeconds || 75}s`;
    if (rirEl) rirEl.textContent = `${ex.targetRir || 'RIR 2'}`;
    if (helpNoteEl) helpNoteEl.textContent = ex.note || 'Mantén técnica estricta y controla la fase excéntrica.';

    // 3. Control Esencial de Peso / Nivel y Repeticiones
    const badgeInfo = formatLoadBadge(ex);
    const btnUnit = document.getElementById('btn-focus-load-unit');
    const loadMain = document.getElementById('focus-load-main');
    const loadSub = document.getElementById('focus-load-sub');
    const setsRepsLabel = document.getElementById('focus-sets-reps-label');
    const restTargetLabel = document.getElementById('focus-rest-target-label');

    if (btnUnit) {
      btnUnit.className = `btn-toggle-unit ${badgeInfo.cssClass}`;
    }
    if (loadMain) loadMain.textContent = badgeInfo.main;
    if (loadSub) loadSub.textContent = badgeInfo.sub;
    const minusLoadBtn = document.getElementById('btn-focus-load-minus');
    if (minusLoadBtn) {
      const minVal = ex.loadType === 'nivel' ? 1 : 0;
      const curVal = Number(ex.loadValue);
      minusLoadBtn.disabled = (Number.isFinite(curVal) ? curVal : 0) <= minVal;
    }
    const repsSummaryText = formatExerciseRepsSummary(ex);
    const totalSets = Number(ex.sets) || 4;
    const doneCount = (ex.completedSets || []).filter(Boolean).length;
    let activeSetIndex = (ex.completedSets || []).findIndex(done => !done);
    const isAllDone = doneCount === totalSets && totalSets > 0;
    if (activeSetIndex === -1) {
      activeSetIndex = Math.max(0, totalSets - 1);
    }

    const activeSetReps = getExerciseSetReps(ex, activeSetIndex);
    const isResting = Boolean(restTimerInterval);

    // Actualizar Contador de Serie Actual
    const counterBadge = document.getElementById('focus-active-set-counter');
    if (counterBadge) {
      if (isAllDone) {
        counterBadge.textContent = `✓ ${totalSets} DE ${totalSets} SERIES`;
        counterBadge.classList.add('is-completed-all');
      } else {
        counterBadge.textContent = `SERIE ${activeSetIndex + 1} DE ${totalSets}`;
        counterBadge.classList.remove('is-completed-all');
      }
    }

    // Actualizar Dígitos de Repeticiones Únicas para la Serie Actual
    const repsDigits = document.getElementById('focus-current-set-reps-digits');
    const repsSchemeNote = document.getElementById('focus-current-set-scheme-note');
    const repsHero = document.getElementById('focus-current-reps-hero');
    const repsNumberBox = document.getElementById('focus-reps-number-box');

    if (repsHero) {
      repsHero.classList.toggle('is-exercise-done', isAllDone);
    }
    if (repsNumberBox) {
      repsNumberBox.style.display = isAllDone ? 'none' : '';
    }

    if (repsDigits) {
      repsDigits.textContent = isAllDone ? '✓' : String(activeSetReps);
    }
    if (repsSchemeNote) {
      repsSchemeNote.textContent = '';
      repsSchemeNote.style.display = 'none';
    }

    if (setsRepsLabel) {
      setsRepsLabel.style.display = 'none';
    }
    if (restTargetLabel) {
      restTargetLabel.style.display = 'none';
    }

    // Botón de Acción Principal de la Serie y Paneles Serie / Descanso
    const activeSetCard = document.getElementById('focus-active-set-card');
    const focusRestCard = document.getElementById('focus-rest-card');

    if (activeSetCard) {
      activeSetCard.classList.toggle('is-hidden', isResting);
      activeSetCard.classList.toggle('is-resting-mode', isResting);
    }
    if (focusRestCard) {
      focusRestCard.classList.toggle('is-hidden', !isResting);
      focusRestCard.classList.toggle('is-resting', isResting);
    }

    const restBtn = document.getElementById('btn-focus-rest-start');
    if (restBtn) {
      restBtn.textContent = `¡Listo! Comenzar serie ${activeSetIndex + 1}...`;
      restBtn.title = `Terminar descanso y comenzar Serie ${activeSetIndex + 1}`;
    }

    const actionBtn = document.getElementById('btn-focus-action-set');
    const actionIcon = document.getElementById('focus-btn-action-icon');
    const actionText = document.getElementById('focus-btn-action-text');

    const allDayDone = exercises.length > 0 && exercises.every(isExerciseCompleted);
    if (actionBtn && actionText) {
      actionBtn.classList.remove('is-resting-state', 'is-all-completed');
      if (isAllDone) {
        actionBtn.classList.add('is-all-completed');
        if (actionIcon) actionIcon.textContent = allDayDone ? '🏆' : '✓';
        actionText.textContent = allDayDone
          ? '¡Último ejercicio terminado! Finalizar sesión'
          : 'Ejercicio terminado → Siguiente ejercicio';
      } else if (isResting) {
        actionBtn.classList.add('is-resting-state');
        if (actionIcon) actionIcon.textContent = '⚡';
        actionText.textContent = `¡Listo! Comenzar Serie ${activeSetIndex + 1} (${activeSetReps} reps)`;
      } else {
        if (actionIcon) actionIcon.textContent = '✓';
        actionText.textContent = `Serie ${activeSetIndex + 1} Completada - Descansar`;
      }
    }

    // 4. Mini-track horizontal discreto de las 4 Series (0% scroll innecesario)
    const setsGrid = document.getElementById('focus-sets-grid');
    if (setsGrid) {
      setsGrid.innerHTML = '';
      for (let s = 0; s < totalSets; s++) {
        const isDone = Boolean(ex.completedSets && ex.completedSets[s]);
        const isCurrent = s === activeSetIndex && !isAllDone;
        const setBtn = document.createElement('button');
        setBtn.type = 'button';
        setBtn.className = `btn-set-check btn-focus-set ${isDone ? 'is-done' : ''} ${isCurrent ? 'is-active-focus' : ''}`;
        setBtn.setAttribute('aria-pressed', isDone ? 'true' : 'false');
        setBtn.dataset.setIndex = String(s);

        const sNum = document.createElement('span');
        sNum.className = 'set-num';
        sNum.textContent = isDone ? `✓ S${s + 1}` : `S${s + 1}`;

        const sReps = document.createElement('span');
        sReps.className = 'set-reps sr-only';
        const sRepsCount = getExerciseSetReps(ex, s);
        sReps.textContent = `${sRepsCount} reps`;

        setBtn.append(sNum, sReps);
        setBtn.addEventListener('click', () => toggleSetCompletion(state.selectedDay, ex.id, s));
        setsGrid.appendChild(setBtn);
      }
    }

    // 5. Banner de Doble Progresión 1-Toque en Pantalla Activa
    const overloadContainer = document.getElementById('focus-overload-container');
    if (overloadContainer) {
      overloadContainer.innerHTML = '';
      if (doneCount === totalSets && totalSets > 0) {
        const overloadBanner = document.createElement('div');
        overloadBanner.className = 'smart-overload-banner';
        const nextVal = ex.loadType === 'nivel' ? Number(ex.loadValue) + 1 : Number(ex.loadValue) + 2.5;
        const nextLabel = ex.loadType === 'nivel' ? `Nivel ${nextVal}` : `${nextVal} kg`;

        const msgSpan = document.createElement('span');
        msgSpan.textContent = `🚀 ¡${totalSets}×${repsSummaryText} completado! Sube de nivel con 1 toque:`;

        const btnApplyOverload = document.createElement('button');
        btnApplyOverload.type = 'button';
        btnApplyOverload.className = 'btn-smart-overload-suggest';
        btnApplyOverload.textContent = `⚡ Subir a ${nextLabel}`;
        btnApplyOverload.addEventListener('click', () => applySmartProgressionSuggestion(state.selectedDay, ex.id));

        overloadBanner.append(msgSpan, btnApplyOverload);
        overloadContainer.appendChild(overloadBanner);
      }
    }

    // 6. Temporizador de Descanso Integrado
    const focusRestDigits = document.getElementById('focus-rest-digits');
    if (focusRestDigits && !restTimerInterval) {
      const defaultRest = Number(ex.restSeconds) || 75;
      const mins = Math.floor(defaultRest / 60);
      const secs = defaultRest % 60;
      focusRestDigits.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }

    // 7. Menú Agrupado de Opciones Secundarias del Ejercicio
    const btnSwap = document.getElementById('btn-focus-swap-alt');
    const btnMode = document.getElementById('btn-focus-set-mode');
    const btnRir = document.getElementById('btn-focus-rir');
    const btnTut = document.getElementById('btn-focus-tut');
    const noteEl = document.getElementById('focus-ex-note');

    const setModeKey = ex.setMode || 'normal';
    const modeCatalog = (GYM_VISUALS && GYM_VISUALS.SET_MODE_CATALOG) || {};
    const modeMeta = modeCatalog[setModeKey] || { badge: '⚡ Serie Normal', desc: '4×12' };

    if (btnSwap) {
      btnSwap.className = `btn-focus-swap-chip ${ex.isSwappedAlternative ? 'is-swapped' : ''}`;
      btnSwap.textContent = '🔄 Máquina Ocupada';
      btnSwap.title = ex.isSwappedAlternative
        ? 'Ejercicio alternativo activo (Toca para cambiar o restaurar)'
        : 'Ver alternativas si la máquina está ocupada';
    }
    if (btnMode) {
      btnMode.className = `btn-set-mode-chip mode-${setModeKey}`;
      btnMode.textContent = modeMeta.badge;
    }
    if (btnRir) {
      btnRir.textContent = `🎯 ${ex.targetRir || 'RIR 2'}`;
    }
    if (btnTut) {
      const isTimingThis = tutState.activeExerciseId === ex.id;
      btnTut.classList.toggle('is-timing', isTimingThis);
      btnTut.textContent = isTimingThis ? '⏹️ Finalizar Serie TUT' : '⏱️ Medir Serie (TUT 3-1-1)';
    }
    if (noteEl) {
      noteEl.textContent = ex.note || 'Mantén técnica estricta y controla la fase excéntrica.';
    }

    // El botón de "Terminar Sesión" solo debe estar activado cuando todos los ejercicios se completen
    const dayExercises = exercises || [];
    const allExercisesDone = dayExercises.length > 0 && dayExercises.every(item => {
      const total = Number(item.sets) || 4;
      const done = (item.completedSets || []).filter(Boolean).length;
      return done >= total;
    });

    const finishWorkoutBtn = document.getElementById('btn-focus-finish-workout');
    if (finishWorkoutBtn) {
      finishWorkoutBtn.disabled = !allExercisesDone;
      finishWorkoutBtn.classList.toggle('is-disabled-locked', !allExercisesDone);
      if (allExercisesDone) {
        finishWorkoutBtn.title = '¡Excelente trabajo! Todos los ejercicios completados. Toca para guardar la sesión.';
      } else {
        finishWorkoutBtn.title = 'Completa todos los ejercicios del día para terminar la sesión.';
      }
    }

    const skipBtn = document.getElementById('btn-focus-skip-exercise');
    if (skipBtn) {
      skipBtn.style.display = 'none';
    }

    return ex;
  }

  let activeProjectionCache = null;

  function toggleFocusHelpPanel(forceState) {
    const panel = document.getElementById('focus-help-panel');
    const btn = document.getElementById('btn-focus-help');
    if (!panel || !btn) return;
    const isCurrentlyHidden = panel.classList.contains('is-hidden');
    const shouldShow = typeof forceState === 'boolean' ? forceState : isCurrentlyHidden;
    if (shouldShow) {
      panel.classList.remove('is-hidden');
      panel.setAttribute('aria-hidden', 'false');
      btn.classList.add('is-active');
      btn.setAttribute('aria-expanded', 'true');
    } else {
      panel.classList.add('is-hidden');
      panel.setAttribute('aria-hidden', 'true');
      btn.classList.remove('is-active');
      btn.setAttribute('aria-expanded', 'false');
    }
  }

  function skipCurrentFocusExercise() {
    const day = state.schedule[state.selectedDay];
    const exercises = day?.exercises || [];
    if (exercises.length === 0) return;
    const nextPending = findNextPendingExerciseIndex(state.selectedDay, state.activeExerciseIndex);
    if (nextPending !== state.activeExerciseIndex) {
      state.activeExerciseIndex = nextPending;
      saveState();
      renderWorkoutFocusScreen();
      showCelebrationToast(`Ejercicio omitido. Pasando a: ${exercises[state.activeExerciseIndex].name}`);
    } else {
      showCelebrationToast('Has alcanzado el último ejercicio de la sesión.');
    }
  }

  function openWorkoutTruncateDialog() {
    const dialog = document.getElementById('workout-truncate-dialog');
    if (dialog) dialog.returnValue = '';
    if (!dialog) return;
    const day = state.schedule[state.selectedDay];
    if (!day) return;

    const totalSets = day.exercises.reduce((acc, ex) => acc + (Number(ex.sets) || 4), 0);
    const doneSets = day.exercises.reduce((acc, ex) => acc + (ex.completedSets || []).filter(Boolean).length, 0);
    const pct = totalSets > 0 ? Math.round((doneSets / totalSets) * 100) : 0;

    const statSets = document.getElementById('trunc-stat-sets');
    const statTime = document.getElementById('trunc-stat-time');
    const statVol = document.getElementById('trunc-stat-vol');

    if (statSets) statSets.textContent = `${doneSets} / ${totalSets} series (${pct}%)`;
    if (statTime) statTime.textContent = formatStopwatchDurationText(getStopwatchElapsedMs()) || '00:00';

    const analytics = GYM_VISUALS ? GYM_VISUALS.computeAnalytics(state.schedule, DAYS_ORDER) : null;
    const dayStat = analytics ? analytics.perDay.find(d => d.id === state.selectedDay) : null;
    const doneKg = dayStat ? (dayStat.doneKg || 0) : 0;
    if (statVol) statVol.textContent = `${doneKg.toLocaleString()} kg`;

    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.hidden = false;
      dialog.setAttribute('open', '');
    }
  }

  function closeWorkoutTruncateDialog() {
    const dialog = document.getElementById('workout-truncate-dialog');
    if (!dialog) return;
    if (typeof dialog.close === 'function') {
      dialog.close();
    } else {
      dialog.hidden = true;
      dialog.removeAttribute('open');
    }
  }

  function truncateWorkoutSession(savePartial = true) {
    closeWorkoutTruncateDialog();
    const day = state.schedule[state.selectedDay];
    const totalSets = day ? day.exercises.reduce((acc, ex) => acc + (Number(ex.sets) || 4), 0) : 24;
    const doneSets = day ? day.exercises.reduce((acc, ex) => acc + (ex.completedSets || []).filter(Boolean).length, 0) : 0;

    if (savePartial) {
      logCurrentWorkoutSession({ isTruncated: true, silent: true });
      pauseSessionStopwatch();
      resetSessionStopwatch();
      exitWorkoutScreen();
      showCelebrationToast(`⚠️ Sesión truncada guardada (${doneSets}/${totalSets} series) en tu historial.`);
    } else {
      pauseSessionStopwatch();
      resetSessionStopwatch();
      state.workoutWarmupCompletedByDay = state.workoutWarmupCompletedByDay || {};
      state.activeWarmupStepByDay = state.activeWarmupStepByDay || {};
      state.workoutWarmupCompletedByDay[state.selectedDay] = false;
      state.activeWarmupStepByDay[state.selectedDay] = 0;
      if (day && Array.isArray(day.exercises)) {
        day.exercises.forEach(ex => {
          ex.completedSets = Array.from({ length: Number(ex.sets) || 4 }, () => false);
        });
      }
      saveState();
      exitWorkoutScreen();
      showCelebrationToast('Sesión cancelada sin registrar.');
    }
  }

  function calculateNextWorkoutProjection(dayId = state.selectedDay) {
    const currentDay = state.schedule[dayId];
    if (!currentDay) return null;

    const currentMuscles = (currentDay.exercises || []).map(e => (e.muscle || '').toLowerCase());
    const currentDayGroup = (currentDay.muscleGroup || '').toLowerCase();

    // Búsqueda circular del próximo día programado que entrene el mismo grupo muscular
    const currentIdx = DAYS_ORDER.indexOf(dayId);
    let nextDayId = null;
    let daysUntil = 0;

    for (let step = 1; step < DAYS_ORDER.length; step++) {
      const candIdx = (currentIdx + step) % DAYS_ORDER.length;
      const candKey = DAYS_ORDER[candIdx];
      const candDay = state.schedule[candKey];
      if (!candDay || candDay.isRestDay || candDay.status === 'skipped_to_sunday') continue;
      if (candKey === 'domingo' && candDay.exercises.length === 0) continue;

      const candGroup = (candDay.muscleGroup || '').toLowerCase();
      const candMuscles = (candDay.exercises || []).map(e => (e.muscle || '').toLowerCase());
      const sharesMuscle = candMuscles.some(m => currentMuscles.some(cm => cm.includes(m) || m.includes(cm))) ||
        (currentDayGroup.includes('espalda') && candGroup.includes('espalda')) ||
        (currentDayGroup.includes('pecho') && candGroup.includes('pecho')) ||
        (currentDayGroup.includes('pierna') && candGroup.includes('pierna')) ||
        (currentDayGroup.includes('hombro') && candGroup.includes('hombro')) ||
        (currentDayGroup.includes('brazos') && (candGroup.includes('bíceps') || candGroup.includes('tríceps')));

      if (sharesMuscle) {
        nextDayId = candKey;
        daysUntil = step;
        break;
      }
    }

    if (!nextDayId) {
      nextDayId = dayId;
      daysUntil = 7;
    }

    const nextDay = state.schedule[nextDayId];
    const hoursUntil = daysUntil * 24;

    // Proyecciones de sobrecarga progresiva ejercicio por ejercicio
    const exerciseProgressions = (currentDay.exercises || []).map(ex => {
      const prevLoad = Number(ex.loadValue) || 0;
      const isNivel = ex.loadType === 'nivel';
      const nextLoadValue = isNivel ? prevLoad + 1 : prevLoad + 2.5;
      const nextLoadLabel = isNivel ? `Nivel ${nextLoadValue} (+1 placa)` : `${nextLoadValue} kg (+2.5 kg)`;
      const repsSummary = formatExerciseRepsSummary(ex);
      const alts = (GYM_VISUALS && typeof GYM_VISUALS.getExerciseAlternatives === 'function')
        ? GYM_VISUALS.getExerciseAlternatives(ex)
        : [];

      return {
        id: ex.id,
        name: ex.name,
        muscle: ex.muscle || 'Músculo Principal',
        equipment: ex.equipment || 'Polea / Máquina',
        currentLoad: isNivel ? `Nivel ${prevLoad}` : `${prevLoad} kg`,
        loadType: ex.loadType || 'kg',
        nextLoadValue,
        nextLoadLabel,
        sets: Number(ex.sets) || 4,
        repsSummary,
        alternatives: alts
      };
    });

    const profile = getUserProfile();
    const weightKg = Number(profile.weightKg) || 74;
    const targetProteinGrams = Math.max(25, Math.round(weightKg * 0.4));

    return {
      currentDayId: dayId,
      currentDayName: currentDay.dayName,
      currentMuscleGroup: currentDay.muscleGroup,
      nextDayId,
      nextDayName: nextDay ? nextDay.dayName : dayId,
      nextDayTitle: nextDay ? nextDay.title : currentDay.title,
      daysUntil,
      hoursUntil,
      exerciseProgressions,
      targetProteinGrams,
      recommendedWaterMl: 650
    };
  }

  let activeResultsTabIndex = 0;
  function setResultsTab(tabIndex) {
    activeResultsTabIndex = Math.max(0, Math.min(2, tabIndex));
    const tabKeys = ['metrics', 'recovery', 'overload'];
    tabKeys.forEach((key, idx) => {
      const btn = document.getElementById(`tab-btn-${key}`);
      const panel = document.getElementById(`results-tab-${key}`);
      const isActive = idx === activeResultsTabIndex;
      if (btn) {
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
      }
      if (panel) {
        panel.classList.toggle('is-active', isActive);
        panel.hidden = !isActive;
      }
    });
  }

  function openWorkoutResultsDialog(sessionRecord, projection) {
    const dialog = document.getElementById('workout-results-dialog');
    if (dialog) dialog.returnValue = '';
    if (!dialog) return;

    activeProjectionCache = projection;
    const day = state.schedule[projection?.currentDayId || state.selectedDay];

    setResultsTab(0);

    const subtitleEl = document.getElementById('results-day-subtitle');
    const adherenceEl = document.getElementById('results-adherence-pill');
    if (subtitleEl && day) {
      subtitleEl.textContent = `${day.dayName} · ${day.title} (${day.muscleGroup})`;
    }

    const setsDone = sessionRecord?.setsDone ?? (day ? day.exercises.reduce((a, e) => a + (e.completedSets || []).filter(Boolean).length, 0) : 0);
    const setsPlanned = sessionRecord?.setsPlanned ?? (day ? day.exercises.reduce((a, e) => a + (Number(e.sets) || 4), 0) : 0);
    const adherencePct = setsPlanned > 0 ? Math.round((setsDone / setsPlanned) * 100) : 100;
    if (adherenceEl) {
      adherenceEl.textContent = `${setsDone}/${setsPlanned} Series Completadas · ${adherencePct}% Adherencia`;
    }

    if (!sessionRecord && day) {
      let vol = 0;
      let reps = 0;
      for (const ex of day.exercises) {
        const sets = Number(ex.sets) || 4;
        const loadKg = ex.loadType === 'kg' ? Math.max(0, Number(ex.loadValue) || 0) : 0;
        for (let s = 0; s < sets; s++) {
          if (!ex.completedSets?.[s]) continue;
          const r = getExerciseSetReps(ex, s);
          reps += r;
          vol += loadKg * r;
        }
      }
      sessionRecord = {
        dayId: day.id,
        dayName: day.dayName,
        durationText: formatStopwatchTime(getStopwatchElapsedMs()),
        durationMs: getStopwatchElapsedMs(),
        volumeKg: vol,
        setsDone,
        setsPlanned,
        totalRepsDone: reps
      };
    }

    const timeVal = document.getElementById('res-time-val');
    const volVal = document.getElementById('res-vol-val');
    const setsVal = document.getElementById('res-sets-val');
    const repsVal = document.getElementById('res-reps-val');
    const calVal = document.getElementById('res-cal-val');
    const rpeVal = document.getElementById('res-rpe-val');

    if (timeVal) timeVal.textContent = sessionRecord?.durationText || '45:00';
    if (volVal) volVal.textContent = `${(sessionRecord?.volumeKg || 0).toLocaleString()} kg`;
    if (setsVal) setsVal.textContent = `${setsDone} / ${setsPlanned}`;

    let totalReps = sessionRecord?.totalRepsDone || 0;
    if (totalReps === 0 && day) {
      for (const ex of day.exercises) {
        const sCount = Number(ex.sets) || 4;
        for (let s = 0; s < sCount; s++) {
          totalReps += getExerciseSetReps(ex, s);
        }
      }
    }
    if (repsVal) repsVal.textContent = `${totalReps} reps`;

    const durMs = sessionRecord?.durationMs || 2700000;
    const estCal = Math.max(80, Math.round((durMs / 60000) * 7.2));
    if (calVal) calVal.textContent = `~${estCal} kcal`;
    if (rpeVal) rpeVal.textContent = 'RPE 8.0 (Óptimo)';

    const nextEyebrow = document.getElementById('results-next-eyebrow');
    const nextHeading = document.getElementById('results-next-heading');
    const recBadge = document.getElementById('results-recovery-badge');
    const recNote = document.getElementById('results-recovery-note');

    if (projection) {
      if (nextEyebrow) nextEyebrow.textContent = `PRÓXIMO ESTÍMULO DE ${projection.currentMuscleGroup.toUpperCase()}`;
      if (nextHeading) nextHeading.textContent = `${projection.nextDayName} · ${projection.nextDayTitle}`;
      if (recBadge) recBadge.textContent = `⏳ En ~${projection.hoursUntil}h (${projection.daysUntil} días de descanso)`;
      if (recNote) {
        recNote.textContent = 'Tus fibras musculares requieren entre 48 y 72 horas para sintetizar nuevas miofibrillas y completar su recuperación fisiológica.';
      }
    }

    const progList = document.getElementById('results-progressions-list');
    if (progList && projection) {
      progList.innerHTML = '';
      projection.exerciseProgressions.forEach(prog => {
        const item = document.createElement('div');
        item.className = 'res-prog-item';
        item.innerHTML = `
          <div class="res-prog-info">
            <span class="res-prog-name">${escapeHtml(prog.name)}</span>
            <span class="res-prog-meta">🎯 ${escapeHtml(prog.muscle)} · ${escapeHtml(prog.sets)} series × ${escapeHtml(prog.repsSummary)}</span>
          </div>
          <div class="res-prog-badge-box">
            <span class="res-curr-load" title="Carga actual">${escapeHtml(prog.currentLoad)}</span>
            <span class="res-next-load" title="Próxima carga proyectada">➔ ${escapeHtml(prog.nextLoadLabel)}</span>
          </div>
        `;
        progList.appendChild(item);
      });
    }

    const altList = document.getElementById('results-alternatives-list');
    if (altList && projection && projection.exerciseProgressions.length > 0) {
      altList.innerHTML = '';
      const firstProg = projection.exerciseProgressions[0];
      const alts = firstProg.alternatives || [];
      alts.forEach(alt => {
        const card = document.createElement('div');
        card.className = 'res-alt-card';
        card.innerHTML = `
          <span class="res-alt-cat">${escapeHtml(alt.categoryLabel ? alt.categoryLabel.split(' ')[0] : '⚡')} ${escapeHtml(alt.categoryType ? alt.categoryType.replace('_', ' ') : 'variante')}</span>
          <h5 class="res-alt-name">${escapeHtml(alt.name)}</h5>
          <span class="res-alt-load">${escapeHtml(alt.loadTransfer)}</span>
        `;
        altList.appendChild(card);
      });
    }

    const proteinTarget = document.getElementById('res-protein-target');
    const waterTarget = document.getElementById('res-water-target');
    if (proteinTarget && projection) proteinTarget.textContent = `${projection.targetProteinGrams}g`;
    if (waterTarget && projection) waterTarget.textContent = `+${projection.recommendedWaterMl} ml`;

    const btnApply = document.getElementById('btn-results-apply-progression');
    if (btnApply) {
      const applicable = getProjectedLoadTargets(projection).length;
      btnApply.disabled = applicable === 0;
      btnApply.textContent = applicable
        ? `⚡ Aplicar cargas a ${applicable} ejercicios pendientes`
        : 'Sugerencias para tu próxima sesión; las sesiones realizadas se conservan';
    }

    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.hidden = false;
      dialog.setAttribute('open', '');
    }
  }

  function closeWorkoutResultsDialog() {
    const dialog = document.getElementById('workout-results-dialog');
    if (!dialog) return;
    if (typeof dialog.close === 'function') {
      dialog.close();
    } else {
      dialog.hidden = true;
      dialog.removeAttribute('open');
    }
  }

  function getProjectedLoadTargets(projection) {
    if (!projection || projection.nextDayId === projection.currentDayId) return [];
    const targetDay = state.schedule[projection.nextDayId];
    if (!targetDay || targetDay.status === 'completed' || !Array.isArray(targetDay.exercises)) return [];
    const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
    // The schedule uses both names for the same narrow cable attachment.
    // Keep the remaining equipment, exercise and unit checks unchanged.
    const normalizeEquipment = value => normalize(value)
      .replace(/agarre estrecho\s*\/\s*triangulo/g, 'agarre estrecho').replace(/\s+/g, '');
    const used = new Set();
    const targets = [];
    for (const prog of projection.exerciseProgressions || []) {
      const targetEx = targetDay.exercises.find(ex => !used.has(ex) &&
        !(ex.completedSets || []).some(Boolean) &&
        Number.isFinite(Number(ex.loadValue)) && Number(ex.loadValue) < prog.nextLoadValue &&
        (ex.loadType || 'kg') === prog.loadType && normalize(ex.name) === normalize(prog.name) &&
        (!ex.equipment || !prog.equipment || normalizeEquipment(ex.equipment) === normalizeEquipment(prog.equipment)));
      if (targetEx && Number.isFinite(prog.nextLoadValue)) {
        used.add(targetEx);
        targets.push({ exercise: targetEx, value: prog.nextLoadValue });
      }
    }
    return targets;
  }

  function applyNextDayProgression() {
    const targets = getProjectedLoadTargets(activeProjectionCache);
    if (!targets.length) return 0;
    const targetDay = state.schedule[activeProjectionCache.nextDayId];
    for (const target of targets) target.exercise.loadValue = target.value;
    const appliedCount = targets.length;

    saveState();
    renderAll();

    const btnApply = document.getElementById('btn-results-apply-progression');
    if (btnApply) {
      btnApply.disabled = true;
      btnApply.textContent = `✓ ¡Cargas Proyectadas Aplicadas (${appliedCount} ejercicios)!`;
    }
    showCelebrationToast(`🚀 ¡Sobrecarga Progresiva aplicada para ${targetDay.dayName}!`);
    return appliedCount;
  }

  function finishWorkoutSession() {
    const day = state.schedule[state.selectedDay];
    if (!day) return;

    const exercises = day.exercises || [];
    const allDone = exercises.length > 0 && exercises.every(item => {
      const total = Number(item.sets) || 4;
      const done = (item.completedSets || []).filter(Boolean).length;
      return done >= total;
    });

    if (!allDone) {
      showCelebrationToast('⚠️ Debes completar todos los ejercicios del día para terminar la sesión.');
      return;
    }

    stopRestTimer();
    logCurrentWorkoutSession({ silent: true });
    const sessionRecord = state.history[0];
    pauseSessionStopwatch();
    resetSessionStopwatch();

    const projection = calculateNextWorkoutProjection(state.selectedDay);
    openWorkoutResultsDialog(sessionRecord, projection);
    playCompletionTone();
  }

  function renderAll() {
    updateStopwatchDisplays();
    document.body.classList.toggle('animations-paused', Boolean(state.animationsPaused));
    const btnAnim = document.getElementById('btn-toggle-animations');
    if (btnAnim) {
      btnAnim.setAttribute('aria-pressed', state.animationsPaused ? 'false' : 'true');
      btnAnim.textContent = state.animationsPaused ? '▶️ Reanudar Anim.' : '⏸️ Pausar Anim.';
    }

    const btnWake = document.getElementById('btn-toggle-wakelock');
    if (btnWake) {
      btnWake.setAttribute('aria-pressed', state.wakeLockEnabled ? 'true' : 'false');
      btnWake.textContent = state.wakeLockEnabled ? '🔆 Pantalla Fija' : '🔆 Pantalla Activa';
    }

    const btnVoice = document.getElementById('btn-toggle-voice-coach');
    if (btnVoice) {
      btnVoice.setAttribute('aria-pressed', state.voiceCoachEnabled ? 'true' : 'false');
      btnVoice.textContent = state.voiceCoachEnabled ? '🔊 Coach Activo (3-1-1)' : '🔊 Coach Voz / Cadencia';
    }

    const btnDeload = document.getElementById('btn-toggle-deload-mode');
    if (btnDeload) {
      btnDeload.setAttribute('aria-pressed', state.deloadModeActive ? 'true' : 'false');
      btnDeload.textContent = state.deloadModeActive ? '🛡️ Descarga Activa (-20%)' : '🛡️ Modo Descarga';
    }

    const journalInput = document.getElementById('session-journal-note');
    if (journalInput) {
      journalInput.value = (state.journalNotesByDay && state.journalNotesByDay[state.selectedDay]) || '';
    }
    renderJournalControls();

    document.querySelectorAll('.btn-template-select').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.template === (state.activeTemplate || 'default_ppl'));
    });

    syncScreenVisibility();
    renderWeeklySummary();
    renderDayTabs();
    renderDayHero();
    renderSwapDaySelector();
    renderWarmupChecklist();
    renderCorrectiveTherapyPanel();
    renderTherapeuticRehabHub();
    renderExercisesList();
    renderWorkoutFocusScreen();
    renderAnalyticsDashboard();
    renderProgressionHistory();
    renderBodyMetricsHistory();
    renderCalculatorModal();
    renderShareableSummaryCard();
    renderNutritionDashboard();
    renderGamificationDashboard();
    renderRecoveryAndReadinessDashboard();
    renderUserProfileSummary();
    renderUserAvatarAndTrophies();
    renderHomeDashboard();
    renderUserProfileScreen();
    renderWeeklyMatrix();
    document.dispatchEvent(new Event('gym:render'));
  }

  // Visor Técnico Pantalla Completa de 3 Fases
  function setSpriteViewerPhase(phaseMode) {
    const stage = document.getElementById('sprite-viewer-stage');
    const phaseBadge = document.getElementById('sprite-viewer-phase-badge');
    if (!stage) return;

    stage.classList.remove('mode-animated', 'mode-phase-1', 'mode-phase-2', 'mode-phase-3', 'mode-full-strip');
    stage.classList.add(`mode-${phaseMode}`);

    const labels = {
      'animated': 'Secuencia Animada (Fases 1 → 2 → 3)',
      'phase-1': 'Fase 1: Posición Inicial y Estiramiento',
      'phase-2': 'Fase 2: Recorrido Concéntrico Medio',
      'phase-3': 'Fase 3: Posición final del recorrido',
      'full-strip': 'Vista Completa: Las 3 Fases Biomecánicas'
    };
    if (phaseBadge) {
      phaseBadge.textContent = labels[phaseMode] || labels.animated;
    }

    document.querySelectorAll('.btn-phase-step').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.phase === phaseMode);
    });
  }

  function setSpriteViewerSpeed(speedCss) {
    const frame = document.getElementById('sprite-viewer-frame');
    if (frame) {
      frame.style.animationDuration = speedCss;
    }
    document.querySelectorAll('.btn-speed-step').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.speed === speedCss);
    });
  }

  function openSpriteViewerDialog(exercise) {
    if (!exercise || !GYM_VISUALS) return;
    const dialog = document.getElementById('sprite-viewer-dialog');
    if (dialog) dialog.returnValue = '';
    const titleEl = document.getElementById('sprite-viewer-title');
    const eyebrowEl = document.getElementById('sprite-viewer-eyebrow');
    const stageEl = document.getElementById('sprite-viewer-stage');
    const frameEl = document.getElementById('sprite-viewer-frame');
    const loadBadgeEl = document.getElementById('sprite-viewer-load-badge');
    const noteEl = document.getElementById('sprite-viewer-note');
    const e1rmEl = document.getElementById('sprite-viewer-e1rm');
    const setsRepsEl = document.getElementById('sprite-viewer-sets-reps');

    const info = GYM_VISUALS.getExerciseSpriteInfo(exercise, state.userProfile?.gender);
    const e1rm = typeof GYM_VISUALS.calculateE1RM === 'function'
      ? GYM_VISUALS.calculateE1RM(exercise.loadType, exercise.loadValue, exercise.reps)
      : 0;
    const loadText = formatLoadBadge(exercise).main;

    if (titleEl) titleEl.textContent = exercise.name;
    if (eyebrowEl) eyebrowEl.textContent = `${info.label} · ${exercise.muscle || 'Técnica en 3 Fases'}`;
    if (stageEl) {
      stageEl.classList.toggle('row-bottom', info.row === 'bottom');
      stageEl.classList.toggle('sprite-single-row', info.row === 'single');
      stageEl.classList.toggle('sprite-unavailable', !info.spriteUrl);
    }
    if (frameEl) {
      frameEl.style.backgroundImage = info.spriteUrl ? `url('${info.spriteUrl}')` : 'none';
    }
    if (loadBadgeEl) {
      loadBadgeEl.textContent = `Carga: ${loadText}`;
    }
    if (noteEl) {
      noteEl.textContent = exercise.note || 'Controla la fase excéntrica y mantén 1 segundo en máxima contracción.';
    }
    if (e1rmEl) {
      e1rmEl.textContent = e1rm == null ? '1RM: requiere carga en kg' : `📈 1RM Est.: ${e1rm} kg`;
    }
    if (setsRepsEl) {
      setsRepsEl.textContent = `🎯 Meta: ${exercise.sets || 4} series × ${exercise.reps || 12} reps`;
    }

    setSpriteViewerPhase('animated');
    setSpriteViewerSpeed('2.4s');

    if (dialog && typeof dialog.showModal === 'function') {
      dialog.showModal();
    }
  }

  // Dialog Modal Controllers
  function getSwapDayLabel(day) {
    const muscles = day.exercises?.length
      ? (day.muscleGroup || day.title || [...new Set(day.exercises.map(ex => ex.muscle).filter(Boolean))].join(' · ') || 'Entrenamiento')
      : 'Descanso';
    const uniqueMuscles = [...new Set(muscles.split('·').map(value => value.trim()).filter(Boolean))].join(' · ');
    return `${day.dayName} · ${uniqueMuscles}`;
  }

  function renderSwapDaySelector() {
    const select = document.getElementById('swap-target-day');
    if (!select) return;
    const previous = select.value || 'domingo';
    select.replaceChildren();
    for (const dayId of DAYS_ORDER) {
      const day = state.schedule[dayId];
      if (!day) continue;
      const option = document.createElement('option');
      option.value = dayId;
      option.textContent = getSwapDayLabel(day);
      option.disabled = dayId === state.selectedDay;
      select.append(option);
    }
    const validPrevious = [...select.options].some(option => option.value === previous && !option.disabled);
    if (validPrevious) {
      select.value = previous;
    } else {
      const preferredOption = [...select.options].find(option => !option.disabled && evaluateDaySwap(state.selectedDay, option.value).canSwap);
      const fallbackOption = [...select.options].find(option => !option.disabled);
      select.value = preferredOption?.value || fallbackOption?.value || '';
    }
    renderSwapDayPreview();
  }

  function renderSwapDayPreview() {
    const preview = document.getElementById('swap-day-preview');
    const confirmBtn = document.getElementById('btn-confirm-exception');
    const targetId = document.getElementById('swap-target-day')?.value;
    const source = state.schedule[state.selectedDay];
    const target = state.schedule[targetId];
    const isSwapMode = document.querySelector('input[name="exceptionMode"]:checked')?.value === 'swap_with_day';

    if (!source || !target) {
      if (preview) {
        preview.textContent = '';
        preview.classList.remove('is-blocked');
      }
      if (confirmBtn) confirmBtn.disabled = false;
      return;
    }

    const evaluation = evaluateDaySwap(state.selectedDay, targetId);
    if (preview) {
      preview.textContent = evaluation.canSwap ? evaluation.reason : `⛔ ${evaluation.reason}`;
      preview.classList.toggle('is-blocked', !evaluation.canSwap);
    }
    if (confirmBtn) {
      confirmBtn.disabled = Boolean(isSwapMode && !evaluation.canSwap);
    }
  }

  function openExceptionDialog() {
    const currentDay = state.schedule[state.selectedDay];
    if (!currentDay) return;

    if (currentDay.status === 'skipped_to_sunday') {
      revertSkippedDay(state.selectedDay);
      return;
    }

    const dialog = document.getElementById('exception-dialog');
    if (dialog) dialog.returnValue = '';
    const isRest = isRestDay(state.selectedDay);
    const isSunday = state.selectedDay === 'domingo';

    const radios = [...document.querySelectorAll('input[name="exceptionMode"]')];
    radios.forEach(radio => {
      const card = radio.closest('.radio-card');
      const hideForRest = isRest && radio.value !== 'swap_with_day';
      const hideForSunday = !isRest && isSunday && (radio.value === 'move_to_sunday' || radio.value === 'shift_chain_to_sunday');
      const shouldHide = hideForRest || hideForSunday;
      if (card) card.hidden = shouldHide;
      radio.disabled = shouldHide;
    });

    const checkedRadio = radios.find(r => r.checked && !r.disabled);
    const swapRadio = radios.find(r => r.value === 'swap_with_day');
    if (isRest && swapRadio) {
      swapRadio.checked = true;
    } else if (!checkedRadio) {
      if (isSunday && swapRadio && !swapRadio.disabled) {
        swapRadio.checked = true;
      } else {
        const firstEnabled = radios.find(r => !r.disabled);
        if (firstEnabled) firstEnabled.checked = true;
      }
    }

    const swapWrap = document.getElementById('swap-day-selector-wrap');
    if (swapWrap) {
      swapWrap.hidden = !swapRadio?.checked;
    }

    renderSwapDaySelector();
    const descEl = document.getElementById('exception-dialog-desc');
    if (descEl) {
      if (isRest) {
        descEl.innerHTML = `<strong>${escapeHtml(currentDay.dayName)}</strong> está configurado como <strong>Día de descanso</strong>. Puedes intercambiarlo con otro día de la semana (por ejemplo, si lo cambiaste por error):`;
      } else if (isSunday) {
        descEl.innerHTML = `Domingo tiene asignado el entrenamiento <strong>${escapeHtml(currentDay.title)}</strong>. Puedes intercambiarlo con otro día de la semana o ajustar tu rutina:`;
      } else {
        descEl.innerHTML = `Configura qué hacer con la rutina de <strong>${escapeHtml(currentDay.dayName)} (${escapeHtml(currentDay.title)})</strong> si hoy no se entrenará:`;
      }
    }
    if (dialog && typeof dialog.showModal === 'function') {
      dialog.showModal();
    }
  }

  function renderExerciseLibraryOptions(query = '') {
    const select = document.getElementById('exercise-library-choice');
    if (!select) return;
    const normalized = String(query).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const entries = (GYM_VISUALS.EXERCISE_LIBRARY || []).filter(entry =>
      `${entry.name} ${entry.muscle} ${entry.equipment}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes(normalized)
    );
    const previous = select.value;
    select.replaceChildren(new Option('Selecciona un ejercicio del catálogo', ''));
    entries.forEach(entry => select.add(new Option(entry.name, entry.spriteType)));
    if (entries.some(entry => entry.spriteType === previous)) select.value = previous;
    const count = document.getElementById('exercise-library-count');
    if (count) count.textContent = `${entries.length} de ${(GYM_VISUALS.EXERCISE_LIBRARY || []).length} ejercicios disponibles`;
    if (!select.value) document.getElementById('exercise-library-preview')?.replaceChildren();
  }

  function applyExerciseLibrarySelection() {
    const key = document.getElementById('exercise-library-choice')?.value;
    const entry = (GYM_VISUALS.EXERCISE_LIBRARY || []).find(item => item.spriteType === key);
    if (!entry) {
      document.getElementById('exercise-library-preview')?.replaceChildren();
      return;
    }
    document.getElementById('edit-exercise-name').value = entry.name;
    document.getElementById('edit-exercise-muscle').value = entry.muscle;
    document.getElementById('edit-exercise-equipment').value = entry.equipment;
    document.getElementById('edit-load-type').value = entry.loadType;
    document.getElementById('edit-sprite-type').value = entry.spriteType;
    const preview = document.getElementById('exercise-library-preview');
    if (preview) preview.innerHTML = GYM_VISUALS.renderExerciseSprite(entry, state.userProfile?.gender);
  }

  function openExerciseDialog(exerciseToEdit = null) {
    const dialog = document.getElementById('exercise-dialog');
    if (dialog) dialog.returnValue = '';
    const titleEl = document.getElementById('exercise-dialog-title');
    const idInput = document.getElementById('edit-exercise-id');
    const nameInput = document.getElementById('edit-exercise-name');
    const muscleInput = document.getElementById('edit-exercise-muscle');
    const equipInput = document.getElementById('edit-exercise-equipment');
    const loadTypeSelect = document.getElementById('edit-load-type');
    const loadValInput = document.getElementById('edit-load-value');
    const setsInput = document.getElementById('edit-sets');
    const repsInput = document.getElementById('edit-reps');
    const restInput = document.getElementById('edit-rest');
    const setModeSelect = document.getElementById('edit-set-mode');
    const rirSelect = document.getElementById('edit-rir');
    const spriteTypeSelect = document.getElementById('edit-sprite-type');
    const noteInput = document.getElementById('edit-note');
    const btnDelete = document.getElementById('btn-delete-exercise');
    const libraryFilter = document.getElementById('exercise-library-filter');
    if (libraryFilter) libraryFilter.value = '';
    const libraryChoice = document.getElementById('exercise-library-choice');
    if (libraryChoice) libraryChoice.value = '';
    renderExerciseLibraryOptions();
    if (spriteTypeSelect) {
      spriteTypeSelect.replaceChildren(new Option('Detección automática según el ejercicio', 'auto'));
      (GYM_VISUALS.EXERCISE_LIBRARY || []).forEach(entry => spriteTypeSelect.add(new Option(entry.name, entry.spriteType)));
    }

    if (exerciseToEdit) {
      titleEl.textContent = 'Editar Ejercicio y Carga';
      idInput.value = exerciseToEdit.id;
      nameInput.value = exerciseToEdit.name;
      muscleInput.value = exerciseToEdit.muscle || '';
      equipInput.value = exerciseToEdit.equipment || '';
      loadTypeSelect.value = exerciseToEdit.loadType || 'kg';
      loadValInput.value = exerciseToEdit.loadValue ?? 10;
      setsInput.value = exerciseToEdit.sets || 4;
      repsInput.value = exerciseToEdit.reps || 12;
      restInput.value = exerciseToEdit.restSeconds || 75;
      if (setModeSelect) setModeSelect.value = exerciseToEdit.setMode || 'normal';
      if (rirSelect) rirSelect.value = exerciseToEdit.targetRir || 'RIR 2';
      if (spriteTypeSelect) spriteTypeSelect.value = exerciseToEdit.spriteType || 'auto';
      noteInput.value = exerciseToEdit.note || '';
      btnDelete.hidden = false;
    } else {
      titleEl.textContent = 'Nuevo Ejercicio (4 × 12)';
      idInput.value = '';
      nameInput.value = '';
      muscleInput.value = state.schedule[state.selectedDay].muscleGroup;
      equipInput.value = 'Polea / Máquina';
      loadTypeSelect.value = 'kg';
      loadValInput.value = 15;
      setsInput.value = 4;
      repsInput.value = 12;
      restInput.value = 75;
      if (setModeSelect) setModeSelect.value = 'normal';
      if (rirSelect) rirSelect.value = 'RIR 2';
      if (spriteTypeSelect) spriteTypeSelect.value = 'auto';
      noteInput.value = '';
      btnDelete.hidden = true;
    }

    if (dialog && typeof dialog.showModal === 'function') {
      dialog.showModal();
    }
  }

  // =========================================================================
  // CONTROLADOR DE EXPANSIÓN Y CONTRACCIÓN SUAVE DE PANELES (COLLAPSIBLES)
  // =========================================================================
  function initSmoothCollapsibles() {
    const controllers = new Map();
    document.querySelectorAll('details').forEach(details => {
      const summary = details.querySelector(':scope > summary');
      if (!summary || details.dataset.smoothBound === 'true') return;
      details.dataset.smoothBound = 'true';
      let animation = null, targetOpen = details.open;
      const groupName = details.getAttribute('name');
      function setOpen(open) {
        const start = details.getBoundingClientRect().height;
        if (animation) { animation.onfinish = null; animation.cancel(); animation = null; }
        targetOpen = open;
        if (open) delete details.dataset.panelClosing;
        else details.dataset.panelClosing = 'true';
        const motionOff = document.documentElement.dataset.uiMotion === 'off' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if (typeof details.animate !== 'function' || motionOff) {
          details.open = open;
          if (groupName) details.setAttribute('name', groupName);
          details.style.overflow = '';
          delete details.dataset.panelClosing;
          return;
        }
        // Native named details must not hide a sibling before its closing ends.
        if (!open && groupName) details.removeAttribute('name');
        if (open && groupName) controllers.forEach((controller, sibling) => {
          if (sibling !== details && controller.groupName === groupName && sibling.open) controller.setOpen(false);
        });
        details.open = true;
        details.style.overflow = 'hidden';
        const style = getComputedStyle(details);
        const collapsed = summary.getBoundingClientRect().height +
          ['paddingTop','paddingBottom','borderTopWidth','borderBottomWidth'].reduce((n, key) => n + (parseFloat(style[key]) || 0), 0);
        const end = open ? details.getBoundingClientRect().height : collapsed;
        animation = details.animate([{height: start + 'px'}, {height: end + 'px'}], {
          duration: 240, easing: 'cubic-bezier(0.2, 0, 0, 1)', fill: 'both'
        });
        const current = animation;
        current.onfinish = () => {
          details.open = targetOpen;
          current.onfinish = null; current.cancel(); animation = null;
          details.style.overflow = '';
          delete details.dataset.panelClosing;
          if (groupName) details.setAttribute('name', groupName);
        };
      }
      controllers.set(details, {setOpen, groupName});
      summary.addEventListener('click', event => { event.preventDefault(); setOpen(animation ? !targetOpen : !details.open); });
    });
  }

  function handleNativeBackButton() {
    const dialog = [...document.querySelectorAll('dialog[open]')].pop();
    if (dialog) {
      if (dialog.id === 'profile-onboarding-dialog' && !hasUsername()) return false;
      if (typeof dialog.requestClose === 'function') dialog.requestClose('cancel');
      else if (typeof dialog.close === 'function') dialog.close('cancel');
      else dialog.removeAttribute('open');
      return true;
    }
    if (state.activeScreen === 'workout') {
      pauseSessionStopwatch();
      cancelTutStopwatch();
      exitWorkoutScreen();
      return true;
    }
    if (state.activeScreen !== 'home') {
      switchAppScreen('home');
      return true;
    }
    return false;
  }

  function bindNativeLifecycle() {
    const runtime = window.Capacitor;
    if (!runtime?.isNativePlatform?.()) return;
    const nativeApp = runtime.registerPlugin?.('App') || runtime.Plugins?.App;
    if (!nativeApp?.addListener) return;
    const persistOnBackground = () => {
      pauseSessionStopwatch();
      cancelTutStopwatch();
      saveState();
    };
    Promise.resolve(nativeApp.addListener('backButton', () => {
      if (!handleNativeBackButton()) {
        persistOnBackground();
        nativeApp.minimizeApp().catch(error => console.warn('No se pudo minimizar la aplicación', error));
      }
    })).catch(error => console.warn('No se pudo registrar Atrás', error));
    Promise.resolve(nativeApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) persistOnBackground();
    })).catch(error => console.warn('No se pudo registrar el estado nativo', error));
  }

  function bindEvents() {
    bindNativeLifecycle();
    window.addEventListener('pagehide', () => {
      pauseSessionStopwatch();
      saveState();
    });
    initSmoothCollapsibles();

    const btnWake = document.getElementById('btn-toggle-wakelock');
    if (btnWake) {
      btnWake.addEventListener('click', () => {
        toggleWakeLock();
      });
    }

    const btnVoice = document.getElementById('btn-toggle-voice-coach');
    if (btnVoice) {
      btnVoice.addEventListener('click', () => {
        toggleVoiceCoach();
      });
    }

    const btnDeload = document.getElementById('btn-toggle-deload-mode');
    if (btnDeload) {
      btnDeload.addEventListener('click', () => {
        toggleDeloadMode();
      });
    }

    ['readiness-sleep-hours', 'readiness-energy-level', 'readiness-doms-level'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        const handler = () => {
          updateReadinessMetrics({
            sleepHours: document.getElementById('readiness-sleep-hours')?.value,
            energyLevel: document.getElementById('readiness-energy-level')?.value,
            domsLevel: document.getElementById('readiness-doms-level')?.value
          });
        };
        el.addEventListener('input', handler);
        el.addEventListener('change', handler);
      }
    });

    const journalInput = document.getElementById('session-journal-note');
    if (journalInput) {
      journalInput.addEventListener('input', () => {
        setSessionJournalNote(journalInput.value, state.selectedDay);
      });
    }

    document.querySelectorAll('.btn-journal-tag').forEach(btn => {
      btn.addEventListener('click', () => {
        const tagText = btn.dataset.tag || '';
        const current = (state.journalNotesByDay && state.journalNotesByDay[state.selectedDay]) || '';
        const parts = current ? current.split(' · ') : [];
        const nextText = parts.includes(tagText) ? parts.filter(part => part !== tagText).join(' · ') : [...parts, tagText].join(' · ');
        setSessionJournalNote(nextText, state.selectedDay);
      });
    });

    document.getElementById('btn-clear-journal-note')?.addEventListener('click', () => setSessionJournalNote('', state.selectedDay));
    document.getElementById('btn-export-csv')?.addEventListener('click', () => {
      exportWorkoutCsv();
    });

    document.getElementById('btn-export-stats-csv')?.addEventListener('click', () => {
      exportWorkoutCsv();
    });

    document.getElementById('nutrition-goal-select')?.addEventListener('change', e => {
      setNutritionGoal(e.target.value);
    });

    document.getElementById('btn-water-add-250')?.addEventListener('click', () => {
      addHydrationWater(250);
    });

    document.getElementById('btn-water-add-500')?.addEventListener('click', () => {
      addHydrationWater(500);
    });

    document.getElementById('btn-water-reset')?.addEventListener('click', () => {
      resetHydrationWater();
    });

    document.getElementById('btn-toggle-creatine')?.addEventListener('click', () => {
      toggleSupplementCheck('creatineTaken');
    });

    document.getElementById('btn-toggle-post-protein')?.addEventListener('click', () => {
      toggleSupplementCheck('postProteinTaken');
    });

    const btnOpenCalc = document.getElementById('btn-open-calc-dialog');
    if (btnOpenCalc) {
      btnOpenCalc.addEventListener('click', () => {
        openCalculatorDialog(60, 12);
      });
    }

    ['calc-target-kg', 'calc-bar-kg', 'calc-reps-done'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', renderCalculatorModal);
        el.addEventListener('change', renderCalculatorModal);
      }
    });

    document.getElementById('btn-save-body-metrics')?.addEventListener('click', () => {
      recordBodyMetrics();
      renderNutritionDashboard();
    });

    document.querySelectorAll('.btn-template-select').forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.dataset.template) {
          applyWorkoutTemplate(btn.dataset.template);
        }
      });
    });

    document.getElementById('btn-generate-share-card')?.addEventListener('click', () => {
      renderShareableSummaryCard();
      showCelebrationToast('🎨 Tarjeta resumen actualizada en el lienzo');
    });

    document.getElementById('btn-download-share-card')?.addEventListener('click', () => {
      downloadShareableSummaryCard();
    });

    const btnToggleAnim = document.getElementById('btn-toggle-animations');
    if (btnToggleAnim) {
      btnToggleAnim.addEventListener('click', () => {
        state.animationsPaused = !state.animationsPaused;
        saveState();
        renderAll();
      });
    }

    document.querySelectorAll('.btn-phase-step').forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.dataset.phase) setSpriteViewerPhase(btn.dataset.phase);
      });
    });

    document.querySelectorAll('.btn-speed-step').forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.dataset.speed) setSpriteViewerSpeed(btn.dataset.speed);
      });
    });

    document.getElementById('btn-start-warmup-timer')?.addEventListener('click', () => {
      startRestTimer(300, '🔥 Calentamiento Articular y Activación (5 min)');
      showCelebrationToast('🔥 Temporizador de calentamiento de 5 min iniciado');
    });

    document.getElementById('btn-complete-all-warmup')?.addEventListener('click', () => {
      completeAllWarmupSteps(state.selectedDay);
    });

    const btnLogWorkout = document.getElementById('btn-log-workout');
    if (btnLogWorkout) {
      btnLogWorkout.addEventListener('click', logCurrentWorkoutSession);
    }

    const btnException = document.getElementById('btn-open-exception');
    if (btnException) {
      btnException.addEventListener('click', openExceptionDialog);
    }

    const btnSwitchRestToday = document.getElementById('btn-switch-rest-today');
    if (btnSwitchRestToday) {
      btnSwitchRestToday.addEventListener('click', () => {
        openSwitchRestConfirmDialog();
      });
    }

    document.getElementById('btn-confirm-switch-rest')?.addEventListener('click', () => {
      closeSwitchRestConfirmDialog();
      switchRestDayToToday();
    });
    document.getElementById('btn-cancel-switch-rest')?.addEventListener('click', closeSwitchRestConfirmDialog);
    document.getElementById('btn-close-switch-rest-dialog')?.addEventListener('click', closeSwitchRestConfirmDialog);

    const exceptionRadios = document.querySelectorAll('input[name="exceptionMode"]');
    document.getElementById('swap-target-day')?.addEventListener('change', renderSwapDayPreview);
    const swapWrap = document.getElementById('swap-day-selector-wrap');
    exceptionRadios.forEach(radio => {
      radio.addEventListener('change', () => {
        if (swapWrap) {
          swapWrap.hidden = radio.value !== 'swap_with_day' || !radio.checked;
        }
        renderSwapDayPreview();
      });
    });

    const exceptionDialog = document.getElementById('exception-dialog');
    if (exceptionDialog) {
      exceptionDialog.addEventListener('close', () => {
        if (exceptionDialog.returnValue !== 'apply') return;
        const selectedMode = document.querySelector('input[name="exceptionMode"]:checked')?.value;
        if (selectedMode === 'move_to_sunday') {
          moveDayToSunday(state.selectedDay);
        } else if (selectedMode === 'shift_chain_to_sunday') {
          shiftChainToSunday(state.selectedDay);
        } else if (selectedMode === 'swap_with_day') {
          const targetDay = document.getElementById('swap-target-day')?.value || 'domingo';
          swapDays(state.selectedDay, targetDay);
        } else if (selectedMode === 'smart_merge_next' || selectedMode === 'redistribute_volume') {
          accommodateMissedDayAction(state.selectedDay, selectedMode);
        }
      });
    }

    const btnAddEx = document.getElementById('btn-add-exercise');
    document.getElementById('exercise-library-filter')?.addEventListener('input', event => renderExerciseLibraryOptions(event.target.value));
    document.getElementById('exercise-library-filter')?.addEventListener('keydown', event => { if (event.key === 'Enter') event.preventDefault(); });
    document.getElementById('exercise-library-choice')?.addEventListener('change', applyExerciseLibrarySelection);
    const libraryPreview = document.getElementById('exercise-library-preview');
    const openLibraryPreview = () => {
      const key = document.getElementById('exercise-library-choice')?.value;
      const entry = (GYM_VISUALS.EXERCISE_LIBRARY || []).find(item => item.spriteType === key);
      if (entry) openSpriteViewerDialog({ ...entry,
        loadValue: Number(document.getElementById('edit-load-value').value),
        sets: Number(document.getElementById('edit-sets').value),
        reps: Number(document.getElementById('edit-reps').value)
      });
    };
    libraryPreview?.addEventListener('click', openLibraryPreview);
    libraryPreview?.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openLibraryPreview(); }
    });
    if (btnAddEx) {
      btnAddEx.addEventListener('click', () => openExerciseDialog(null));
    }

    const exerciseDialog = document.getElementById('exercise-dialog');
    if (exerciseDialog) {
      exerciseDialog.addEventListener('close', () => {
        if (exerciseDialog.returnValue !== 'save') return;
        const idVal = document.getElementById('edit-exercise-id').value;
        const nameVal = document.getElementById('edit-exercise-name').value.trim();
        if (!nameVal) return;

        const muscleVal = document.getElementById('edit-exercise-muscle').value.trim() || 'General';
        const equipVal = document.getElementById('edit-exercise-equipment').value.trim() || 'Máquina / Polea';
        const loadTypeVal = document.getElementById('edit-load-type').value;
        const loadVal = Number(document.getElementById('edit-load-value').value) || 0;
        const setsVal = Math.max(1, Math.min(10, Number(document.getElementById('edit-sets').value) || 4));
        const repsVal = Math.max(1, Math.min(50, Number(document.getElementById('edit-reps').value) || 12));
        const restVal = Math.max(15, Number(document.getElementById('edit-rest').value) || 75);
        const setModeVal = document.getElementById('edit-set-mode')?.value || 'normal';
        const rirVal = document.getElementById('edit-rir')?.value || 'RIR 2';
        const spriteTypeVal = document.getElementById('edit-sprite-type')?.value || 'auto';
        const noteVal = document.getElementById('edit-note').value.trim();

        const day = state.schedule[state.selectedDay];
        if (idVal) {
          const existing = day.exercises.find(e => e.id === idVal);
          if (existing) {
            const prevLoad = Number(existing.loadValue) || 0;
            const sameType = existing.loadType === loadTypeVal;
            existing.name = nameVal;
            existing.muscle = muscleVal;
            existing.equipment = equipVal;
            existing.loadType = loadTypeVal;
            existing.loadValue = loadVal;
            existing.sets = setsVal;
            existing.reps = repsVal;
            existing.restSeconds = restVal;
            existing.setMode = setModeVal;
            existing.targetRir = rirVal;
            existing.spriteType = spriteTypeVal;
            existing.note = noteVal;
            existing.completedSets = Array.from(
              { length: setsVal },
              (_, idx) => Boolean(existing.completedSets && existing.completedSets[idx])
            );
            if (sameType && loadVal > prevLoad) {
              recordProgressionEntry(state.selectedDay, existing, prevLoad, loadVal);
            }
          }
        } else {
          day.exercises.push({
            id: `${state.selectedDay}-custom-${Date.now()}`,
            name: nameVal,
            muscle: muscleVal,
            equipment: equipVal,
            loadType: loadTypeVal,
            loadValue: loadVal,
            sets: setsVal,
            reps: repsVal,
            restSeconds: restVal,
            setMode: setModeVal,
            targetRir: rirVal,
            spriteType: spriteTypeVal,
            userBase: false,
            note: noteVal,
            completedSets: Array.from({ length: setsVal }, () => false)
          });
          if (state.selectedDay === 'domingo') {
            day.status = 'reprogrammed';
          }
        }
        saveState();
        renderAll();
      });
    }

    const btnDeleteEx = document.getElementById('btn-delete-exercise');
    if (btnDeleteEx && exerciseDialog) {
      btnDeleteEx.addEventListener('click', () => {
        const idVal = document.getElementById('edit-exercise-id').value;
        if (!idVal) return;
        const day = state.schedule[state.selectedDay];
        day.exercises = day.exercises.filter(e => e.id !== idVal);
        exerciseDialog.close('deleted');
        saveState();
        renderAll();
      });
    }

    const btnResetProgress = document.getElementById('btn-reset-week-progress');
    if (btnResetProgress) {
      btnResetProgress.addEventListener('click', resetWeeklySeriesProgress);
    }

    const btnRestoreSchedule = document.getElementById('btn-restore-schedule');
    if (btnRestoreSchedule) {
      btnRestoreSchedule.addEventListener('click', openRestoreDaysDialog);
    }

    document.getElementById('btn-restore-selected-days')?.addEventListener('click', () => {
      const checkedBoxes = Array.from(document.querySelectorAll('input[name="restoreDayOption"]:checked'));
      const selectedKeys = checkedBoxes.map(cb => cb.value);
      if (selectedKeys.length === 0) {
        showCelebrationToast('⚠️ Selecciona al menos un día para restaurar');
        return;
      }
      restoreSelectedDays(selectedKeys);
      closeRestoreDaysDialog();
    });
    document.getElementById('btn-restore-all-days')?.addEventListener('click', () => {
      restoreOriginalSchedule();
      closeRestoreDaysDialog();
      showCelebrationToast('🗓️ Semana completa restablecida a los valores originales');
    });
    document.getElementById('btn-cancel-restore-days')?.addEventListener('click', closeRestoreDaysDialog);
    document.getElementById('btn-close-restore-days-dialog')?.addEventListener('click', closeRestoreDaysDialog);

    // Modal de Confirmación de Mover Músculo al Día de Hoy
    document.getElementById('btn-confirm-move-muscle')?.addEventListener('click', () => {
      const recovery = evaluateMuscleRecoveryForMove(state.selectedDay);
      if (!recovery.canMove) {
        showCelebrationToast(`⛔ ${recovery.reason}`);
        return;
      }
      moveMuscleToCurrentDay(state.selectedDay);
      closeMoveMuscleDialog();
    });
    document.getElementById('btn-cancel-move-muscle')?.addEventListener('click', closeMoveMuscleDialog);
    document.getElementById('btn-close-move-muscle-dialog')?.addEventListener('click', closeMoveMuscleDialog);

    // Modal de Recuperación Dominical y Confirmación de Rutina
    document.getElementById('btn-close-sunday-recover')?.addEventListener('click', closeSundayRecoveryDialog);
    document.getElementById('btn-cancel-sunday-recover')?.addEventListener('click', closeSundayRecoveryDialog);
    document.getElementById('btn-close-sunday-confirm')?.addEventListener('click', closeSundayConfirmDialog);
    document.getElementById('btn-back-to-sunday-recover')?.addEventListener('click', () => {
      closeSundayConfirmDialog();
      openSundayRecoveryDialog();
    });
    document.getElementById('btn-confirm-apply-sunday')?.addEventListener('click', () => {
      applySundayRoutine();
    });

    // Modal de Demostración y Completado de Calentamiento Previo
    document.getElementById('btn-close-warmup-preview')?.addEventListener('click', closeWarmupPreviewDialog);
    document.getElementById('btn-cancel-warmup-preview')?.addEventListener('click', closeWarmupPreviewDialog);
    document.getElementById('btn-toggle-warmup-complete')?.addEventListener('click', () => {
      if (!activeWarmupPreviewTarget) return;
      const { step, visual, dayId } = activeWarmupPreviewTarget;
      toggleWarmupStep(dayId, step.id);

      const dayWarmupMap = (state.warmupByDay && state.warmupByDay[dayId]) || {};
      const isDone = Boolean(dayWarmupMap[step.id]);

      const statusEl = document.getElementById('warmup-preview-status');
      const btnToggle = document.getElementById('btn-toggle-warmup-complete');

      if (statusEl) {
        statusEl.textContent = isDone ? '✓ Completado' : 'Pendiente de activación';
        statusEl.className = `warmup-status-badge ${isDone ? 'is-done' : ''}`;
      }
      if (btnToggle) {
        btnToggle.textContent = isDone ? '↩️ Desmarcar Calentamiento' : '✓ Marcar Calentamiento como Completado';
        btnToggle.className = isDone ? 'btn-ghost' : 'btn-primary';
      }

      if (isDone) {
        showCelebrationToast(`🔥 ¡${visual.title} completado!`);
        setTimeout(() => closeWarmupPreviewDialog(), 600);
      }
    });

    // Botón de calentamiento en Pantalla Enfoque (#workout-focus-screen)
    document.getElementById('btn-focus-warmup-cta')?.addEventListener('click', () => {
      const day = state.schedule[state.selectedDay];
      if (!day || !GYM_VISUALS || typeof GYM_VISUALS.getWarmupProtocolForDay !== 'function') return;
      const steps = GYM_VISUALS.getWarmupProtocolForDay(day);
      if (steps.length === 0) return;

      const dayWarmupMap = (state.warmupByDay && state.warmupByDay[state.selectedDay]) || {};
      const pendingStep = steps.find(s => !dayWarmupMap[s.id]) || steps[0];
      const visual = getWarmupStepVisual(pendingStep, day);
      openWarmupPreviewDialog(pendingStep, visual, state.selectedDay);
    });

    // Botón de salir (X) del panel de perfil de usuario
    document.getElementById('btn-close-profile-dialog')?.addEventListener('click', closeProfileOnboardingDialog);

    const searchForm = document.getElementById('search-form');
    const searchInput = document.getElementById('exercise-search-input');
    const btnClearSearch = document.getElementById('btn-clear-search');
    if (searchForm) {
      searchForm.addEventListener('submit', e => e.preventDefault());
    }
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        state.searchQuery = searchInput.value;
        if (btnClearSearch) btnClearSearch.hidden = !state.searchQuery;
        renderExercisesList();
      });
    }
    if (btnClearSearch && searchInput) {
      btnClearSearch.addEventListener('click', () => {
        searchInput.value = '';
        state.searchQuery = '';
        btnClearSearch.hidden = true;
        renderExercisesList();
      });
    }

    // Cronómetro de Sesión y Flotante
    document.getElementById('btn-stopwatch-toggle')?.addEventListener('click', toggleSessionStopwatch);
    document.getElementById('btn-stopwatch-lap')?.addEventListener('click', lapSessionStopwatch);
    document.getElementById('btn-stopwatch-reset')?.addEventListener('click', resetSessionStopwatch);

    document.getElementById('btn-mode-rest')?.addEventListener('click', () => switchFloatingTimerMode('rest'));
    document.getElementById('btn-mode-stopwatch')?.addEventListener('click', () => switchFloatingTimerMode('stopwatch'));

    document.getElementById('btn-floating-stopwatch-toggle')?.addEventListener('click', toggleSessionStopwatch);
    document.getElementById('btn-floating-stopwatch-lap')?.addEventListener('click', lapSessionStopwatch);
    document.getElementById('btn-floating-stopwatch-hide')?.addEventListener('click', () => {
      const bar = document.getElementById('rest-timer-bar');
      if (bar) bar.hidden = true;
    });

    document.getElementById('btn-timer-minus')?.addEventListener('click', () => {
      restRemainingSeconds = Math.max(0, restRemainingSeconds - 15);
      updateTimerDisplay();
    });
    document.getElementById('btn-timer-plus')?.addEventListener('click', () => {
      restRemainingSeconds += 15;
      restTotalSeconds = Math.max(restTotalSeconds, restRemainingSeconds);
      updateTimerDisplay();
    });
    document.getElementById('btn-timer-skip')?.addEventListener('click', stopRestTimer);

    // Controles de la Pantalla de Entrenamiento Activo (#workout-focus-screen) y Navegación Inferior
    document.getElementById('btn-start-day-workout')?.addEventListener('click', () => {
      const currentRealDay = detectDefaultDay();
      if (state.selectedDay !== currentRealDay) {
        openMoveMuscleDialog(state.selectedDay);
        return;
      }

      if (isDayCompleted(state.selectedDay)) {
        const sessionRecord = (state.history || []).find(h => h.dayId === state.selectedDay) || (state.history && state.history[0]);
        const projection = calculateNextWorkoutProjection(state.selectedDay);
        openWorkoutResultsDialog(sessionRecord, projection);
        return;
      }

      const dayHasExercises = (state.schedule[state.selectedDay]?.exercises?.length > 0);
      if (!dayHasExercises) {
        if (state.selectedDay === 'domingo') {
          openSundayRecoveryDialog();
        }
        return;
      }

      openConfirmStartWorkoutDialog(state.selectedDay, null);
    });
    document.getElementById('btn-header-start-day')?.addEventListener('click', () => {
      const currentRealDay = detectDefaultDay();
      if (state.selectedDay !== currentRealDay) {
        openMoveMuscleDialog(state.selectedDay);
        return;
      }

      if (isDayCompleted(state.selectedDay)) {
        const sessionRecord = (state.history || []).find(h => h.dayId === state.selectedDay) || (state.history && state.history[0]);
        const projection = calculateNextWorkoutProjection(state.selectedDay);
        openWorkoutResultsDialog(sessionRecord, projection);
        return;
      }

      const dayHasExercises = (state.schedule[state.selectedDay]?.exercises?.length > 0);
      if (!dayHasExercises) {
        if (state.selectedDay === 'domingo') {
          openSundayRecoveryDialog();
        }
        return;
      }

      openConfirmStartWorkoutDialog(state.selectedDay, null);
    });
    document.getElementById('btn-confirm-start-proceed')?.addEventListener('click', () => {
      const launch = pendingWorkoutLaunch;
      closeConfirmStartWorkoutDialog();
      if (launch) {
        startDayWorkoutSession(launch.dayId, launch.exerciseIndex);
      } else {
        startDayWorkoutSession(state.selectedDay, null);
      }
    });
    document.getElementById('btn-confirm-start-cancel')?.addEventListener('click', () => {
      closeConfirmStartWorkoutDialog();
    });
    document.getElementById('btn-close-confirm-start')?.addEventListener('click', () => {
      closeConfirmStartWorkoutDialog();
    });
    document.getElementById('btn-exit-workout-screen')?.addEventListener('click', () => {
      exitWorkoutScreen();
    });
    document.getElementById('btn-prev-focus-warmup')?.addEventListener('click', () => {
      prevWarmupStep();
    });
    document.getElementById('btn-finish-focus-warmup')?.addEventListener('click', () => {
      advanceWarmupStepOrFinish();
    });
    document.getElementById('btn-focus-clock-toggle')?.addEventListener('click', () => {
      toggleSessionStopwatch();
    });
    document.getElementById('btn-focus-prev-ex')?.addEventListener('click', () => {
      selectFocusExercise((state.activeExerciseIndex || 0) - 1);
    });
    document.getElementById('btn-focus-next-ex')?.addEventListener('click', () => {
      selectFocusExercise((state.activeExerciseIndex || 0) + 1);
    });

    document.getElementById('focus-sprite-stage')?.addEventListener('click', () => {
      const ex = getActiveFocusExercise();
      if (ex) openSpriteViewerDialog(ex);
    });
    document.getElementById('btn-focus-load-minus')?.addEventListener('click', () => {
      const ex = getActiveFocusExercise();
      if (ex) adjustExerciseLoad(state.selectedDay, ex.id, -1);
    });
    document.getElementById('btn-focus-load-plus')?.addEventListener('click', () => {
      const ex = getActiveFocusExercise();
      if (ex) adjustExerciseLoad(state.selectedDay, ex.id, 1);
    });
    document.getElementById('btn-focus-load-unit')?.addEventListener('click', () => {
      const ex = getActiveFocusExercise();
      if (ex) toggleExerciseLoadUnit(state.selectedDay, ex.id);
    });

    // Botón de Acción Principal de Serie (Módulo Ultra-Compacto de Serie Actual)
    document.getElementById('btn-focus-action-set')?.addEventListener('click', () => {
      const ex = getActiveFocusExercise();
      if (!ex) return;

      const totalSets = Number(ex.sets) || 4;
      const doneCount = (ex.completedSets || []).filter(Boolean).length;
      if (doneCount === totalSets) {
        const dayEx = state.schedule[state.selectedDay]?.exercises || [];
        if (dayEx.length > 0 && dayEx.every(isExerciseCompleted)) {
          finishWorkoutSession();
        } else {
          advanceFromCompletedExercise();
        }
        return;
      }

      // Si estaba en descanso activo, el usuario le da para iniciar la siguiente serie
      if (restTimerInterval) {
        stopRestTimer();
        const currentEx = getActiveFocusExercise();
        if (currentEx && isExerciseCompleted(currentEx)) {
          advanceFromCompletedExercise();
        } else {
          renderWorkoutFocusScreen();
          const activeIdx = (ex.completedSets || []).findIndex(done => !done);
          const repsCount = getExerciseSetReps(ex, activeIdx !== -1 ? activeIdx : 0);
          showCelebrationToast(`💪 ¡Comenzando Serie ${(activeIdx !== -1 ? activeIdx : 0) + 1}! Objetivo: ${repsCount} repeticiones.`);
        }
        return;
      }

      // Completar la serie activa actual e iniciar descanso automáticamente
      const activeIdx = (ex.completedSets || []).findIndex(done => !done);
      if (activeIdx !== -1) {
        toggleSetCompletion(state.selectedDay, ex.id, activeIdx);
      }
    });

    document.getElementById('btn-focus-rest-start')?.addEventListener('click', () => {
      // Si está en descanso activo (o descanso finalizado), termina el descanso, oculta el panel de descanso y muestra la serie en curso actualizada
      if (restTimerInterval || restRemainingSeconds === 0) {
        stopRestTimer();
        const currentEx = getActiveFocusExercise();
        if (currentEx && isExerciseCompleted(currentEx)) {
          advanceFromCompletedExercise();
        } else {
          renderWorkoutFocusScreen();
          const ex = getActiveFocusExercise();
          const nextIdx = ex?.completedSets ? ex.completedSets.findIndex(d => !d) : 0;
          if (ex && nextIdx !== -1) {
            const nextReps = getExerciseSetReps(ex, nextIdx);
            showCelebrationToast(`💪 ¡Comenzando Serie ${nextIdx + 1}! Objetivo: ${nextReps} repeticiones.`);
          }
        }
      } else {
        const ex = getActiveFocusExercise();
        startRestTimer(ex?.restSeconds || 75, ex ? `${ex.name} (Descanso)` : 'Descanso entre series');
      }
    });
    document.getElementById('btn-focus-rest-minus')?.addEventListener('click', () => {
      restRemainingSeconds = Math.max(0, restRemainingSeconds - 15);
      updateTimerDisplay();
    });
    document.getElementById('btn-focus-rest-plus')?.addEventListener('click', () => {
      restRemainingSeconds += 15;
      restTotalSeconds = Math.max(restTotalSeconds, restRemainingSeconds);
      updateTimerDisplay();
    });
    document.getElementById('btn-focus-rest-skip')?.addEventListener('click', () => {
      stopRestTimer();
      const currentEx = getActiveFocusExercise();
      if (currentEx && isExerciseCompleted(currentEx)) {
        advanceFromCompletedExercise();
      } else {
        renderWorkoutFocusScreen();
        const ex = getActiveFocusExercise();
        const nextIdx = ex?.completedSets ? ex.completedSets.findIndex(d => !d) : 0;
        if (ex && nextIdx !== -1) {
          const nextReps = getExerciseSetReps(ex, nextIdx);
          showCelebrationToast(`⚡ Descanso terminado. Serie ${nextIdx + 1}: ${nextReps} repeticiones.`);
        }
      }
    });

    document.getElementById('btn-focus-swap-alt')?.addEventListener('click', () => {
      const ex = getActiveFocusExercise();
      if (!ex) return;
      openExerciseSwapModal(state.selectedDay, ex.id);
    });
    document.getElementById('btn-focus-set-mode')?.addEventListener('click', () => {
      const ex = getActiveFocusExercise();
      if (ex) openSetModeModal(state.selectedDay, ex.id);
    });
    document.getElementById('btn-focus-rir')?.addEventListener('click', () => {
      const ex = getActiveFocusExercise();
      if (ex) openRirModal(state.selectedDay, ex.id);
    });
    document.getElementById('btn-focus-calc')?.addEventListener('click', () => {
      const ex = getActiveFocusExercise();
      if (ex) {
        const effKg = GYM_VISUALS && typeof GYM_VISUALS.resolveEffectiveLoadKg === 'function'
          ? GYM_VISUALS.resolveEffectiveLoadKg(ex)
          : Number(ex.loadValue) || 20;
        openCalculatorDialog(effKg, ex.reps || 12);
      }
    });
    document.getElementById('btn-focus-tut')?.addEventListener('click', () => {
      const ex = getActiveFocusExercise();
      if (!ex) return;
      if (tutState.activeExerciseId === ex.id) {
        stopTutStopwatch();
        renderWorkoutFocusScreen();
      } else {
        openTutModal(state.selectedDay, ex.id);
      }
    });
    document.getElementById('btn-focus-edit')?.addEventListener('click', () => {
      const ex = getActiveFocusExercise();
      if (ex) openExerciseDialog(ex);
    });
    document.getElementById('btn-focus-finish-workout')?.addEventListener('click', () => {
      finishWorkoutSession();
    });
    document.getElementById('btn-focus-truncate-workout')?.addEventListener('click', () => {
      openWorkoutTruncateDialog();
    });
    document.getElementById('btn-focus-truncate-top')?.addEventListener('click', () => {
      openWorkoutTruncateDialog();
    });
    document.getElementById('btn-close-truncate-dialog')?.addEventListener('click', () => {
      closeWorkoutTruncateDialog();
    });
    document.getElementById('btn-truncate-cancel')?.addEventListener('click', () => {
      closeWorkoutTruncateDialog();
    });
    document.getElementById('btn-truncate-save-exit')?.addEventListener('click', () => {
      truncateWorkoutSession(true);
    });
    document.getElementById('btn-truncate-discard-exit')?.addEventListener('click', () => {
      truncateWorkoutSession(false);
    });
    document.getElementById('btn-focus-skip-exercise')?.addEventListener('click', () => {
      skipCurrentFocusExercise();
    });
    document.getElementById('btn-focus-help')?.addEventListener('click', () => {
      toggleFocusHelpPanel();
    });

    document.getElementById('btn-results-apply-progression')?.addEventListener('click', () => {
      applyNextDayProgression();
    });
    document.getElementById('btn-results-view-stats')?.addEventListener('click', () => {
      closeWorkoutResultsDialog();
      exitWorkoutScreen();
      switchAppScreen('stats');
    });
    document.getElementById('btn-results-close-plan')?.addEventListener('click', () => {
      closeWorkoutResultsDialog();
      exitWorkoutScreen();
    });
    document.getElementById('btn-close-results-top')?.addEventListener('click', () => {
      closeWorkoutResultsDialog();
      exitWorkoutScreen();
    });

    // Pestañas y Navegación Anterior/Siguiente en Diálogo de Resultados
    document.getElementById('tab-btn-metrics')?.addEventListener('click', () => setResultsTab(0));
    document.getElementById('tab-btn-recovery')?.addEventListener('click', () => setResultsTab(1));
    document.getElementById('tab-btn-overload')?.addEventListener('click', () => setResultsTab(2));
    document.getElementById('btn-results-next-1')?.addEventListener('click', () => setResultsTab(1));
    document.getElementById('btn-results-prev-2')?.addEventListener('click', () => setResultsTab(0));
    document.getElementById('btn-results-next-2')?.addEventListener('click', () => setResultsTab(2));
    document.getElementById('btn-results-prev-3')?.addEventListener('click', () => setResultsTab(1));

    // Fallback de Light Dismiss para navegadores sin closedby nativo
    ['workout-confirm-start-dialog', 'workout-truncate-dialog', 'workout-results-dialog', 'restore-days-dialog', 'move-muscle-confirm-dialog', 'switch-rest-confirm-dialog', 'sunday-recovery-dialog', 'sunday-confirm-dialog', 'warmup-preview-dialog'].forEach(dlgId => {
      const dlg = document.getElementById(dlgId);
      if (dlg && typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
        dlg.addEventListener('click', event => {
          if (event.target !== dlg) return;
          const rect = dlg.getBoundingClientRect();
          const isInside = (
            rect.top <= event.clientY &&
            event.clientY <= rect.top + rect.height &&
            rect.left <= event.clientX &&
            event.clientX <= rect.left + rect.width
          );
          if (!isInside && typeof dlg.close === 'function') {
            dlg.close();
          }
        });
      }
    });

    document.querySelectorAll('#bottom-app-nav .bottom-nav-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.navScreen;
        if (target) {
          switchAppScreen(target);
        }
      });
    });

    // Cerrar menús desplegables de cabecera/día al tocar fuera
    document.addEventListener('click', e => {
      const headerMenu = document.getElementById('header-tools-menu');
      if (headerMenu && headerMenu.open && !headerMenu.contains(e.target)) {
        headerMenu.open = false;
      }
      const dayMenu = document.getElementById('day-secondary-menu');
      if (dayMenu && dayMenu.open && !dayMenu.contains(e.target)) {
        dayMenu.open = false;
      }
    });

    document.getElementById('btn-export-json')?.addEventListener('click', () => {
      const dataStr = JSON.stringify(state, null, 2);
      if (exportNativeFile(dataStr, 'rendo-fit-backup.json', 'application/json')) return;
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'rendo-fit-backup.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    });

    const importTrigger = document.getElementById('btn-import-json-trigger');
    const importInput = document.getElementById('input-import-json');
    if (importTrigger && importInput) {
      importTrigger.addEventListener('click', () => importInput.click());
      importInput.addEventListener('change', e => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
          showCelebrationToast('La copia supera el tamaño máximo de 5 MB. Tus datos se conservan.');
          importInput.value = '';
          return;
        }
        const reader = new FileReader();
        reader.onload = ev => {
          try {
            importBackupState(JSON.parse(String(ev.target?.result || '')));
            showCelebrationToast('Copia importada correctamente.');
          } catch (_) {
            showCelebrationToast('No se pudo importar la copia. Revisa el archivo; tus datos anteriores se conservan.');
          } finally {
            importInput.value = '';
          }
        };
        reader.onerror = () => {
          importInput.value = '';
          showCelebrationToast('No se pudo leer el archivo. Tus datos se conservan.');
        };
        reader.readAsText(file);
      });
    }

    // Listeners del Onboarding & Perfil Biométrico Dinámico
    const btnHeaderProfile = document.getElementById('btn-header-profile');
    if (btnHeaderProfile) {
      btnHeaderProfile.addEventListener('click', () => openProfileOnboardingDialog(false));
    }
    const btnReconfigProfile = document.getElementById('btn-reconfigure-profile');
    if (btnReconfigProfile) {
      btnReconfigProfile.addEventListener('click', () => openProfileOnboardingDialog(false));
    }
    const btnResetProfile = document.getElementById('btn-reset-profile-default');
    if (btnResetProfile) {
      btnResetProfile.addEventListener('click', () => {
        if (typeof confirm !== 'function' || confirm('¿Restablecer el entrenamiento a la rutina original base?')) {
          restoreOriginalSchedule();
          showCelebrationToast('🔄 Rutina restablecida a los valores originales');
        }
      });
    }
    const btnCancelProfile = document.getElementById('btn-cancel-profile');
    if (btnCancelProfile) {
      btnCancelProfile.addEventListener('click', () => {
        closeProfileOnboardingDialog();
      });
    }
    document.getElementById('profile-onboarding-dialog')?.addEventListener('cancel', event => {
      if (!hasUsername()) event.preventDefault();
    });
    const profileForm = document.getElementById('profile-form');
    if (profileForm) {
      profileForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const usernameInput = document.getElementById('profile-name-input');
        const username = normalizeUsername(usernameInput?.value);
        if (username.length < 2 || username.length > 30) {
          usernameInput?.setCustomValidity('Escribe un nombre de usuario de 2 a 30 caracteres.');
          usernameInput?.reportValidity(); return;
        }
        const profileData = {
          name: document.getElementById('profile-name-input')?.value,
          gender: document.getElementById('profile-gender-select')?.value,
          age: document.getElementById('profile-age-input')?.value,
          weightKg: document.getElementById('profile-weight-input')?.value,
          heightCm: document.getElementById('profile-height-input')?.value,
          fitnessLevel: document.getElementById('profile-level-select')?.value,
          primaryGoal: document.getElementById('profile-goal-select')?.value,
          daysPerWeek: document.getElementById('profile-days-select')?.value,
          limitations: document.getElementById('profile-conditions-select')?.value
            || document.getElementById('profile-limitations-select')?.value,
          physicalCondition: document.getElementById('profile-conditions-select')?.value
            || document.getElementById('profile-limitations-select')?.value
        };
        saveUserProfile(profileData);
        document.getElementById('profile-onboarding-dialog')?.close();
      });
      profileForm.addEventListener('input', () => { document.getElementById('profile-name-input')?.setCustomValidity(''); updateProfilePreviewFromInputs(); });
      profileForm.addEventListener('change', updateProfilePreviewFromInputs);
    }

    // Modal de Sustitución por Máquina Ocupada
    const closeSwapDialog = () => {
      const dlg = document.getElementById('exercise-swap-dialog');
      if (dlg) {
        if (typeof dlg.close === 'function') dlg.close();
        else dlg.hidden = true;
      }
    };

    const btnCloseSwap = document.getElementById('btn-close-swap-dialog');
    if (btnCloseSwap) {
      btnCloseSwap.addEventListener('click', closeSwapDialog);
    }
    const btnRestoreSwap = document.getElementById('btn-restore-swap-original');
    if (btnRestoreSwap) {
      btnRestoreSwap.addEventListener('click', () => {
        if (currentSwapTarget.dayId && currentSwapTarget.exerciseId) {
          swapExerciseAlternative(currentSwapTarget.dayId, currentSwapTarget.exerciseId, null);
          closeSwapDialog();
        }
      });
    }

    // Modal de Técnica de Serie y Descanso
    const btnCloseSetMode = document.getElementById('btn-close-setmode-dialog');
    if (btnCloseSetMode) {
      btnCloseSetMode.addEventListener('click', closeSetModeModal);
    }
    const btnCancelSetMode = document.getElementById('btn-setmode-close');
    if (btnCancelSetMode) {
      btnCancelSetMode.addEventListener('click', closeSetModeModal);
    }
    const btnProceedSetMode = document.getElementById('btn-setmode-proceed');
    if (btnProceedSetMode) {
      btnProceedSetMode.addEventListener('click', () => {
        if (currentSetModeTarget.dayId && currentSetModeTarget.exerciseId && currentSetModeTarget.selectedMode) {
          applyExerciseSetMode(
            currentSetModeTarget.dayId,
            currentSetModeTarget.exerciseId,
            currentSetModeTarget.selectedMode
          );
        }
        closeSetModeModal();
      });
    }

    // Modal de RIR
    const btnCloseRir = document.getElementById('btn-close-rir-dialog');
    if (btnCloseRir) btnCloseRir.addEventListener('click', closeRirModal);
    const btnCancelRir = document.getElementById('btn-rir-close');
    if (btnCancelRir) btnCancelRir.addEventListener('click', closeRirModal);
    const btnProceedRir = document.getElementById('btn-rir-proceed');
    if (btnProceedRir) {
      btnProceedRir.addEventListener('click', () => {
        if (currentRirTarget.dayId && currentRirTarget.exerciseId && currentRirTarget.selectedRir) {
          applyExerciseRir(currentRirTarget.dayId, currentRirTarget.exerciseId, currentRirTarget.selectedRir);
        }
        closeRirModal();
      });
    }

    // Modal de TUT
    const btnCloseTut = document.getElementById('btn-close-tut-dialog');
    if (btnCloseTut) btnCloseTut.addEventListener('click', closeTutModal);
    const btnCancelTut = document.getElementById('btn-tut-close');
    if (btnCancelTut) btnCancelTut.addEventListener('click', closeTutModal);
    const btnProceedTut = document.getElementById('btn-tut-proceed');
    if (btnProceedTut) {
      btnProceedTut.addEventListener('click', () => {
        if (currentTutTarget.dayId && currentTutTarget.exerciseId) {
          startTutStopwatch(currentTutTarget.dayId, currentTutTarget.exerciseId);
          if (state.activeScreen === 'workout') {
            renderWorkoutFocusScreen();
          }
        }
        closeTutModal();
      });
    }

    // Navegación del Menú Principal v2.0
    document.getElementById('btn-home-start-workout')?.addEventListener('click', () => {
      switchAppScreen('plan');
    });
    document.getElementById('btn-home-stats')?.addEventListener('click', () => {
      switchAppScreen('stats');
    });
    document.getElementById('btn-home-hub')?.addEventListener('click', () => {
      switchAppScreen('hub');
    });
    document.getElementById('btn-home-profile')?.addEventListener('click', () => {
      switchAppScreen('profile');
    });

    // Clicks en Avatares (Superior Izquierda) y Trofeos (Superior Derecha)
    document.getElementById('header-user-avatar-badge')?.addEventListener('click', () => {
      switchAppScreen('profile');
    });
    document.getElementById('home-user-avatar-badge')?.addEventListener('click', () => {
      switchAppScreen('profile');
    });
    document.getElementById('header-brand-title')?.addEventListener('click', () => {
      switchAppScreen('home');
    });
    document.getElementById('header-trophy-progression-badge')?.addEventListener('click', () => {
      openTrophyCabinetDialog();
    });
    document.getElementById('home-trophy-badge')?.addEventListener('click', () => {
      openTrophyCabinetDialog();
    });

    // Botones de Retorno al Menú Principal en cada ventana
    ['btn-plan-back-home', 'btn-stats-back-home', 'btn-hub-back-home', 'btn-profile-back-home'].forEach(id => {
      document.getElementById(id)?.addEventListener('click', () => {
        switchAppScreen('home');
      });
    });

    // Pantalla de Perfil
    document.getElementById('btn-edit-profile-screen')?.addEventListener('click', () => {
      openProfileOnboardingDialog(false);
    });
    document.getElementById('btn-reset-profile-screen')?.addEventListener('click', () => {
      if (typeof confirm !== 'function' || confirm('¿Restablecer el entrenamiento a la rutina original base?')) {
        restoreOriginalSchedule();
        showCelebrationToast('🔄 Rutina restablecida a los valores originales');
      }
    });

    // Modales de Trofeos
    document.getElementById('btn-close-trophy-celebration')?.addEventListener('click', closeTrophyCelebrationDialog);
    document.getElementById('btn-close-trophy-cabinet')?.addEventListener('click', closeTrophyCabinetDialog);

    // Resetear preview de evolución de avatar
    document.getElementById('btn-reset-avatar-preview')?.addEventListener('click', () => {
      selectedPreviewAvatarStage = null;
      renderUserProfileScreen();
    });
  }

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    const isLocalHost = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    window.addEventListener('load', () => {
      if (isLocalHost) {
        navigator.serviceWorker.getRegistrations().then(regs => {
          const ownScript = new URL('./sw.js', location.href).href;
          const ownScope = new URL('./', location.href).href;
          regs.filter(reg => reg.scope === ownScope &&
            [reg.active, reg.waiting, reg.installing].some(worker => worker?.scriptURL === ownScript))
            .forEach(reg => reg.unregister().catch(() => {}));
        }).catch(() => {});
        if (typeof caches !== 'undefined' && caches.keys) {
          caches.keys().then(keys => keys.filter(key => /^(rendo-fit-|gym-rutinas-)/.test(key))
            .forEach(key => caches.delete(key).catch(() => {}))).catch(() => {});
        }
      } else {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      }
    });
  }

  window.GymApp = {
    handleNativeBackButton,
    getState: () => state,
    importBackupState,
    selectDay: dayId => {
      if (DAYS_ORDER.includes(dayId)) {
        state.selectedDay = dayId;
        state.activeExerciseIndex = 0;
        saveState();
        renderAll();
      }
    },
    moveDayToSunday,
    shiftChainToSunday,
    swapDays,
    evaluateDaySwap,
    restoreOriginalSchedule,
    formatLoadBadge,
    toggleExerciseLoadUnit,
    adjustExerciseLoad,
    toggleSetCompletion,
    logCurrentWorkoutSession,
    showCelebrationToast,
    // Navegación Inteligente de Ejercicios Concluidos
    isExerciseCompleted,
    findNextPendingExerciseIndex,
    advanceFromCompletedExercise,
    // Modos de Serie y Técnicas
    openSetModeModal,
    closeSetModeModal,
    applyExerciseSetMode,
    cycleExerciseSetMode,
    // Modales de RIR y TUT
    openRirModal,
    closeRirModal,
    applyExerciseRir,
    cycleExerciseRir,
    openTutModal,
    closeTutModal,
    // Cronómetro & TUT APIs
    startSessionStopwatch,
    pauseSessionStopwatch,
    toggleSessionStopwatch,
    resetSessionStopwatch,
    lapSessionStopwatch,
    getStopwatchElapsedMs,
    startTutStopwatch,
    stopTutStopwatch,
    switchFloatingTimerMode,
    startRestTimer,
    stopRestTimer,
    // APIs Pro v1.4 (Visor Técnico 3 Fases, Calentamiento, Sobrecarga Progresiva y WakeLock)
    openSpriteViewerDialog,
    setSpriteViewerPhase,
    setSpriteViewerSpeed,
    toggleWarmupStep,
    completeAllWarmupSteps,
    toggleWakeLock,
    // APIs Élite v1.5 (Calculadora Discos/1RM, Medidas Corporales, Modos Serie/RIR, Coach Voz/Cadencia y Plantillas/PNG)
    openCalculatorDialog,
    renderCalculatorModal,
    recordBodyMetrics,
    cycleExerciseSetMode,
    cycleExerciseRir,
    toggleVoiceCoach,
    getCadencePhaseForSecond,
    applyWorkoutTemplate,
    renderShareableSummaryCard,
    downloadShareableSummaryCard,
    // APIs Master v1.6 (Nutrición/Hidratación, Sustitución Máquina Ocupada, Modo Descarga Deload y Gamificación)
    swapExerciseAlternative,
    openExerciseSwapModal,
    toggleDeloadMode,
    setNutritionGoal,
    addHydrationWater,
    resetHydrationWater,
    toggleSupplementCheck,
    renderNutritionDashboard,
    renderGamificationDashboard,
    // APIs Legend v1.7 (Semáforo Recuperación/Readiness, Doble Progresión 1-Toque y Bitácora + Exportación Excel CSV)
    updateReadinessMetrics,
    renderRecoveryAndReadinessDashboard,
    getSmartProgressionSuggestions,
    applySmartProgressionSuggestion,
    setSessionJournalNote,
    updateHistorySessionNote,
    exportWorkoutCsv,
    // APIs Focus UI v1.8 (Navegación Multi-Pantalla, Modo Entrenamiento Activo por Ejercicio y Menús Agrupados)
    switchAppScreen,
    startDayWorkoutSession,
    openConfirmStartWorkoutDialog,
    closeConfirmStartWorkoutDialog,
    exitWorkoutScreen,
    selectFocusExercise,
    renderWorkoutFocusScreen,
    // APIs Workout Session Focus & Results v1.9.8
    openWorkoutTruncateDialog,
    closeWorkoutTruncateDialog,
    truncateWorkoutSession,
    finishWorkoutSession,
    calculateNextWorkoutProjection,
    openWorkoutResultsDialog,
    closeWorkoutResultsDialog,
    setResultsTab,
    isDayCompleted,
    applyNextDayProgression,
    skipCurrentFocusExercise,
    // APIs Dynamic Onboarding & Personalized Training v1.9
    getUserProfile,
    saveUserProfile,
    openProfileOnboardingDialog,
    closeProfileOnboardingDialog,
    renderUserProfileSummary,
    accommodateMissedDayAction,
    // APIs Restauración Selectiva y Mover Músculo al Día Actual
    detectDefaultDay,
    openRestoreDaysDialog,
    closeRestoreDaysDialog,
    restoreSelectedDays,
    openMoveMuscleDialog,
    closeMoveMuscleDialog,
    moveMuscleToCurrentDay,
    evaluateMuscleRecoveryForMove,
    // APIs Gestión y Recálculo Dominical con Control Biomecánico
    calculateSundayRecoveryOptions,
    openSundayRecoveryDialog,
    closeSundayRecoveryDialog,
    openSundayConfirmDialog,
    closeSundayConfirmDialog,
    applySundayRoutine,
    // APIs Calentamiento Articular con Ilustraciones y Demostración
    openWarmupPreviewDialog,
    closeWarmupPreviewDialog,
    getWarmupStepVisual,
    renderFocusWarmupContent,
    finishWorkoutWarmupAndUnlock,
    // APIs Collapsibles Suaves e Iconos
    initSmoothCollapsibles,
    // APIs Dynamic Series & Reps v1.9.1
    cycleExerciseReps,
    adjustExerciseSeriesCount,
    getExerciseSetReps,
    formatExerciseRepsSummary,
    // APIs Días de Descanso Estrictos, Recálculo y Animación Fluida
    switchRestDayToToday,
    openSwitchRestConfirmDialog,
    closeSwitchRestConfirmDialog,
    recalculateWeeklySchedule,
    rebalanceWeeklyScheduleEngine,
    getCanonicalWeeklyRoutines,
    enforceRestDaysCount,
    playScheduleRecalcAnimation,
    // APIs Menú Principal, Avatar de Género y Progresión de Trofeos v2.0
    TROPHY_TIERS,
    getDaysPerMonthForUser,
    getTotalCompletedWorkoutsCount,
    getTrophyProgressionStatus,
    checkAndTriggerTrophyUnlock,
    openTrophyCelebrationDialog,
    closeTrophyCelebrationDialog,
    openTrophyCabinetDialog,
    closeTrophyCabinetDialog,
    renderUserAvatarAndTrophies,
    renderHomeDashboard,
    renderUserProfileScreen,
    // APIs Evolución Estética de Avatar en Arte 9-Bits
    AVATAR_STAGES,
    getUserAvatarProgressionStatus,
    setPreviewAvatarStage: (stageIndex) => {
      selectedPreviewAvatarStage = stageIndex;
      renderUserProfileScreen();
    },
    setSimulatedDay: (dayId) => { simulatedDay = dayId; },
    // APIs Terapia Articular y Rehabilitación Podal / Biomecánica
    THERAPEUTIC_CONDITIONS,
    getTherapeuticConditions,
    applyTherapyWarmupAction,
    setPhysicalCondition,
    renderCorrectiveTherapyPanel,
    renderTherapeuticRehabHub
  };

  bindEvents();
  renderAll();

  if (typeof window !== 'undefined' && !window.__TEST_MODE__ && (!state.userProfile?.configured || !hasUsername())) {
    Promise.resolve(window.RendoIntroReady).then(() => {
      openProfileOnboardingDialog(true);
    });
  }
})();
