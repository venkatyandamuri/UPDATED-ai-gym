import { getState, updateState } from '../state.js';

const GYMS = [
  { id: 'g1', name: 'UNLOX Performance Lab', distKm: 0.8, rating: 4.9, crowd: 'Low', focus: 'strength', tags: ['Smart Cables', 'Squat Racks', 'Pose Mirrors'], x: 62, y: 38 },
  { id: 'g2', name: 'Volt Athletic Club', distKm: 1.6, rating: 4.7, crowd: 'Moderate', focus: 'hiit', tags: ['Turf Zone', 'Kettlebells', 'Rowers'], x: 30, y: 65 },
  { id: 'g3', name: 'Iron & Flow Studio', distKm: 2.3, rating: 4.8, crowd: 'Low', focus: 'mobility', tags: ['Recovery Sauna', 'Calisthenics', 'Pilates'], x: 75, y: 74 },
  { id: 'g4', name: 'Metro Barbell Co.', distKm: 3.1, rating: 4.6, crowd: 'High', focus: 'strength', tags: ['Olympic Platforms', '24/7 Access'], x: 22, y: 26 }
];

const PROGRAMS = [
  { id: 'p1', title: '4-Day AI Hypertrophy Split', goal: 'muscle_gain', level: 'Intermediate', duration: '8 Weeks', desc: 'Progressive overload paired with AI tempo & ROM tracking.' },
  { id: 'p2', title: 'Metabolic Shred & Conditioning', goal: 'fat_loss', level: 'All Levels', duration: '6 Weeks', desc: 'High-density circuits + calorie deficit coach integration.' },
  { id: 'p3', title: 'Engine Builder Zone 2 + Threshold', goal: 'endurance', level: 'Intermediate', duration: '6 Weeks', desc: 'Connected treadmill HR pacing with recovery monitoring.' },
  { id: 'p4', title: 'Mobility & Joint Longevity Flow', goal: 'maintenance', level: 'Beginner', duration: '4 Weeks', desc: 'Posture symmetry restoration and injury-prevention drills.' }
];

const CHALLENGES = [
  { id: 'c1', title: '30-Day 90+ Form Score Challenge', reward: 'Elite Form Badge', participants: 1240, target: '12 high-form sessions' },
  { id: 'c2', title: '10,000 Rep Autumn Grind', reward: 'Volume Titan Tier', participants: 890, target: '500 reps / week' },
  { id: 'c3', title: '14-Day Zero-Skip Consistency', reward: 'Habit Master Streak', participants: 2150, target: '14 consecutive check-ins' }
];

