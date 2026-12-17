import { getState, updateState, calculateSkipRisk } from '../state.js';

export function renderHabits(container, ctx) {
  const state = getState();
  const h = state.habitInputs;
  const skip = calculateSkipRisk(h);

  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const baseSchedule = [
    'Lower Body Strength (45m)',
    'Upper Push + Core (40m)',
    'Active Recovery / Mobility (25m)',
    'Pull & Back Hypertrophy (45m)',
    'HIIT & Conditioning (30m)',
    'Full Body Power (50m)',
    'Rest & Walk (20m)'
  ];

  // Deterministic 28-day heatmap
  const heatmap = Array.from({ length: 28 }, (_, i) => {
    const active = i >= 22 ? i < 22 + Math.min(6, h.streakDays) : (i % 5 !== 2 && i % 7 !== 6);
    return active;
  });

  container.innerHTML = `
    <div class="space-y-6 animate-fade-in">
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Behavioral Inputs & Skip Predictor -->
        <div class="glass-card p-5 lg:col-span-2 space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-base font-bold">Behavioral AI · Skip-Risk Predictor</h2>
              <p class="text-xs text-slate-400">Adjust sleep, stress, and soreness to see real-time skip probability &amp; schedule adaptation</p>
            </div>
            <span class="px-3 py-1 rounded-full text-xs font-bold ${skip.score >= 65 ? 'bg-rose-500/20 text-rose-400' : skip.score >= 40 ? 'bg-amber-500/20 text-amber-400' : 'bg-emerald-500/20 text-emerald-400'}">
              Skip Risk: ${skip.score}% (${skip.level})
            </span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <div class="flex justify-between mb-1"><span class="text-slate-300">Sleep Last Night</span><strong class="text-white">${h.sleepHours} hrs</strong></div>
              <input id="h-sleep" type="range" min="3.5" max="10" step="0.5" value="${h.sleepHours}" class="w-full accent-blue-500" />
            </div>
            <div>
              <div class="flex justify-between mb-1"><span class="text-slate-300">Daily Stress Level</span><strong class="text-white">${h.stressLevel} / 10</strong></div>
              <input id="h-stress" type="range" min="1" max="10" step="1" value="${h.stressLevel}" class="w-full accent-amber-500" />
            </div>
            <div>
              <div class="flex justify-between mb-1"><span class="text-slate-300">Muscle Soreness</span><strong class="text-white">${h.sorenessLevel} / 10</strong></div>
              <input id="h-soreness" type="range" min="1" max="10" step="1" value="${h.sorenessLevel}" class="w-full accent-rose-500" />
            </div>
            <div>
              <div class="flex justify-between mb-1"><span class="text-slate-300">Current Active Streak</span><strong class="text-emerald-400">${h.streakDays} days</strong></div>
              <input id="h-streak" type="range" min="0" max="30" step="1" value="${h.streakDays}" class="w-full accent-emerald-500" />
            </div>
          </div>

          <div class="p-4 rounded-xl ${skip.score >= 65 ? 'bg-rose-500/10 border border-rose-500/30' : 'bg-blue-500/10 border border-blue-500/30'} flex flex-wrap items-center justify-between gap-3">
            <div class="text-xs">
              <div class="font-bold text-white mb-0.5">AI Dynamic Schedule Recommendation</div>
              <div class="text-slate-300">${skip.recommendation}</div>
            </div>
            <div class="flex gap-2">
              <button id="send-nudge-btn" class="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold">Send Motivational Nudge</button>
              <button id="checkin-btn" class="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">+1 Day Check-In</button>
            </div>
          </div>
        </div>

        <!-- 28-Day Heatmap -->
        <div class="glass-card p-5 space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold">28-Day Consistency Heatmap</h3>
            <span class="text-xs text-emerald-400 font-semibold">${h.streakDays}d Streak</span>
          </div>
          <div class="grid grid-cols-7 gap-2">
            ${heatmap.map((done, idx) => `
              <div title="Day ${idx + 1}" class="aspect-square rounded-md flex items-center justify-center text-[10px] font-semibold ${done ? 'bg-emerald-500/80 text-slate-950' : 'bg-slate-800 text-slate-500'}">
                ${idx + 1}
              </div>
            `).join('')}
          </div>
          <p class="text-[11px] text-slate-400">Preferred training window: <strong class="text-white">${h.preferredTime}</strong></p>
        </div>
      </div>

      <!-- Dynamic Weekly Schedule -->
      <div class="glass-card p-5">
        <h3 class="text-sm font-bold mb-3">Adaptive Weekly Workout Schedule</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3 text-xs">
          ${days.map((d, i) => {
            const isToday = i === 3;
            const text = (isToday && skip.score >= 65) ? 'Express Mobility & Core (20m · AI Adapted)' : baseSchedule[i];
            return `
              <div class="p-3 rounded-xl border ${isToday ? 'border-blue-500 bg-blue-500/10' : 'border-slate-800 bg-slate-800/40'}">
                <div class="flex items-center justify-between mb-1.5">
                  <span class="font-bold text-white">${d}</span>
                  ${isToday ? '<span class="text-[10px] px-1.5 py-0.5 rounded bg-blue-600 text-white">Today</span>' : ''}
                </div>
                <div class="text-slate-300 leading-snug">${text}</div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </div>
  `;

  const bindSlider = (sel, key) => {
    container.querySelector(sel).addEventListener('input', (e) => {
      updateState(s => { s.habitInputs[key] = Number(e.target.value); });
      renderHabits(container, ctx);
    });
  };
  bindSlider('#h-sleep', 'sleepHours');
  bindSlider('#h-stress', 'stressLevel');
  bindSlider('#h-soreness', 'sorenessLevel');
  bindSlider('#h-streak', 'streakDays');

  container.querySelector('#send-nudge-btn').addEventListener('click', () => {
    const nudge = skip.score >= 65
      ? `Nudge sent: "Just 15 mins of mobility tonight keeps your ${h.streakDays}-day streak alive!"`
      : `Nudge sent: "You're primed at ${100 - skip.score}% readiness—let's own tonight's ${h.preferredTime} lift!"`;
    ctx.toast(nudge, 'info');
  });

  container.querySelector('#checkin-btn').addEventListener('click', () => {
    updateState(s => { s.habitInputs.streakDays = Math.min(99, (s.habitInputs.streakDays || 0) + 1); });
    ctx.toast('Workout check-in logged! Streak incremented.', 'success');
    renderHabits(container, ctx);
  });
}
