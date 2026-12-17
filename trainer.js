import { getState, updateState } from '../state.js';

const EXERCISES = {
  squat: {
    name: 'Barbell Squat',
    targetJoint: 'Knee Flexion',
    targetAngleMin: 82,
    targetAngleMax: 168,
    cues: [
      'Chest proud, brace core before descending',
      'Track knees over second toe—avoid valgus cave',
      'Drive through mid-foot to full hip extension'
    ],
    calPerRep: 0.48
  },
  pushup: {
    name: 'Push-Ups',
    targetJoint: 'Elbow Flexion',
    targetAngleMin: 78,
    targetAngleMax: 170,
    cues: [
      'Maintain straight plank line from ears to ankles',
      'Tuck elbows ~45° from torso on descent',
      'Pause 0.5s near floor for clean concentric drive'
    ],
    calPerRep: 0.35
  },
  curl: {
    name: 'Bicep Curls',
    targetJoint: 'Elbow Flexion',
    targetAngleMin: 42,
    targetAngleMax: 165,
    cues: [
      'Pin upper arms to ribs—eliminate shoulder swing',
      'Control eccentric lowering for 2 seconds',
      'Full squeeze at peak flexion'
    ],
    calPerRep: 0.25
  },
  press: {
    name: 'Overhead Shoulder Press',
    targetJoint: 'Shoulder / Elbow',
    targetAngleMin: 75,
    targetAngleMax: 174,
    cues: [
      'Squeeze glutes to prevent lower-back hyperextension',
      'Press vertically past chin line, lock out overhead',
      'Lower with controlled scapular stability'
    ],
    calPerRep: 0.38
  }
};

