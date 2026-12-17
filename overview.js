import { getState, updateState, calculateMetrics, calculateSkipRisk, getAveragePerformanceScore } from '../state.js';

export function renderOverview(container, ctx) {
  const state = getState();
  const metrics = calculateMetrics(state.profile);
  const skip = calculateSkipRisk(state.habitInputs);
  const avgPerf = getAveragePerformanceScore(state.workoutSessions);
  const consumedCal = state.loggedMeals.reduce((a, m) => a + m.calories, 0);
  const consumedProtein = state.loggedMeals.reduce((a, m) => a + m.protein, 0);
  const totalWorkoutCal = state.workoutSessions.reduce((a, s) => a + (s.calories || 0), 0);

  const moduleCards = [
    { id: 'trainer', badge: 'CV + Pose', title: 'AI Gym Trainer', desc: 'Live rep counting, posture detection & personalized form cues.', stat: `${state.workoutSessions.length} sessions logged`, color: 'blue' },
    { id: 'dietician', badge: 'NLP + Macros', title: 'AI Dietician & Coach', desc: `Target ${metrics.targetCalories} kcal · ${metrics.proteinG}g protein.`, stat: `${consumedCal} kcal logged today`, color: 'emerald' },
    { id: 'iot', badge: 'MQTT + IoT', title: 'Smart Gym Assistant', desc: 'Auto-resistance cable, treadmill HR & rest optimization.', stat: `${state.iotDevices.cableMachine.resistanceKg} kg active load`, color: 'cyan' },
    { id: 'habits', badge: 'Behavioral AI', title: 'AI Habit Tracker', desc: 'Skip-risk prediction, nudges & dynamic scheduling.', stat: `${skip.score}% skip risk (${skip.level})`, color: skip.score >= 65 ? 'rose' : 'amber' },
    { id: 'buddy', badge: 'Sentiment AI', title: 'Virtual Gym Buddy', desc: 'Emotion-aware AI companion for motivation & recovery.', stat: `${state.buddyMessages.length} chat messages`, color: 'violet' },
    { id: 'analyzer', badge: 'Kinematics', title: 'Pose-to-Performance', desc: 'Motion efficiency score, ROM & weekly progress report.', stat: `Avg Score: ${avgPerf}/100`, color: 'emerald' },
    { id: 'recommender', badge: 'Geo + Plans', title: 'Gym Recommender', desc: 'Nearby gyms, tailored programs & active challenges.', stat: `${state.joinedChallenges.length} active challenge(s)`, color: 'blue' }
  ];

  container.innerHTML = `
    <div class="space-y-6 animate-fade-in">
      <!-- Top KPI Strip -->
      <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div class="glass-card p-5">
          <div class="flex items-center justify-between text-xs text-slate-400">
            <span>Performance Score</span>
            <span class="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-semibold">+4.2% wk</span>
          </div>
          <div class="mt-2 flex items-baseline gap-2">
            <span class="text-3xl font-black text-white">${avgPerf}</span>
            <span class="text-xs text-slate-400">/ 100 motion index</span>
          </div>
          <div class="mt-3 h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div class="h-full bg-gradient-to-r from-blue-500 to-emerald-400 rounded-full" style="width:${avgPerf}%"></div>
          </div>
        </div>

        <div class="glass-card p-5">
          <div class="flex items-center justify-between text-xs text-slate-400">
            <span>Daily Calorie Balance</span>
            <span class="px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-400 font-semibold">${metrics.bmi} BMI (${metrics.bmiCategory})</span>
          </div>
          <div class="mt-2 flex items-baseline gap-2">
            <span class="text-3xl font-black text-white">${consumedCal}</span>
            <span class="text-xs text-slate-400">/ ${metrics.targetCalories} kcal</span>
          </div>
          <div class="mt-3 text-xs text-slate-400 flex justify-between">
            <span>Protein: <strong class="text-emerald-400">${consumedProtein}g</strong> / ${metrics.proteinG}g</span>
            <span>Burned: <strong class="text-amber-400">${totalWorkoutCal}</strong> kcal</span>
          </div>
        </div>

        <div class="glass-card p-5">
          <div class="flex items-center justify-between text-xs text-slate-400">
            <span>Behavioral Skip Risk</span>
            <span class="px-2 py-0.5 rounded-full ${skip.score >= 65 ? 'bg-rose-500/15 text-rose-400' : 'bg-emerald-500/15 text-emerald-400'} font-semibold">${skip.level}</span>
          </div>
          <div class="mt-2 flex items-baseline gap-2">
            <span class="text-3xl font-black text-white">${skip.score}%</span>
            <span class="text-xs text-slate-400">${state.habitInputs.streakDays}-day streak</span>
          </div>
          <p class="mt-2 text-xs text-slate-400 line-clamp-2">${skip.recommendation}</p>
        </div>

        <div class="glass-card p-5">
          <div class="flex items-center justify-between text-xs text-slate-400">
            <span>IoT Gym Ecosystem</span>
            <span class="px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-400 font-semibold">MQTT Live</span>
          </div>
          <div class="mt-2 flex items-baseline gap-2">
            <span class="text-3xl font-black text-white">${state.iotDevices.cableMachine.resistanceKg} kg</span>
            <span class="text-xs text-slate-400">Smart Cable Load</span>
          </div>
          <div class="mt-3 text-xs text-slate-400 flex justify-between">
            <span>AI Auto-Adjust: <strong class="text-emerald-400">${state.iotDevices.cableMachine.autoAdjust ? 'ON' : 'OFF'}</strong></span>
            <span>HR: <strong class="text-rose-400">${state.iotDevices.treadmill.heartRate} bpm</strong></span>
          </div>
        </div>
      </div>

      <!-- Profile Quick Sync + Weekly Trend -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div class="glass-card p-5 lg:col-span-2">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 class="text-base font-bold">Athlete Profile &amp; Live Goal Calibration</h2>
              <p class="text-xs text-slate-400">Updating your stats dynamically recalculates BMI, macros, workout intensity, and gym matches.</p>
            </div>
            <span class="text-xs text-emerald-400 font-medium">Auto-saved</span>
          </div>
          <form id="profile-sync-form" class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <label class="block text-slate-400 mb-1">Name</label>
              <input name="name" value="${state.profile.name}" class="w-full px-3 py-2 rounded-lg bg-slate-800/80 border border-slate-700 text-sm" />
            </div>
            <div>
              <label class="block text-slate-400 mb-1">Weight (kg)</label>
              <input name="weightKg" type="number" min="35" max="220" value="${state.profile.weightKg}" class="w-full px-3 py-2 rounded-lg bg-slate-800/80 border border-slate-700 text-sm" />
            </div>
            <div>
              <label class="block text-slate-400 mb-1">Height (cm)</label>
              <input name="heightCm" type="number" min="120" max="230" value="${state.profile.heightCm}" class="w-full px-3 py-2 rounded-lg bg-slate-800/80 border border-slate-700 text-sm" />
            </div>
            <div>
              <label class="block text-slate-400 mb-1">Age</label>
              <input name="age" type="number" min="14" max="90" value="${state.profile.age}" class="w-full px-3 py-2 rounded-lg bg-slate-800/80 border border-slate-700 text-sm" />
            </div>
            <div>
              <label class="block text-slate-400 mb-1">Gender</label>
              <select name="gender" class="w-full px-3 py-2 rounded-lg bg-slate-800/80 border border-slate-700 text-sm">
                <option value="male" ${state.profile.gender === 'male' ? 'selected' : ''}>Male</option>
                <option value="female" ${state.profile.gender === 'female' ? 'selected' : ''}>Female</option>
              </select>
            </div>
            <div>
              <label class="block text-slate-400 mb-1">Fitness Goal</label>
              <select name="goal" class="w-full px-3 py-2 rounded-lg bg-slate-800/80 border border-slate-700 text-sm">
                <option value="muscle_gain" ${state.profile.goal === 'muscle_gain' ? 'selected' : ''}>Muscle Gain</option>
                <option value="fat_loss" ${state.profile.goal === 'fat_loss' ? 'selected' : ''}>Fat Loss</option>
                <option value="maintenance" ${state.profile.goal === 'maintenance' ? 'selected' : ''}>Maintenance</option>
                <option value="endurance" ${state.profile.goal === 'endurance' ? 'selected' : ''}>Endurance</option>
              </select>
            </div>
            <div>
              <label class="block text-slate-400 mb-1">Activity Level</label>
              <select name="activityLevel" class="w-full px-3 py-2 rounded-lg bg-slate-800/80 border border-slate-700 text-sm">
                <option value="sedentary" ${state.profile.activityLevel === 'sedentary' ? 'selected' : ''}>Sedentary</option>
                <option value="light" ${state.profile.activityLevel === 'light' ? 'selected' : ''}>Light (1-2d)</option>
                <option value="moderate" ${state.profile.activityLevel === 'moderate' ? 'selected' : ''}>Moderate (3-5d)</option>
                <option value="active" ${state.profile.activityLevel === 'active' ? 'selected' : ''}>Active (6-7d)</option>
                <option value="athlete" ${state.profile.activityLevel === 'athlete' ? 'selected' : ''}>Athlete (2x/d)</option>
              </select>
            </div>
            <div class="flex items-end">
              <button type="submit" class="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition">
                Sync Profile
              </button>
            </div>
          </form>
        </div>

        <div class="glass-card p-5 flex flex-col justify-between">
          <div>
            <h2 class="text-base font-bold mb-1">Quick AI Launch</h2>
            <p class="text-xs text-slate-400 mb-4">Jump directly into real-time computer vision coaching or chat.</p>
          </div>
          <div class="space-y-2.5">
            <button data-nav="trainer" class="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-semibold text-sm flex items-center justify-between transition shadow-lg shadow-blue-600/20">
              <span>Start AI Pose Workout</span>
              <span>&rarr;</span>
            </button>
            <button data-nav="dietician" class="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sm font-medium flex items-center justify-between transition">
              <span>Generate Today's Meal Plan</span>
              <span>&rarr;</span>
            </button>
            <button data-nav="analyzer" class="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sm font-medium flex items-center justify-between transition">
              <span>View Weekly Progress Report</span>
              <span>&rarr;</span>
            </button>
          </div>
        </div>
      </div>

      <!-- All 7 AI Modules Grid -->
      <div>
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-base font-bold">Core AI Modules (UNLOX Ecosystem)</h2>
          <span class="text-xs text-slate-400">7 integrated intelligence engines</span>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          ${moduleCards.map((m, idx) => `
            <button data-nav="${m.id}" class="glass-card p-5 text-left hover:border-blue-500/60 transition group flex flex-col justify-between">
              <div>
                <div class="flex items-center justify-between mb-3">
                  <span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300">Module 0${idx + 1} · ${m.badge}</span>
                  <span class="text-xs text-blue-400 group-hover:translate-x-0.5 transition">Open &rarr;</span>
                </div>
                <h3 class="font-bold text-base text-white mb-1">${m.title}</h3>
                <p class="text-xs text-slate-400 leading-relaxed">${m.desc}</p>
              </div>
              <div class="mt-4 pt-3 border-t border-slate-800/80 text-xs font-medium text-emerald-400">
                ${m.stat}
              </div>
            </button>
          `).join('')}
        </div>
      </div>
    </div>
  `;

  container.querySelector('#profile-sync-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    updateState((s) => {
      s.profile.name = String(fd.get('name') || 'Alex').trim();
      s.profile.weightKg = Number(fd.get('weightKg')) || 74;
      s.profile.heightCm = Number(fd.get('heightCm')) || 176;
      s.profile.age = Number(fd.get('age')) || 26;
      s.profile.gender = String(fd.get('gender') || 'male');
      s.profile.goal = String(fd.get('goal') || 'muscle_gain');
      s.profile.activityLevel = String(fd.get('activityLevel') || 'moderate');
    });
    ctx.toast('Profile synced! BMI, macros & AI targets updated.', 'success');
    renderOverview(container, ctx);
  });

  container.querySelectorAll('[data-nav]').forEach(btn => {
    btn.addEventListener('click', () => ctx.navigate(btn.dataset.nav));
  });
}
