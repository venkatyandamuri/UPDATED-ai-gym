import { ICONS } from './icons.js';
import {
  loadInitialState,
  getState,
  subscribe,
  resetAllState,
  getAISettings,
  saveAISettings,
  getAveragePerformanceScore
} from './state.js';
import { renderOverview } from './modules/overview.js';
import { renderTrainer } from './modules/trainer.js';
import { renderDietician } from './modules/dietician.js';
import { renderIoT } from './modules/iot.js';
import { renderHabits } from './modules/habits.js';
import { renderBuddy } from './modules/buddy.js';
import { renderAnalyzer } from './modules/analyzer.js';
import { renderRecommender } from './modules/recommender.js';

const ROUTES = [
  { id: 'overview', label: 'Overview Dashboard', subtitle: 'Unified AI personal trainer, dietician, IoT telemetry & behavioral insights', icon: ICONS.dashboard, render: renderOverview },
  { id: 'trainer', label: '1. AI Gym Trainer', subtitle: 'Computer vision posture analysis, rep counting & live form cues', icon: ICONS.trainer, render: renderTrainer },
  { id: 'dietician', label: '2. AI Dietician Coach', subtitle: 'BMI & macro targets, meal plans, grocery lists & nutrition NLP', icon: ICONS.diet, render: renderDietician },
  { id: 'iot', label: '3. Smart Gym (IoT)', subtitle: 'MQTT equipment telemetry, AI auto-resistance & optimal rest timer', icon: ICONS.iot, render: renderIoT },
  { id: 'habits', label: '4. AI Habit Tracker', subtitle: 'Behavioral skip-risk prediction, dynamic schedules & nudges', icon: ICONS.habits, render: renderHabits },
  { id: 'buddy', label: '5. Virtual Gym Buddy', subtitle: 'Sentiment-aware conversational AI companion for motivation', icon: ICONS.buddy, render: renderBuddy },
  { id: 'analyzer', label: '6. Pose Analyzer', subtitle: 'Motion efficiency scoring & weekly progress report', icon: ICONS.analyzer, render: renderAnalyzer },
  { id: 'recommender', label: '7. Gym Recommender', subtitle: 'Nearby smart gyms, tailored workout programs & fitness challenges', icon: ICONS.recommender, render: renderRecommender }
];

let activeRoute = 'overview';
let currentCleanup = null;