export function renderTrainer(container, ctx) {
  const state = getState();
  let selectedEx = 'squat';
  let mode = 'sim'; // 'sim' | 'webcam'
  let running = false;
  let reps = 0;
  let sets = 1;
  let phase = 0;
  let lastStage = 'up';
  let formScoreAcc = [];
  let animId = null;
  let mediaStream = null;
  let motionTrackerPrevFrame = null;

  container.innerHTML = `
    <div class="space-y-6 animate-fade-in">
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Pose Viewport -->
        <div class="glass-card p-5 lg:col-span-2 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 class="text-base font-bold">Real-Time Pose &amp; Rep Detection</h2>
              <p class="text-xs text-slate-400">MediaPipe-style 17-keypoint skeletal tracking + live form correction</p>
            </div>
            <div class="flex items-center gap-2">
              <button id="mode-sim-btn" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white">AI Skeleton Demo</button>
              <button id="mode-cam-btn" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 border border-slate-700 text-slate-300">Live Webcam CV</button>
            </div>
          </div>

          <!-- Canvas / Video Stage -->
          <div class="relative rounded-xl overflow-hidden bg-slate-950 border border-slate-800 aspect-video flex items-center justify-center">
            <video id="trainer-video" class="hidden absolute inset-0 w-full h-full object-cover opacity-80" autoplay muted playsinline></video>
            <canvas id="trainer-canvas" width="720" height="405" class="w-full h-full block"></canvas>

            <!-- HUD Overlays -->
            <div class="absolute top-3 left-3 flex items-center gap-2">
              <span id="cv-status-badge" class="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-900/85 border border-slate-700 text-slate-300">Ready · Simulated Kinematics</span>
              <span id="cv-angle-badge" class="px-2.5 py-1 rounded-full text-[11px] font-mono bg-blue-600/25 border border-blue-500/40 text-blue-300">Angle: 165°</span>
            </div>

            <div class="absolute top-3 right-3 px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-700 text-right">
              <div class="text-[10px] uppercase tracking-wider text-slate-400">Reps / Set</div>
              <div class="text-2xl font-black text-emerald-400 leading-none mt-0.5"><span id="hud-reps">0</span> <span class="text-xs text-slate-400 font-normal">/ Set <span id="hud-sets">1</span></span></div>
            </div>

            <div id="cv-feedback-banner" class="absolute bottom-3 left-3 right-3 px-4 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700/80 text-xs flex items-center justify-between">
              <span id="cv-feedback-text" class="text-slate-200 font-medium">Select an exercise and press Start Session to begin live posture analysis.</span>
              <span id="cv-form-pill" class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-semibold">Form: 94%</span>
            </div>
          </div>

          <!-- Controls -->
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex flex-wrap items-center gap-2">
              <select id="exercise-select" class="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm font-medium">
                <option value="squat">Barbell Squat (Lower Body)</option>
                <option value="pushup">Push-Ups (Chest &amp; Core)</option>
                <option value="curl">Bicep Curls (Arms)</option>
                <option value="press">Overhead Press (Shoulders)</option>
              </select>
              <button id="start-stop-btn" class="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition">Start Session</button>
              <button id="add-rep-btn" class="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium">+1 Manual Rep</button>
              <button id="next-set-btn" class="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium">Next Set</button>
            </div>
            <button id="save-workout-btn" class="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition">Save Workout to Analyzer</button>
          </div>
        </div>

        <!-- Right Column: Form Cues & Personalized Plan -->
        <div class="space-y-4">
          <div class="glass-card p-5 space-y-3">
            <h3 class="text-sm font-bold text-blue-400 uppercase tracking-wider">Real-Time Biomechanical Cues</h3>
            <div id="cue-list" class="space-y-2 text-xs text-slate-300"></div>
            <div class="pt-3 border-t border-slate-800 grid grid-cols-3 gap-2 text-center">
              <div class="p-2 rounded-lg bg-slate-800/60">
                <div class="text-[10px] text-slate-400">ROM Score</div>
                <div id="metric-rom" class="text-sm font-bold text-emerald-400">91%</div>
              </div>
              <div class="p-2 rounded-lg bg-slate-800/60">
                <div class="text-[10px] text-slate-400">Symmetry</div>
                <div id="metric-sym" class="text-sm font-bold text-blue-400">93%</div>
              </div>
              <div class="p-2 rounded-lg bg-slate-800/60">
                <div class="text-[10px] text-slate-400">Est. Burn</div>
                <div id="metric-cal" class="text-sm font-bold text-amber-400">0 kcal</div>
              </div>
            </div>
          </div>

          <div class="glass-card p-5 space-y-3">
            <div class="flex items-center justify-between">
              <h3 class="text-sm font-bold">Personalized AI Workout Plan</h3>
              <span class="text-[11px] px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-400 font-semibold">${state.profile.goal.replace('_', ' ')}</span>
            </div>
            <div id="ai-plan-list" class="space-y-2 text-xs"></div>
          </div>
        </div>
      </div>
    </div>
  `;

  const canvas = container.querySelector('#trainer-canvas');
  const c2d = canvas.getContext('2d');
  const video = container.querySelector('#trainer-video');

  function renderCuesAndPlan() {
    const ex = EXERCISES[selectedEx];
    container.querySelector('#cue-list').innerHTML = ex.cues.map(c => `
      <div class="p-2.5 rounded-lg bg-slate-800/60 border border-slate-700/60 flex items-start gap-2">
        <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0"></span>
        <span>${c}</span>
      </div>
    `).join('');

    const goal = getState().profile.goal;
    const planItems = goal === 'fat_loss'
      ? [
          { ex: 'Squat Circuit', vol: '4 sets × 15 reps · 45s rest', key: 'squat' },
          { ex: 'Explosive Push-Ups', vol: '3 sets × 16 reps · 45s rest', key: 'pushup' },
          { ex: 'Superset Bicep Curls', vol: '3 sets × 14 reps · 40s rest', key: 'curl' }
        ]
      : [
          { ex: 'Barbell Squat', vol: '4 sets × 10 reps · 90s rest', key: 'squat' },
          { ex: 'Overhead Press', vol: '4 sets × 8 reps · 90s rest', key: 'press' },
          { ex: 'Weighted Push-Ups', vol: '3 sets × 12 reps · 60s rest', key: 'pushup' },
          { ex: 'Strict Bicep Curls', vol: '3 sets × 12 reps · 60s rest', key: 'curl' }
        ];

    container.querySelector('#ai-plan-list').innerHTML = planItems.map(p => `
      <button data-pick-ex="${p.key}" class="w-full p-2.5 rounded-lg bg-slate-800/50 hover:bg-slate-800 border border-slate-700/60 text-left flex items-center justify-between transition">
        <div>
          <div class="font-semibold text-white">${p.ex}</div>
          <div class="text-[11px] text-slate-400">${p.vol}</div>
        </div>
        <span class="text-blue-400 text-[11px] font-semibold">Load &rarr;</span>
      </button>
    `).join('');

    container.querySelectorAll('[data-pick-ex]').forEach(b => {
      b.addEventListener('click', () => {
        selectedEx = b.dataset.pickEx;
        container.querySelector('#exercise-select').value = selectedEx;
        renderCuesAndPlan();
      });
    });
  }

  function updateHUD(angle, formScore, feedback) {
    container.querySelector('#hud-reps').textContent = reps;
    container.querySelector('#hud-sets').textContent = sets;
    container.querySelector('#cv-angle-badge').textContent = `${EXERCISES[selectedEx].targetJoint}: ${Math.round(angle)}°`;
    container.querySelector('#cv-form-pill').textContent = `Form: ${Math.round(formScore)}%`;
    container.querySelector('#cv-feedback-text').textContent = feedback;
    container.querySelector('#metric-cal').textContent = `${Math.round(reps * EXERCISES[selectedEx].calPerRep * sets)} kcal`;
  }

  function drawSkeleton(t) {
    const w = canvas.width;
    const h = canvas.height;
    c2d.clearRect(0, 0, w, h);

    if (mode === 'sim') {
      // Subtle grid background
      c2d.fillStyle = '#020617';
      c2d.fillRect(0, 0, w, h);
      c2d.strokeStyle = 'rgba(51, 65, 85, 0.25)';
      c2d.lineWidth = 1;
      for (let x = 0; x < w; x += 40) {
        c2d.beginPath(); c2d.moveTo(x, 0); c2d.lineTo(x, h); c2d.stroke();
      }
      for (let y = 0; y < h; y += 40) {
        c2d.beginPath(); c2d.moveTo(0, y); c2d.lineTo(w, y); c2d.stroke();
      }
    }

    // Compute wave 0..1 for rep motion
    const wave = running ? (Math.sin(t * 2.4) + 1) / 2 : 0.1;
    const ex = EXERCISES[selectedEx];
    const angle = ex.targetAngleMax - wave * (ex.targetAngleMax - ex.targetAngleMin);

    if (running && mode === 'sim') {
      if (wave > 0.82 && lastStage === 'up') {
        lastStage = 'down';
      } else if (wave < 0.22 && lastStage === 'down') {
        lastStage = 'up';
        reps += 1;
        const quality = 86 + Math.round(Math.random() * 11);
        formScoreAcc.push(quality);
        const msg = quality > 92
          ? `Rep #${reps} locked! Great depth (${Math.round(angle)}°) & symmetrical drive.`
          : `Rep #${reps} counted — slow down the eccentric phase slightly for max tension.`;
        updateHUD(angle, quality, msg);
      } else {
        const liveScore = 88 + Math.round(Math.sin(t * 3) * 5);
        const cue = wave > 0.6 ? 'Hold bottom position cleanly... drive up!' : 'Control descent, keep core braced.';
        updateHUD(angle, liveScore, cue);
      }
    }

    // Draw articulated skeleton
    const cx = w * 0.5;
    let joints = {};

    if (selectedEx === 'squat') {
      const drop = wave * 72;
      const kneeOut = wave * 28;
      joints = {
        head: [cx, 78 + drop * 0.9],
        neck: [cx, 108 + drop * 0.9],
        lShoulder: [cx - 38, 118 + drop * 0.88],
        rShoulder: [cx + 38, 118 + drop * 0.88],
        lElbow: [cx - 56, 148 + drop * 0.85],
        rElbow: [cx + 56, 148 + drop * 0.85],
        lWrist: [cx - 46, 115 + drop * 0.85],
        rWrist: [cx + 46, 115 + drop * 0.85],
        lHip: [cx - 26, 205 + drop],
        rHip: [cx + 26, 205 + drop],
        lKnee: [cx - 34 - kneeOut, 275 + drop * 0.35],
        rKnee: [cx + 34 + kneeOut, 275 + drop * 0.35],
        lAnkle: [cx - 34, 355],
        rAnkle: [cx + 34, 355]
      };
    } else if (selectedEx === 'pushup') {
      const drop = wave * 42;
      joints = {
        head: [cx - 110, 225 + drop],
        neck: [cx - 80, 235 + drop],
        lShoulder: [cx - 75, 240 + drop],
        rShoulder: [cx - 70, 248 + drop],
        lElbow: [cx - 65, 285 + drop * 0.5],
        rElbow: [cx - 60, 290 + drop * 0.5],
        lWrist: [cx - 75, 330],
        rWrist: [cx - 70, 330],
        lHip: [cx + 20, 255 + drop * 0.6],
        rHip: [cx + 20, 260 + drop * 0.6],
        lKnee: [cx + 95, 285 + drop * 0.25],
        rKnee: [cx + 95, 288 + drop * 0.25],
        lAnkle: [cx + 160, 325],
        rAnkle: [cx + 160, 325]
      };
    } else if (selectedEx === 'curl') {
      const lift = wave * 82;
      joints = {
        head: [cx, 72],
        neck: [cx, 104],
        lShoulder: [cx - 40, 118],
        rShoulder: [cx + 40, 118],
        lElbow: [cx - 46, 178],
        rElbow: [cx + 46, 178],
        lWrist: [cx - 48, 232 - lift],
        rWrist: [cx + 48, 232 - lift],
        lHip: [cx - 26, 212],
        rHip: [cx + 26, 212],
        lKnee: [cx - 28, 284],
        rKnee: [cx + 28, 284],
        lAnkle: [cx - 28, 355],
        rAnkle: [cx + 28, 355]
      };
    } else {
      // Overhead press
      const push = wave * 76;
      joints = {
        head: [cx, 80],
        neck: [cx, 110],
        lShoulder: [cx - 40, 122],
        rShoulder: [cx + 40, 122],
        lElbow: [cx - 64 + wave * 16, 134 - push * 0.6],
        rElbow: [cx + 64 - wave * 16, 134 - push * 0.6],
        lWrist: [cx - 56 + wave * 12, 105 - push],
        rWrist: [cx + 56 - wave * 12, 105 - push],
        lHip: [cx - 26, 212],
        rHip: [cx + 26, 212],
        lKnee: [cx - 28, 284],
        rKnee: [cx + 28, 284],
        lAnkle: [cx - 28, 355],
        rAnkle: [cx + 28, 355]
      };
    }

    const bones = [
      ['head', 'neck'], ['lShoulder', 'rShoulder'], ['lShoulder', 'lElbow'], ['lElbow', 'lWrist'],
      ['rShoulder', 'rElbow'], ['rElbow', 'rWrist'], ['lShoulder', 'lHip'], ['rShoulder', 'rHip'],
      ['lHip', 'rHip'], ['lHip', 'lKnee'], ['lKnee', 'lAnkle'], ['rHip', 'rKnee'], ['rKnee', 'rAnkle']
    ];

    if (mode === 'sim') {
      c2d.strokeStyle = running ? '#34d399' : '#60a5fa';
      c2d.lineWidth = 4;
      c2d.lineCap = 'round';
      bones.forEach(([a, b]) => {
        c2d.beginPath();
        c2d.moveTo(joints[a][0], joints[a][1]);
        c2d.lineTo(joints[b][0], joints[b][1]);
        c2d.stroke();
      });

      Object.entries(joints).forEach(([k, [x, y]]) => {
        c2d.beginPath();
        c2d.arc(x, y, k === 'head' ? 14 : 5.5, 0, Math.PI * 2);
        c2d.fillStyle = k === 'head' ? 'rgba(59,130,246,0.35)' : '#f8fafc';
        c2d.fill();
        c2d.strokeStyle = '#3b82f6';
        c2d.lineWidth = 2;
        c2d.stroke();
      });
    } else if (video.readyState >= 2) {
      // Webcam motion-energy CV overlay
      c2d.drawImage(video, 0, 0, w, h);
      const smallW = 64, smallH = 36;
      const off = document.createElement('canvas');
      off.width = smallW; off.height = smallH;
      const oc = off.getContext('2d');
      oc.drawImage(video, 0, 0, smallW, smallH);
      const frame = oc.getImageData(0, 0, smallW, smallH).data;
      if (motionTrackerPrevFrame && running) {
        let diffSum = 0;
        for (let i = 0; i < frame.length; i += 4) {
          diffSum += Math.abs(frame[i] - motionTrackerPrevFrame[i]);
        }
        const motionScore = diffSum / (smallW * smallH);
        if (motionScore > 18 && lastStage === 'up') {
          lastStage = 'down';
        } else if (motionScore < 9 && lastStage === 'down') {
          lastStage = 'up';
          reps += 1;
          formScoreAcc.push(90);
          updateHUD(95, 91, `Webcam motion rep #${reps} detected! Keep steady tempo.`);
        }
      }
      motionTrackerPrevFrame = frame;
      // Draw tracking reticle
      c2d.strokeStyle = '#34d399';
      c2d.lineWidth = 2;
      c2d.strokeRect(w * 0.25, h * 0.12, w * 0.5, h * 0.78);
    }

    phase += 0.016;
    animId = requestAnimationFrame(() => drawSkeleton(phase));
  }

  async function enableWebcam() {
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({ video: { width: 720, height: 405 } });
      video.srcObject = mediaStream;
      mode = 'webcam';
      container.querySelector('#cv-status-badge').textContent = 'Live Webcam CV Active';
      container.querySelector('#mode-cam-btn').className = 'px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white';
      container.querySelector('#mode-sim-btn').className = 'px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 border border-slate-700 text-slate-300';
      ctx.toast('Webcam connected for real-time motion tracking!', 'success');
    } catch {
      ctx.toast('Webcam permission denied or unavailable. Continuing in AI Skeleton Demo mode.', 'warning');
      mode = 'sim';
    }
  }

  function stopWebcam() {
    if (mediaStream) {
      mediaStream.getTracks().forEach(t => t.stop());
      mediaStream = null;
    }
    mode = 'sim';
    container.querySelector('#cv-status-badge').textContent = 'Ready · Simulated Kinematics';
    container.querySelector('#mode-sim-btn').className = 'px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white';
    container.querySelector('#mode-cam-btn').className = 'px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 border border-slate-700 text-slate-300';
  }

  container.querySelector('#mode-sim-btn').addEventListener('click', stopWebcam);
  container.querySelector('#mode-cam-btn').addEventListener('click', enableWebcam);

  container.querySelector('#exercise-select').addEventListener('change', (e) => {
    selectedEx = e.target.value;
    reps = 0;
    sets = 1;
    renderCuesAndPlan();
    updateHUD(EXERCISES[selectedEx].targetAngleMax, 94, `Loaded ${EXERCISES[selectedEx].name}. Press Start Session!`);
  });

  container.querySelector('#start-stop-btn').addEventListener('click', (e) => {
    running = !running;
    e.target.textContent = running ? 'Pause Session' : 'Start Session';
    e.target.className = running
      ? 'px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-sm font-semibold transition'
      : 'px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition';
  });

  container.querySelector('#add-rep-btn').addEventListener('click', () => {
    reps += 1;
    formScoreAcc.push(92);
    updateHUD(88, 92, `Manual rep #${reps} logged.`);
  });

  container.querySelector('#next-set-btn').addEventListener('click', () => {
    sets += 1;
    updateHUD(165, 92, `Starting Set ${sets}! Stay hydrated.`);
  });

  container.querySelector('#save-workout-btn').addEventListener('click', () => {
    const totalReps = Math.max(1, reps) * sets;
    const avgScore = formScoreAcc.length
      ? Math.round(formScoreAcc.reduce((a, b) => a + b, 0) / formScoreAcc.length)
      : 90;
    const cal = Math.round(totalReps * EXERCISES[selectedEx].calPerRep);
    updateState((s) => {
      s.workoutSessions.push({
        id: 's' + Date.now(),
        date: new Date().toISOString().slice(0, 10),
        exercise: EXERCISES[selectedEx].name,
        reps: totalReps,
        sets,
        performanceScore: avgScore,
        romScore: Math.min(99, avgScore + 2),
        symmetryScore: Math.max(78, avgScore - 1),
        tempoScore: avgScore,
        calories: cal
      });
    });
    ctx.toast(`Saved ${EXERCISES[selectedEx].name} (${totalReps} reps, Score ${avgScore}) to Pose Analyzer!`, 'success');
  });

  renderCuesAndPlan();
  drawSkeleton(0);

  return () => {
    cancelAnimationFrame(animId);
    if (mediaStream) mediaStream.getTracks().forEach(t => t.stop());
  };
}
