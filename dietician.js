import { getState, updateState, calculateMetrics, getAISettings } from '../state.js';

const MEAL_LIBRARY = {
  balanced: [
    { name: 'Protein Oats, Whey & Blueberries', mealType: 'Breakfast', calories: 440, protein: 34, carbs: 52, fat: 9 },
    { name: 'Grilled Chicken, Quinoa & Avocado Bowl', mealType: 'Lunch', calories: 610, protein: 48, carbs: 58, fat: 18 },
    { name: 'Greek Yogurt & Roasted Almonds', mealType: 'Snack', calories: 250, protein: 20, carbs: 14, fat: 12 },
    { name: 'Salmon, Sweet Potato & Steamed Broccoli', mealType: 'Dinner', calories: 590, protein: 44, carbs: 52, fat: 21 }
  ],
  vegetarian: [
    { name: 'Paneer Bhurji & Multigrain Toast', mealType: 'Breakfast', calories: 430, protein: 28, carbs: 42, fat: 15 },
    { name: 'Chickpea, Tofu & Brown Rice Power Bowl', mealType: 'Lunch', calories: 580, protein: 34, carbs: 68, fat: 16 },
    { name: 'Whey / Plant Protein Shake + Banana', mealType: 'Snack', calories: 260, protein: 28, carbs: 32, fat: 3 },
    { name: 'Lentil Dal, Millet & Stir-Fried Veggies', mealType: 'Dinner', calories: 520, protein: 29, carbs: 64, fat: 12 }
  ],
  high_protein: [
    { name: 'Egg White Omelette & Turkey Bacon Wrap', mealType: 'Breakfast', calories: 420, protein: 44, carbs: 28, fat: 13 },
    { name: 'Double Chicken Breast & Jasmine Rice', mealType: 'Lunch', calories: 640, protein: 62, carbs: 64, fat: 10 },
    { name: 'Cottage Cheese & Chia Berry Cup', mealType: 'Snack', calories: 270, protein: 28, carbs: 16, fat: 9 },
    { name: 'Lean Steak / Grilled Fish & Asparagus', mealType: 'Dinner', calories: 560, protein: 52, carbs: 24, fat: 24 }
  ],
  keto: [
    { name: 'Avocado, 3 Eggs & Spinach Scramble', mealType: 'Breakfast', calories: 480, protein: 26, carbs: 7, fat: 38 },
    { name: 'Herb Chicken Caesar Salad (No Croutons)', mealType: 'Lunch', calories: 540, protein: 44, carbs: 8, fat: 36 },
    { name: 'Macadamia Nuts & Whey Isolate Shake', mealType: 'Snack', calories: 310, protein: 26, carbs: 4, fat: 22 },
    { name: 'Garlic Butter Salmon & Zucchini Noodles', mealType: 'Dinner', calories: 570, protein: 42, carbs: 9, fat: 40 }
  ]
};

const GROCERY_MAP = {
  balanced: ['Rolled Oats (500g)', 'Whey Protein Powder', 'Blueberries', 'Chicken Breast (1kg)', 'Quinoa (500g)', 'Avocados (3)', 'Greek Yogurt', 'Raw Almonds', 'Salmon Fillets (600g)', 'Sweet Potatoes & Broccoli'],
  vegetarian: ['Fresh Paneer / Tofu (600g)', 'Multigrain Bread', 'Chickpeas & Lentils', 'Brown Rice & Millet', 'Plant/Whey Protein', 'Bananas', 'Bell Peppers & Spinach', 'Olive Oil & Spices'],
  high_protein: ['Egg Whites & Whole Eggs', 'Turkey Bacon / Lean Chicken (1.5kg)', 'Jasmine Rice', 'Low-Fat Cottage Cheese', 'Chia Seeds & Berries', 'Lean Sirloin / White Fish', 'Asparagus & Greens'],
  keto: ['Pasture-Raised Eggs (12)', 'Avocados (4)', 'Baby Spinach & Romaine', 'Chicken Thighs / Breast', 'Parmesan & Olive Oil', 'Macadamia Nuts', 'Salmon Fillets', 'Zucchini & Garlic Butter']
};