function toast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const colors = {
    success: 'bg-emerald-600 text-white border-emerald-400/50',
    warning: 'bg-amber-600 text-white border-amber-400/50',
    info: 'bg-slate-800 text-slate-100 border-slate-600'
  };
  const el = document.createElement('div');
  el.className = `pointer-events-auto px-4 py-2.5 rounded-xl border text-xs font-semibold shadow-xl transition-all ${colors[type] || colors.info}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 250);
  }, 3200);
}

function renderSidebar() {
  const nav = document.getElementById('sidebar-nav');
  nav.innerHTML = ROUTES.map(r => {
    const active = r.id === activeRoute;
    return `
      <button data-route="${r.id}" class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium border transition ${active ? 'nav-item-active' : 'border-transparent text-slate-400 hover:text-white hover:bg-slate-800/60'}">
        <span class="${active ? 'text-blue-400' : 'text-slate-400'}">${r.icon}</span>
        <span class="truncate">${r.label}</span>
      </button>
    `;
  }).join('');

  nav.querySelectorAll('[data-route]').forEach(btn => {
    btn.addEventListener('click', () => {
      navigate(btn.dataset.route);
      closeMobileDrawer();
    });
  });
}

function updateTopAndUserCards() {
  const state = getState();
  const perf = getAveragePerformanceScore(state.workoutSessions);
  const perfEl = document.getElementById('topbar-perf-score');
  if (perfEl) perfEl.textContent = perf;

  const userCard = document.getElementById('sidebar-user-card');
  if (userCard) {
    userCard.innerHTML = `
      <div class="flex items-center gap-2.5 min-w-0">
        <div class="w-8 h-8 rounded-full bg-blue-600/30 border border-blue-500/40 flex items-center justify-center text-xs font-bold text-blue-300 shrink-0">
          ${(state.profile.name || 'A')[0].toUpperCase()}
        </div>
        <div class="min-w-0">
          <div class="text-xs font-bold text-white truncate">${state.profile.name}</div>
          <div class="text-[11px] text-slate-400 truncate">${state.profile.weightKg}kg · ${state.profile.goal.replace('_', ' ')}</div>
        </div>
      </div>
      <span class="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-semibold">Pro</span>
    `;
  }
}

function navigate(routeId) {
  const route = ROUTES.find(r => r.id === routeId) || ROUTES[0];
  activeRoute = route.id;

  if (typeof currentCleanup === 'function') {
    try { currentCleanup(); } catch { /* ignore */ }
    currentCleanup = null;
  }

  document.getElementById('page-title').textContent = route.label;
  document.getElementById('page-subtitle').textContent = route.subtitle;
  renderSidebar();

  const main = document.getElementById('main-content');
  const cleanup = route.render(main, { navigate, toast });
  if (typeof cleanup === 'function') currentCleanup = cleanup;
}

function toggleTheme() {
  const html = document.documentElement;
  const isDark = html.classList.contains('dark');
  html.classList.toggle('dark', !isDark);
  html.classList.toggle('light', isDark);
  const icon = isDark ? ICONS.moon : ICONS.sun;
  document.getElementById('theme-toggle-btn').innerHTML = icon;
  document.getElementById('mobile-theme-btn').innerHTML = icon;
}

function closeMobileDrawer() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('mobile-drawer-overlay');
  sidebar.classList.add('hidden');
  sidebar.classList.remove('fixed', 'inset-y-0', 'left-0', 'flex', 'w-72');
  overlay.classList.add('hidden');
}

function openMobileDrawer() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('mobile-drawer-overlay');
  sidebar.classList.remove('hidden');
  sidebar.classList.add('fixed', 'inset-y-0', 'left-0', 'flex', 'w-72');
  overlay.classList.remove('hidden');
}

function initSettingsModal() {
  const modal = document.getElementById('settings-modal');
  const openBtn = document.getElementById('open-settings-btn');
  const closeBtn = document.getElementById('close-settings-btn');
  const providerSel = document.getElementById('llm-provider-select');
  const keyInput = document.getElementById('llm-api-key-input');

  openBtn.addEventListener('click', () => {
    const cfg = getAISettings();
    providerSel.value = cfg.provider || 'gemini';
    keyInput.value = cfg.apiKey || '';
    modal.classList.remove('hidden');
  });

  closeBtn.addEventListener('click', () => modal.classList.add('hidden'));
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.add('hidden'); });

  document.getElementById('save-llm-btn').addEventListener('click', () => {
    saveAISettings({ provider: providerSel.value, apiKey: keyInput.value.trim() });
    toast('AI provider settings saved locally.', 'success');
    modal.classList.add('hidden');
  });

  document.getElementById('export-data-btn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(getState(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'unlox-fitness-state.json';
    a.click();
    URL.revokeObjectURL(url);
    toast('Exported fitness state JSON!', 'success');
  });

  document.getElementById('reset-data-btn').addEventListener('click', async () => {
    await resetAllState();
    modal.classList.add('hidden');
    toast('Demo data reset to defaults.', 'info');
    navigate(activeRoute);
  });
}

async function bootstrap() {
  await loadInitialState();

  document.getElementById('theme-toggle-btn').innerHTML = ICONS.sun;
  document.getElementById('mobile-theme-btn').innerHTML = ICONS.sun;
  document.getElementById('mobile-menu-btn').innerHTML = ICONS.menu;

  document.getElementById('theme-toggle-btn').addEventListener('click', toggleTheme);
  document.getElementById('mobile-theme-btn').addEventListener('click', toggleTheme);
  document.getElementById('mobile-menu-btn').addEventListener('click', openMobileDrawer);
  document.getElementById('mobile-drawer-overlay').addEventListener('click', closeMobileDrawer);
  document.getElementById('topbar-buddy-btn').addEventListener('click', () => navigate('buddy'));

  initSettingsModal();
  subscribe(updateTopAndUserCards);
  updateTopAndUserCards();
  navigate('overview');
}

bootstrap();
