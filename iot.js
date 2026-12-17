import { getState, updateState } from '../state.js';

export function renderIoT(container, ctx) {
  const state = getState();
  const iot = state.iotDevices;
  let restRemaining = iot.cableMachine.restSec || 60;
  let restTimerId = null;
  let waveTick = 0;
  let animId = null;
  const mqttLogs = [
    `[MQTT] unlox/gym/cable/load -> ${iot.cableMachine.resistanceKg}kg (AI Auto-Adjust: ${iot.cableMachine.autoAdjust ? 'ON' : 'OFF'})`,
    `[MQTT] unlox/gym/hr_strap/bpm -> ${iot.treadmill.heartRate} bpm (Zone 3 Aerobic)`,
    `[Node-RED] Optimal rest window calculated: ${iot.cableMachine.restSec}s based on HRV recovery`
  ];

  container.innerHTML = `
    <div class="space-y-6 animate-fade-in">
      <!-- Top Connected Devices -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="glass-card p-5 space-y-3">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-cyan-400">Smart Cable Machine</span>
            <span class="px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/15 text-emerald-400 font-semibold">MQTT Connected</span>
          </div>
          <div class="flex items-baseline justify-between">
            <div class="text-3xl font-black text-white"><span id="cable-kg-val">${iot.cableMachine.resistanceKg}</span> <span class="text-sm font-normal text-slate-400">kg</span></div>
            <label class="flex items-center gap-1.5 text-xs cursor-pointer">
              <input id="auto-adjust-toggle" type="checkbox" ${iot.cableMachine.autoAdjust ? 'checked' : ''} class="accent-emerald-500" />
              <span class="text-slate-300">AI Auto-Load</span>
            </label>
          </div>
          <input id="cable-slider" type="range" min="5" max="100" step="2.5" value="${iot.cableMachine.resistanceKg}" class="w-full accent-blue-500" />
          <div class="flex justify-between text-[11px] text-slate-400">
            <span>5 kg</span>
            <span>AI Target RPE 8.0</span>
            <span>100 kg</span>
          </div>
        </div>

        <div class="glass-card p-5 space-y-3">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-blue-400">Connected Treadmill</span>
            <span class="px-2 py-0.5 rounded-full text-[10px] bg-blue-500/15 text-blue-400 font-semibold">HR Sync</span>
          </div>
          <div class="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label class="text-slate-400 block mb-1">Speed (km/h)</label>
              <input id="treadmill-speed" type="number" step="0.5" min="1" max="22" value="${iot.treadmill.speedKmh}" class="w-full px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 font-bold" />
            </div>
            <div>
              <label class="text-slate-400 block mb-1">Incline (%)</label>
              <input id="treadmill-incline" type="number" step="0.5" min="0" max="15" value="${iot.treadmill.inclinePct}" class="w-full px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 font-bold" />
            </div>
          </div>
          <div class="flex items-center justify-between pt-1 text-xs">
            <span class="text-slate-400">Live Heart Rate:</span>
            <span id="live-hr" class="font-bold text-rose-400">${iot.treadmill.heartRate} bpm</span>
          </div>
        </div>

        <div class="glass-card p-5 space-y-3">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-emerald-400">Optimal AI Rest Timer</span>
            <span class="px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-slate-300">Dumbbells: ${iot.smartDumbbells.weightKg}kg (${iot.smartDumbbells.batteryPct}%)</span>
          </div>
          <div class="flex items-center justify-between">
            <div id="rest-display" class="text-3xl font-black font-mono text-white">${restRemaining}s</div>
            <div class="flex gap-2">
              <button id="start-rest-btn" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">Start Rest</button>
              <button id="ai-adapt-btn" class="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold">AI Adapt</button>
            </div>
          </div>
          <p class="text-[11px] text-slate-400">AI recommends 60–75s rest for hypertrophy based on current heart-rate recovery slope.</p>
        </div>
      </div>

      <!-- Waveform + MQTT Log -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div class="glass-card p-5 lg:col-span-2 space-y-3">
          <div class="flex items-center justify-between">
            <div>
              <h3 class="text-sm font-bold">Live Power Output &amp; Heart Rate Telemetry</h3>
              <p class="text-xs text-slate-400">Real-time sensor fusion stream (Watts vs. BPM)</p>
            </div>
            <span id="power-readout" class="text-xs font-mono text-emerald-400 font-bold">245 W</span>
          </div>
          <canvas id="iot-wave-canvas" width="680" height="190" class="w-full h-48 rounded-xl bg-slate-950 border border-slate-800"></canvas>
        </div>

        <div class="glass-card p-5 flex flex-col">
          <div class="flex items-center justify-between mb-2">
            <h3 class="text-sm font-bold">MQTT / Node-RED Event Stream</h3>
            <span class="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
          </div>
          <div id="mqtt-log-box" class="flex-1 bg-slate-950 rounded-xl border border-slate-800 p-3 font-mono text-[11px] text-emerald-300 space-y-1.5 max-h-48 overflow-y-auto">
            ${mqttLogs.map(l => `<div>${l}</div>`).join('')}
          </div>
        </div>
      </div>
    </div>
  `;

  function pushMqtt(msg) {
    const box = container.querySelector('#mqtt-log-box');
    if (!box) return;
    const div = document.createElement('div');
    div.textContent = `[${new Date().toLocaleTimeString([], { hour12: false })}] ${msg}`;
    box.prepend(div);
  }

  container.querySelector('#cable-slider').addEventListener('input', (e) => {
    const val = Number(e.target.value);
    container.querySelector('#cable-kg-val').textContent = val;
    updateState(s => { s.iotDevices.cableMachine.resistanceKg = val; });
    pushMqtt(`unlox/gym/cable/load -> ${val}kg`);
  });

  container.querySelector('#auto-adjust-toggle').addEventListener('change', (e) => {
    updateState(s => { s.iotDevices.cableMachine.autoAdjust = e.target.checked; });
    pushMqtt(`unlox/gym/cable/auto_adjust -> ${e.target.checked ? 'ENABLED' : 'MANUAL'}`);
  });

  container.querySelector('#treadmill-speed').addEventListener('change', (e) => {
    const speed = Number(e.target.value);
    const hr = Math.min(182, Math.round(95 + speed * 4.5));
    updateState(s => {
      s.iotDevices.treadmill.speedKmh = speed;
      s.iotDevices.treadmill.heartRate = hr;
    });
    container.querySelector('#live-hr').textContent = `${hr} bpm`;
    pushMqtt(`unlox/gym/treadmill/speed -> ${speed}km/h (HR ${hr}bpm)`);
  });

  container.querySelector('#treadmill-incline').addEventListener('change', (e) => {
    const inc = Number(e.target.value);
    updateState(s => { s.iotDevices.treadmill.inclinePct = inc; });
    pushMqtt(`unlox/gym/treadmill/incline -> ${inc}%`);
  });

  container.querySelector('#start-rest-btn').addEventListener('click', () => {
    clearInterval(restTimerId);
    restRemaining = getState().iotDevices.cableMachine.restSec || 60;
    container.querySelector('#rest-display').textContent = `${restRemaining}s`;
    restTimerId = setInterval(() => {
      restRemaining -= 1;
      const el = container.querySelector('#rest-display');
      if (!el) { clearInterval(restTimerId); return; }
      el.textContent = `${Math.max(0, restRemaining)}s`;
      if (restRemaining <= 0) {
        clearInterval(restTimerId);
        ctx.toast('Rest complete! Next set ready.', 'success');
        pushMqtt('unlox/gym/rest -> COMPLETE');
      }
    }, 1000);
  });

  container.querySelector('#ai-adapt-btn').addEventListener('click', () => {
    const cur = getState().iotDevices.cableMachine.resistanceKg;
    const hr = getState().iotDevices.treadmill.heartRate;
    const nextLoad = hr > 145 ? Math.max(10, cur - 2.5) : Math.min(95, cur + 2.5);
    const nextRest = hr > 145 ? 75 : 60;
    updateState(s => {
      s.iotDevices.cableMachine.resistanceKg = nextLoad;
      s.iotDevices.cableMachine.restSec = nextRest;
    });
    container.querySelector('#cable-slider').value = nextLoad;
    container.querySelector('#cable-kg-val').textContent = nextLoad;
    container.querySelector('#rest-display').textContent = `${nextRest}s`;
    pushMqtt(`AI-Adapt: Load adjusted to ${nextLoad}kg, Rest ${nextRest}s (HR ${hr}bpm)`);
    ctx.toast(`AI calibrated load to ${nextLoad} kg and rest to ${nextRest}s`, 'info');
  });

  const waveCanvas = container.querySelector('#iot-wave-canvas');
  const wctx = waveCanvas.getContext('2d');
  function drawWave() {
    const w = waveCanvas.width;
    const h = waveCanvas.height;
    wctx.fillStyle = '#020617';
    wctx.fillRect(0, 0, w, h);

    // Power wave (emerald)
    wctx.strokeStyle = '#10b981';
    wctx.lineWidth = 2.5;
    wctx.beginPath();
    for (let x = 0; x < w; x += 4) {
      const y = h * 0.55 + Math.sin(x * 0.025 + waveTick) * 32 + Math.cos(x * 0.06 - waveTick * 1.4) * 10;
      if (x === 0) wctx.moveTo(x, y); else wctx.lineTo(x, y);
    }
    wctx.stroke();

    // HR wave (blue)
    wctx.strokeStyle = '#3b82f6';
    wctx.lineWidth = 2;
    wctx.beginPath();
    for (let x = 0; x < w; x += 4) {
      const y = h * 0.4 + Math.sin(x * 0.018 + waveTick * 0.7) * 20;
      if (x === 0) wctx.moveTo(x, y); else wctx.lineTo(x, y);
    }
    wctx.stroke();

    const watts = Math.round(215 + Math.sin(waveTick * 1.5) * 38 + getState().iotDevices.cableMachine.resistanceKg * 1.2);
    const pr = container.querySelector('#power-readout');
    if (pr) pr.textContent = `${watts} W`;

    waveTick += 0.06;
    animId = requestAnimationFrame(drawWave);
  }
  drawWave();

  return () => {
    clearInterval(restTimerId);
    cancelAnimationFrame(animId);
  };
}
