import { getState, getAveragePerformanceScore } from '../state.js';

export function renderAnalyzer(container, ctx) {
  const state = getState();
  const sessions = state.workoutSessions || [];
  const avgScore = getAveragePerformanceScore(sessions);
  const avgRom = sessions.length ? Math.round(sessions.reduce((a, s) => a + (s.romScore || 88), 0) / sessions.length) : 88;
  const avgSym = sessions.length ? Math.round(sessions.reduce((a, s) => a + (s.symmetryScore || 86), 0) / sessions.length) : 86;
  const avgTempo = sessions.length ? Math.round(sessions.reduce((a, s) => a + (s.tempoScore || 89), 0) / sessions.length) : 89;
  const totalReps = sessions.reduce((a, s) => a + (s.reps || 0), 0);
  const totalCal = sessions.reduce((a, s) => a + (s.calories || 0), 0);

  const recent = sessions.slice(-6);
  const chartW = 540;
  const chartH = 180;
  const points = recent.map((s, i) => {
    const x = recent.length === 1 ? chartW / 2 : 40 + (i * (chartW - 80)) / (recent.length - 1);
    const y = chartH - 25 - ((s.performanceScore - 60) / 40) * (chartH - 55);
    return { x, y, s };
  });
  const polyline = points.map(p => `${p.x},${p.y}`).join(' ');

  container.innerHTML = `
    <div class="space-y-6 animate-fade-in">
      <div class="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h2 class="text-lg font-bold">Pose-to-Performance Analyzer</h2>
          <p class="text-xs text-slate-400">Motion efficiency scoring, biomechanical breakdown &amp; weekly progress report</p>
        </div>
        <div class="flex gap-2">
          <button id="print-report-btn" class="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold">Print / Save PDF Report</button>
          <button id="new-session-btn" class="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold">+ Record New Session</button>
        </div>
      </div>

      <!-- Score Summary -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div class="glass-card p-6 flex flex-col items-center justify-center text-center">
          <div class="text-xs uppercase tracking-wider text-slate-400 mb-3">Overall Performance Score</div>
          <div class="relative w-36 h-36 flex items-center justify-center">
            <svg class="w-36 h-36 -rotate-90" viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(51,65,85,0.5)" stroke-width="10" />
              <circle cx="60" cy="60" r="50" fill="none" stroke="url(#perfGrad)" stroke-width="10" stroke-linecap="round"
                stroke-dasharray="${Math.round((avgScore / 100) * 314)} 314" />
              <defs>
                <linearGradient id="perfGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stop-color="#3b82f6" />
                  <stop offset="100%" stop-color="#10b981" />
                </linearGradient>
              </defs>
            </svg>
            <div class="absolute inset-0 flex flex-col items-center justify-center">
              <span class="text-4xl font-black text-white">${avgScore}</span>
              <span class="text-[11px] text-emerald-400 font-semibold">${avgScore >= 88 ? 'Elite Form' : 'Solid Form'}</span>
            </div>
          </div>
          <div class="mt-4 grid grid-cols-2 gap-3 w-full text-xs">
            <div class="p-2.5 rounded-lg bg-slate-800/60">
              <div class="text-slate-400">Total Reps</div>
              <div class="font-bold text-white text-sm">${totalReps}</div>
            </div>
            <div class="p-2.5 rounded-lg bg-slate-800/60">
              <div class="text-slate-400">Energy Burned</div>
              <div class="font-bold text-amber-400 text-sm">${totalCal} kcal</div>
            </div>
          </div>
        </div>

        <!-- Motion Efficiency Breakdown -->
        <div class="glass-card p-5 space-y-4">
          <h3 class="text-sm font-bold">Biomechanical Efficiency Pillars</h3>
          ${[
            { label: 'Range of Motion (ROM)', val: avgRom, desc: 'Joint depth & full extension consistency', color: 'from-blue-500 to-cyan-400' },
            { label: 'Bilateral Symmetry', val: avgSym, desc: 'Left vs. right force & alignment balance', color: 'from-emerald-500 to-teal-400' },
            { label: 'Eccentric Tempo Control', val: avgTempo, desc: 'Controlled lowering cadence stability', color: 'from-violet-500 to-blue-400' }
          ].map(p => `
            <div>
              <div class="flex justify-between text-xs mb-1">
                <span class="font-semibold text-white">${p.label}</span>
                <span class="font-bold text-emerald-400">${p.val}%</span>
              </div>
              <div class="h-2 rounded-full bg-slate-800 overflow-hidden">
                <div class="h-full rounded-full bg-gradient-to-r ${p.color}" style="width:${p.val}%"></div>
              </div>
              <div class="text-[11px] text-slate-400 mt-1">${p.desc}</div>
            </div>
          `).join('')}
          <div class="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-xs text-blue-200">
            <strong>AI Coaching Insight:</strong> Your ROM is strong (${avgRom}%). Improving bilateral symmetry by 3% on squats can unlock a 93+ Performance Score next week.
          </div>
        </div>

        <!-- Weekly Trend SVG -->
        <div class="glass-card p-5 flex flex-col justify-between">
          <div>
            <h3 class="text-sm font-bold mb-1">Weekly Performance Score Trend</h3>
            <p class="text-xs text-slate-400 mb-3">Session-by-session motion efficiency trajectory</p>
          </div>
          <svg viewBox="0 0 ${chartW} ${chartH}" class="w-full h-44 overflow-visible">
            <line x1="30" y1="${chartH - 25}" x2="${chartW - 20}" y2="${chartH - 25}" stroke="rgba(148,163,184,0.25)" />
            ${points.length > 1 ? `<polyline fill="none" stroke="#10b981" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${polyline}" />` : ''}
            ${points.map(p => `
              <circle cx="${p.x}" cy="${p.y}" r="5" fill="#3b82f6" stroke="#ffffff" stroke-width="2" />
              <text x="${p.x}" y="${p.y - 10}" text-anchor="middle" fill="#94a3b8" font-size="11">${p.s.performanceScore}</text>
              <text x="${p.x}" y="${chartH - 8}" text-anchor="middle" fill="#64748b" font-size="10">${p.s.date.slice(5)}</text>
            `).join('')}
          </svg>
        </div>
      </div>

      <!-- Session Table -->
      <div class="glass-card p-5 overflow-x-auto">
        <h3 class="text-sm font-bold mb-3">Weekly Progress Report · Session Log</h3>
        <table class="w-full text-left text-xs">
          <thead class="text-slate-400 border-b border-slate-800">
            <tr>
              <th class="py-2 pr-4">Date</th>
              <th class="py-2 pr-4">Exercise</th>
              <th class="py-2 pr-4">Volume</th>
              <th class="py-2 pr-4">ROM</th>
              <th class="py-2 pr-4">Symmetry</th>
              <th class="py-2 pr-4">Tempo</th>
              <th class="py-2 pr-4">Performance Score</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/60">
            ${sessions.slice().reverse().map(s => `
              <tr>
                <td class="py-2.5 pr-4 text-slate-400">${s.date}</td>
                <td class="py-2.5 pr-4 font-semibold text-white">${s.exercise}</td>
                <td class="py-2.5 pr-4">${s.sets} sets · ${s.reps} reps</td>
                <td class="py-2.5 pr-4">${s.romScore || 88}%</td>
                <td class="py-2.5 pr-4">${s.symmetryScore || 86}%</td>
                <td class="py-2.5 pr-4">${s.tempoScore || 89}%</td>
                <td class="py-2.5 pr-4"><span class="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-bold">${s.performanceScore}</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  container.querySelector('#print-report-btn').addEventListener('click', () => window.print());
  container.querySelector('#new-session-btn').addEventListener('click', () => ctx.navigate('trainer'));
}
