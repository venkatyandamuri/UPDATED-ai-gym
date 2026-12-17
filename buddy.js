import { getState, updateState, getAISettings } from '../state.js';

function clientSentiment(text) {
  const t = text.toLowerCase();
  if (/(tired|exhausted|sleepy|drained|fatigue)/.test(t)) return 'Fatigued';
  if (/(skip|lazy|unmotivated|cant|can't|quit|bored)/.test(t)) return 'Low Motivation';
  if (/(sore|pain|hurt|ache|stiff)/.test(t)) return 'Sore / Recovering';
  if (/(stressed|anxious|busy|overwhelmed)/.test(t)) return 'Stressed';
  if (/(great|pumped|ready|strong|excited|awesome|pr)/.test(t)) return 'Energized';
  return 'Focused';
}

function clientReply(text, sentiment, name) {
  if (sentiment === 'Fatigued') return `I hear you, ${name}. Let's swap today's heavy lift for a 20-min mobility + light Zone 2 walk so you recover without breaking your streak.`;
  if (sentiment === 'Low Motivation') return `Start with just a 5-minute warm-up in the AI Trainer, ${name}. Once Set 1 finishes, momentum takes over!`;
  if (sentiment === 'Sore / Recovering') return `Dial IoT resistance down 20% today and chase clean form & symmetry scores rather than max weight.`;
  if (sentiment === 'Stressed') return `A focused 25-minute lift is one of the best cortisol resets. Breathe 4-4-4 between sets!`;
  if (sentiment === 'Energized') return `Love the energy, ${name}! Let's push for a 92+ Performance Score in the AI Gym Trainer today!`;
  return `Locked in, ${name}! Stay steady on tempo and remember your post-workout protein window.`;
}

export function renderBuddy(container, ctx) {
  const state = getState();
  const messages = state.buddyMessages || [];
  const lastAi = [...messages].reverse().find(m => m.sender === 'ai');
  const currentSentiment = lastAi?.sentiment || 'Encouraging';

  const quickPrompts = [
    "I'm feeling exhausted after work today",
    "Ready to crush a PR! Let's go!",
    "My legs are super sore from squats",
    "I feel unmotivated and want to skip"
  ];

  container.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
      <!-- Chat Column -->
      <div class="glass-card p-5 lg:col-span-2 flex flex-col h-[580px]">
        <div class="flex items-center justify-between pb-3 border-b border-slate-800">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center font-bold text-white">AI</div>
            <div>
              <h2 class="text-base font-bold">Virtual Gym Buddy</h2>
              <p class="text-xs text-slate-400">Sentiment-aware motivational companion &amp; adaptive coach</p>
            </div>
          </div>
          <span class="px-2.5 py-1 rounded-full text-xs font-semibold bg-violet-500/15 border border-violet-500/30 text-violet-300">
            Mood: ${currentSentiment}
          </span>
        </div>

        <div id="buddy-messages" class="flex-1 overflow-y-auto py-4 space-y-3 pr-1">
          ${messages.map(m => `
            <div class="flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}">
              <div class="max-w-[82%] rounded-2xl px-4 py-3 text-sm ${m.sender === 'user'
                ? 'bg-blue-600 text-white rounded-br-sm'
                : 'bg-slate-800/90 border border-slate-700/70 text-slate-100 rounded-bl-sm'}">
                <p class="leading-relaxed">${m.text}</p>
                <div class="mt-1.5 flex items-center justify-between gap-4 text-[10px] opacity-75">
                  <span>${m.timestamp || ''}</span>
                  ${m.sentiment ? `<span class="px-1.5 py-0.5 rounded bg-black/25">${m.sentiment}</span>` : ''}
                </div>
              </div>
            </div>
          `).join('')}
        </div>

        <div class="pt-3 border-t border-slate-800 space-y-2.5">
          <div class="flex flex-wrap gap-1.5">
            ${quickPrompts.map(q => `
              <button data-quick-prompt="${q}" class="px-2.5 py-1 rounded-full bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] text-slate-300 transition">
                ${q}
              </button>
            `).join('')}
          </div>
          <form id="buddy-form" class="flex gap-2">
            <input id="buddy-input" required placeholder="Tell your AI Gym Buddy how you're feeling today..." class="flex-1 px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm" />
            <button type="submit" class="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition">Send</button>
          </form>
        </div>
      </div>

      <!-- Sentiment Telemetry Panel -->
      <div class="space-y-4">
        <div class="glass-card p-5 space-y-3">
          <h3 class="text-sm font-bold text-violet-400 uppercase tracking-wider">Sentiment &amp; Readiness</h3>
          <p class="text-xs text-slate-400">Your companion continuously tracks emotional cues to adjust coaching tone, rest recommendations, and workout intensity.</p>
          <div class="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60">
            <div class="text-xs text-slate-400">Latest Detected State</div>
            <div class="text-lg font-bold text-white mt-0.5">${currentSentiment}</div>
          </div>
          <div class="space-y-2 text-xs">
            <div class="font-semibold text-slate-300">Recent Emotional Timeline</div>
            ${messages.filter(m => m.sentiment).slice(-5).reverse().map(m => `
              <div class="flex items-center justify-between p-2 rounded-lg bg-slate-800/40">
                <span class="text-slate-300">${m.sentiment}</span>
                <span class="text-slate-500">${m.timestamp || 'Now'}</span>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="glass-card p-5 space-y-2">
          <h3 class="text-sm font-bold">Quick Recovery Actions</h3>
          <button id="buddy-to-habits" class="w-full py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-left flex justify-between">
            <span>Check Habit Skip-Risk Predictor</span><span>&rarr;</span>
          </button>
          <button id="buddy-to-trainer" class="w-full py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-left flex justify-between">
            <span>Launch 5-Min Warmup in Trainer</span><span>&rarr;</span>
          </button>
        </div>
      </div>
    </div>
  `;

  const msgBox = container.querySelector('#buddy-messages');
  msgBox.scrollTop = msgBox.scrollHeight;

  async function sendBuddyMessage(text) {
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userSentiment = clientSentiment(text);

    updateState(s => {
      s.buddyMessages.push({
        id: 'u' + Date.now(),
        sender: 'user',
        text,
        sentiment: userSentiment,
        timestamp: now
      });
    });
    renderBuddy(container, ctx);

    let replyText = clientReply(text, userSentiment, getState().profile.name);
    let replySentiment = userSentiment;

    try {
      const aiCfg = getAISettings();
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          mode: 'buddy',
          apiKey: aiCfg.apiKey || '',
          provider: aiCfg.provider || 'gemini'
        })
      });
      if (res.ok) {
        const data = await res.json();
        replyText = data.reply;
        replySentiment = data.sentiment || userSentiment;
      }
    } catch { /* fallback */ }

    updateState(s => {
      s.buddyMessages.push({
        id: 'a' + Date.now(),
        sender: 'ai',
        text: replyText,
        sentiment: replySentiment,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });
    });
    renderBuddy(container, ctx);
  }

  container.querySelector('#buddy-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = container.querySelector('#buddy-input');
    const txt = input.value.trim();
    if (!txt) return;
    sendBuddyMessage(txt);
  });

  container.querySelectorAll('[data-quick-prompt]').forEach(b => {
    b.addEventListener('click', () => sendBuddyMessage(b.dataset.quickPrompt));
  });

  container.querySelector('#buddy-to-habits').addEventListener('click', () => ctx.navigate('habits'));
  container.querySelector('#buddy-to-trainer').addEventListener('click', () => ctx.navigate('trainer'));
}