export function renderDietician(container, ctx) {
  const state = getState();
  const pref = state.profile.dietaryPref || 'balanced';
  const metrics = calculateMetrics(state.profile);
  const meals = state.loggedMeals || [];
  const plan = MEAL_LIBRARY[pref] || MEAL_LIBRARY.balanced;
  const groceries = GROCERY_MAP[pref] || GROCERY_MAP.balanced;

  const totals = meals.reduce((acc, m) => ({
    calories: acc.calories + Number(m.calories || 0),
    protein: acc.protein + Number(m.protein || 0),
    carbs: acc.carbs + Number(m.carbs || 0),
    fat: acc.fat + Number(m.fat || 0)
  }), { calories: 0, protein: 0, carbs: 0, fat: 0 });

  container.innerHTML = `
    <div class="space-y-6 animate-fade-in">
      <!-- Top Macro & BMI Bar -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div class="glass-card p-4">
          <div class="text-xs text-slate-400">BMI &amp; Energy Target</div>
          <div class="mt-1 flex items-baseline gap-2">
            <span class="text-2xl font-black text-white">${metrics.bmi}</span>
            <span class="text-xs text-emerald-400 font-semibold">${metrics.bmiCategory}</span>
          </div>
          <div class="text-[11px] text-slate-400 mt-1">BMR ${metrics.bmr} · TDEE ${metrics.tdee} kcal</div>
        </div>

        ${[
          { label: 'Calories', cur: totals.calories, max: metrics.targetCalories, unit: 'kcal', color: 'bg-blue-500' },
          { label: 'Protein', cur: totals.protein, max: metrics.proteinG, unit: 'g', color: 'bg-emerald-500' },
          { label: 'Carbs / Fat', cur: totals.carbs, max: metrics.carbsG, unit: `g · Fat ${totals.fat}/${metrics.fatG}g`, color: 'bg-amber-500' }
        ].map(bar => {
          const pct = Math.min(100, Math.round((bar.cur / Math.max(1, bar.max)) * 100));
          return `
            <div class="glass-card p-4">
              <div class="flex justify-between text-xs text-slate-400">
                <span>${bar.label}</span>
                <span class="text-white font-semibold">${bar.cur} / ${bar.max} ${bar.unit}</span>
              </div>
              <div class="mt-3 h-2 rounded-full bg-slate-800 overflow-hidden">
                <div class="h-full ${bar.color} rounded-full transition-all" style="width:${pct}%"></div>
              </div>
              <div class="mt-1.5 text-[11px] text-slate-400">${pct}% of daily target</div>
            </div>
          `;
        }).join('')}
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Meal Plan + Logger -->
        <div class="lg:col-span-2 space-y-6">
          <div class="glass-card p-5 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 class="text-base font-bold">AI Personalized Meal Plan</h2>
                <p class="text-xs text-slate-400">Tailored for <strong class="text-white">${state.profile.goal.replace('_', ' ')}</strong> (${metrics.targetCalories} kcal target)</p>
              </div>
              <select id="diet-pref-select" class="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-semibold">
                <option value="balanced" ${pref === 'balanced' ? 'selected' : ''}>Balanced High-Performance</option>
                <option value="vegetarian" ${pref === 'vegetarian' ? 'selected' : ''}>Vegetarian Protein</option>
                <option value="high_protein" ${pref === 'high_protein' ? 'selected' : ''}>Max Lean Protein</option>
                <option value="keto" ${pref === 'keto' ? 'selected' : ''}>Low-Carb / Keto</option>
              </select>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              ${plan.map((m, idx) => `
                <div class="p-3.5 rounded-xl bg-slate-800/50 border border-slate-700/60 flex flex-col justify-between gap-2">
                  <div>
                    <div class="flex items-center justify-between text-[11px]">
                      <span class="px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-400 font-semibold">${m.mealType}</span>
                      <span class="font-bold text-white">${m.calories} kcal</span>
                    </div>
                    <div class="font-semibold text-sm text-white mt-2">${m.name}</div>
                    <div class="text-[11px] text-slate-400 mt-1">P: ${m.protein}g · C: ${m.carbs}g · F: ${m.fat}g</div>
                  </div>
                  <button data-quick-log="${idx}" class="mt-1 py-1.5 px-3 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-300 text-xs font-semibold transition">
                    + Log Meal
                  </button>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Logged Meals & Custom Add -->
          <div class="glass-card p-5 space-y-4">
            <div class="flex items-center justify-between">
              <h3 class="text-sm font-bold">Today's Nutrition Log</h3>
              <button id="clear-meals-btn" class="text-xs text-rose-400 hover:underline">Clear Today</button>
            </div>
            <form id="custom-meal-form" class="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs">
              <input name="name" required placeholder="Custom meal name" class="col-span-2 px-3 py-2 rounded-lg bg-slate-800 border border-slate-700" />
              <input name="calories" type="number" required placeholder="kcal" class="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700" />
              <input name="protein" type="number" required placeholder="Protein (g)" class="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700" />
              <input name="carbs" type="number" placeholder="Carbs (g)" value="25" class="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700" />
              <button type="submit" class="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold">Add</button>
            </form>
            <div class="space-y-2 max-h-48 overflow-y-auto">
              ${meals.length === 0 ? '<p class="text-xs text-slate-400">No meals logged yet today.</p>' : meals.map(m => `
                <div class="p-2.5 rounded-lg bg-slate-800/40 border border-slate-800 flex items-center justify-between text-xs">
                  <div>
                    <span class="font-semibold text-white">${m.name}</span>
                    <span class="text-slate-400 ml-2">(${m.mealType || 'Custom'})</span>
                  </div>
                  <div class="flex items-center gap-3">
                    <span class="text-slate-300">${m.calories} kcal · P ${m.protein}g</span>
                    <button data-del-meal="${m.id}" class="text-rose-400 hover:text-rose-300 font-bold">&times;</button>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <!-- Right: Smart Grocery List + Dietician NLP Chatbot -->
        <div class="space-y-6">
          <div class="glass-card p-5 space-y-3">
            <div class="flex items-center justify-between">
              <h3 class="text-sm font-bold">Auto-Generated Grocery List</h3>
              <button id="copy-grocery-btn" class="text-xs text-blue-400 hover:underline">Copy List</button>
            </div>
            <div class="space-y-1.5 max-h-52 overflow-y-auto pr-1 text-xs">
              ${groceries.map(item => {
                const checked = Boolean(state.groceryChecked[item]);
                return `
                  <label class="flex items-center gap-2.5 p-2 rounded-lg hover:bg-slate-800/50 cursor-pointer">
                    <input type="checkbox" data-grocery="${item}" ${checked ? 'checked' : ''} class="rounded accent-emerald-500" />
                    <span class="${checked ? 'line-through text-slate-500' : 'text-slate-200'}">${item}</span>
                  </label>
                `;
              }).join('')}
            </div>
          </div>

          <div class="glass-card p-5 flex flex-col h-80">
            <div class="flex items-center justify-between mb-2">
              <h3 class="text-sm font-bold text-emerald-400">NLP Dietician Coach</h3>
              <span class="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">AI Active</span>
            </div>
            <div id="diet-chat-box" class="flex-1 overflow-y-auto space-y-2 text-xs pr-1 mb-3">
              <div class="p-2.5 rounded-xl bg-slate-800/80 text-slate-200">
                Ask me about high-protein swaps, pre/post-workout meals, or calorie deficits!
              </div>
            </div>
            <form id="diet-chat-form" class="flex gap-2">
              <input id="diet-chat-input" placeholder="e.g. Vegetarian protein swaps?" class="flex-1 px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs" />
              <button type="submit" class="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">Ask</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#diet-pref-select').addEventListener('change', (e) => {
    updateState(s => { s.profile.dietaryPref = e.target.value; });
    renderDietician(container, ctx);
  });

  container.querySelectorAll('[data-quick-log]').forEach(btn => {
    btn.addEventListener('click', () => {
      const meal = plan[Number(btn.dataset.quickLog)];
      updateState(s => {
        s.loggedMeals.push({ ...meal, id: 'm' + Date.now() });
      });
      ctx.toast(`Logged ${meal.name} (${meal.calories} kcal)`, 'success');
      renderDietician(container, ctx);
    });
  });

  container.querySelector('#custom-meal-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    updateState(s => {
      s.loggedMeals.push({
        id: 'm' + Date.now(),
        name: String(fd.get('name')),
        mealType: 'Custom',
        calories: Number(fd.get('calories')) || 0,
        protein: Number(fd.get('protein')) || 0,
        carbs: Number(fd.get('carbs')) || 0,
        fat: 8
      });
    });
    renderDietician(container, ctx);
  });

  container.querySelectorAll('[data-del-meal]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.delMeal;
      updateState(s => { s.loggedMeals = s.loggedMeals.filter(m => m.id !== id); });
      renderDietician(container, ctx);
    });
  });

  container.querySelector('#clear-meals-btn').addEventListener('click', () => {
    updateState(s => { s.loggedMeals = []; });
    renderDietician(container, ctx);
  });

  container.querySelectorAll('[data-grocery]').forEach(cb => {
    cb.addEventListener('change', () => {
      const item = cb.dataset.grocery;
      updateState(s => { s.groceryChecked[item] = cb.checked; });
      renderDietician(container, ctx);
    });
  });

  container.querySelector('#copy-grocery-btn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(groceries.join('\n'));
      ctx.toast('Grocery list copied to clipboard!', 'success');
    } catch {
      ctx.toast('Grocery list ready.', 'info');
    }
  });

  const chatBox = container.querySelector('#diet-chat-box');
  container.querySelector('#diet-chat-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = container.querySelector('#diet-chat-input');
    const msg = input.value.trim();
    if (!msg) return;
    input.value = '';
    chatBox.innerHTML += `<div class="p-2.5 rounded-xl bg-blue-600/25 border border-blue-500/30 text-blue-100 ml-6">${msg}</div>`;
    chatBox.scrollTop = chatBox.scrollHeight;

    let reply = `For your ${metrics.targetCalories} kcal target, aim for ${metrics.proteinG}g protein/day split across 4 meals.`;
    try {
      const aiCfg = getAISettings();
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg, mode: 'dietician', apiKey: aiCfg.apiKey || '', provider: aiCfg.provider || 'gemini' })
      });
      if (res.ok) {
        const data = await res.json();
        reply = data.reply;
      }
    } catch { /* fallback above */ }

    chatBox.innerHTML += `<div class="p-2.5 rounded-xl bg-slate-800/90 text-slate-200 mr-4">${reply}</div>`;
    chatBox.scrollTop = chatBox.scrollHeight;
  });
}