export function renderRecommender(container, ctx) {
  const state = getState();
  let filterFocus = 'all';

  function draw() {
    const filteredGyms = filterFocus === 'all' ? GYMS : GYMS.filter(g => g.focus === filterFocus);
    const userGoal = state.profile.goal;

    container.innerHTML = `
      <div class="space-y-6 animate-fade-in">
        <!-- Nearby Gyms + Radar Map -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div class="glass-card p-5 lg:col-span-2 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 class="text-base font-bold">Nearby Smart Gyms &amp; Equipment Match</h2>
                <p class="text-xs text-slate-400">Ranked by distance, crowd density &amp; goal compatibility</p>
              </div>
              <div class="flex gap-1.5 text-xs">
                ${['all', 'strength', 'hiit', 'mobility'].map(f => `
                  <button data-filter="${f}" class="px-2.5 py-1 rounded-lg capitalize ${filterFocus === f ? 'bg-blue-600 text-white font-semibold' : 'bg-slate-800 text-slate-300 border border-slate-700'}">${f}</button>
                `).join('')}
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              ${filteredGyms.map(g => `
                <div class="p-4 rounded-xl bg-slate-800/50 border border-slate-700/60 space-y-2">
                  <div class="flex items-start justify-between">
                    <div>
                      <h3 class="font-bold text-sm text-white">${g.name}</h3>
                      <div class="text-xs text-slate-400">${g.distKm} km away · Rating ${g.rating} ★</div>
                    </div>
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold ${g.crowd === 'Low' ? 'bg-emerald-500/15 text-emerald-400' : g.crowd === 'Moderate' ? 'bg-amber-500/15 text-amber-400' : 'bg-rose-500/15 text-rose-400'}">${g.crowd} Crowd</span>
                  </div>
                  <div class="flex flex-wrap gap-1.5">
                    ${g.tags.map(t => `<span class="px-2 py-0.5 rounded bg-slate-900 text-[10px] text-slate-300">${t}</span>`).join('')}
                  </div>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Interactive Radar Map -->
          <div class="glass-card p-5 flex flex-col justify-between">
            <div>
              <h3 class="text-sm font-bold mb-1">Local Gym Radar</h3>
              <p class="text-xs text-slate-400 mb-3">Your location centered · 3.5 km radius</p>
            </div>
            <svg viewBox="0 0 100 100" class="w-full aspect-square rounded-xl bg-slate-950 border border-slate-800">
              <circle cx="50" cy="50" r="18" fill="none" stroke="rgba(59,130,246,0.25)" stroke-width="0.6" />
              <circle cx="50" cy="50" r="34" fill="none" stroke="rgba(59,130,246,0.2)" stroke-width="0.6" />
              <circle cx="50" cy="50" r="46" fill="none" stroke="rgba(59,130,246,0.15)" stroke-width="0.6" />
              <circle cx="50" cy="50" r="2.8" fill="#10b981" />
              <text x="50" y="57" text-anchor="middle" fill="#10b981" font-size="4.5">YOU</text>
              ${filteredGyms.map(g => `
                <circle cx="${g.x}" cy="${g.y}" r="3" fill="#3b82f6" />
                <text x="${g.x}" y="${g.y - 4.5}" text-anchor="middle" fill="#cbd5e1" font-size="4">${g.name.split(' ')[0]}</text>
              `).join('')}
            </svg>
          </div>
        </div>

        <!-- Recommended Workout Programs & Challenges -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div class="glass-card p-5 space-y-3">
            <h3 class="text-sm font-bold">AI-Matched Workout Programs</h3>
            <div class="space-y-2.5">
              ${PROGRAMS.map(p => {
                const match = p.goal === userGoal;
                return `
                  <div class="p-3.5 rounded-xl border ${match ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-slate-800 bg-slate-800/40'} flex items-center justify-between gap-3">
                    <div>
                      <div class="flex items-center gap-2">
                        <span class="font-bold text-sm text-white">${p.title}</span>
                        ${match ? '<span class="px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/20 text-emerald-400 font-semibold">Best Match</span>' : ''}
                      </div>
                      <div class="text-xs text-slate-400 mt-0.5">${p.level} · ${p.duration} — ${p.desc}</div>
                    </div>
                    <button data-start-prog="${p.title}" class="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shrink-0">Start</button>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <div class="glass-card p-5 space-y-3">
            <h3 class="text-sm font-bold">Active Fitness Challenges</h3>
            <div class="space-y-2.5">
              ${CHALLENGES.map(c => {
                const joined = (getState().joinedChallenges || []).includes(c.id);
                return `
                  <div class="p-3.5 rounded-xl bg-slate-800/40 border border-slate-800 flex items-center justify-between gap-3">
                    <div>
                      <div class="font-bold text-sm text-white">${c.title}</div>
                      <div class="text-xs text-slate-400 mt-0.5">${c.target} · ${c.participants.toLocaleString()} athletes · Reward: <span class="text-amber-400">${c.reward}</span></div>
                    </div>
                    <button data-join-challenge="${c.id}" class="px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 ${joined ? 'bg-emerald-600/20 border border-emerald-500/40 text-emerald-300' : 'bg-slate-700 hover:bg-slate-600 text-white'}">
                      ${joined ? 'Joined ✓' : 'Join'}
                    </button>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-filter]').forEach(b => {
      b.addEventListener('click', () => { filterFocus = b.dataset.filter; draw(); });
    });

    container.querySelectorAll('[data-start-prog]').forEach(b => {
      b.addEventListener('click', () => {
        ctx.toast(`Loaded "${b.dataset.startProg}" into AI Gym Trainer!`, 'success');
        ctx.navigate('trainer');
      });
    });

    container.querySelectorAll('[data-join-challenge]').forEach(b => {
      b.addEventListener('click', () => {
        const cid = b.dataset.joinChallenge;
        updateState(s => {
          const list = s.joinedChallenges || [];
          s.joinedChallenges = list.includes(cid) ? list.filter(x => x !== cid) : [...list, cid];
        });
        draw();
      });
    });
  }

  draw();
}
