// Shared Application State & Fitness Intelligence Formulas

const LOCAL_STORAGE_KEY = 'unlox_fitness_state_v1';
const SETTINGS_STORAGE_KEY = 'unlox_ai_settings_v1';

export const DEFAULT_STATE = {
  profile: {
    name: 'Alex',
    age: 26,
    gender: 'male',
    heightCm: 176,
    weightKg: 74,
    goal: 'muscle_gain',
    activityLevel: 'moderate',
    dietaryPref: 'balanced'
  },
  workoutSessions: [
    { id: 's1', date: '2026-12-11', exercise: 'Barbell Squat', reps: 32, sets: 4, performanceScore: 86, romScore: 88, symmetryScore: 85, tempoScore: 84, calories: 240 },
    { id: 's2', date: '2026-12-13', exercise: 'Push-Ups', reps: 45, sets: 3, performanceScore: 91, romScore: 90, symmetryScore: 93, tempoScore: 89, calories: 165 },
    { id: 's3', date: '2026-12-15', exercise: 'Bicep Curls', reps: 36, sets: 3, performanceScore: 89, romScore: 92, symmetryScore: 86, tempoScore: 90, calories: 130 }
  ],
  loggedMeals: [
    { id: 'm1', name: 'Oats, Whey & Berries', mealType: 'Breakfast', calories: 440, protein: 34, carbs: 52, fat: 9 },
    { id: 'm2', name: 'Grilled Chicken & Quinoa Bowl', mealType: 'Lunch', calories: 610, protein: 48, carbs: 58, fat: 18 }
  ],
  groceryChecked: {},
  joinedChallenges: ['c1'],
  habitInputs: {
    sleepHours: 7.2,
    stressLevel: 3,
    sorenessLevel: 4,
    streakDays: 6,
    preferredTime: 'Evening (6:30 PM)'
  },
  buddyMessages: [
    {
      id: 'b1',
      sender: 'ai',
      text: "Hey Alex! Your 6-day streak is looking strong. How is your energy feeling ahead of today's session?",
      sentiment: 'Encouraging',
      timestamp: '10:30 AM'
    }
  ],
  iotDevices: {
    cableMachine: { resistanceKg: 25, autoAdjust: true, status: 'Connected', setsDone: 2, restSec: 60 },
    treadmill: { speedKmh: 8.5, inclinePct: 2.0, status: 'Standby', heartRate: 128 },
    smartDumbbells: { weightKg: 14, batteryPct: 92, status: 'Connected', repRate: 18 }
  }
};

let appState = structuredClone(DEFAULT_STATE);
const listeners = new Set();

export function getState() {
  return appState;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notify() {
  listeners.forEach(fn => fn(appState));
}

export async function loadInitialState() {
  try {
    const res = await fetch('/api/state');
    if (res.ok) {
      const serverData = await res.json();
      appState = { ...structuredClone(DEFAULT_STATE), ...serverData };
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(appState));
      return appState;
    }
  } catch {
    // Fallback to localStorage if server unavailable
  }

  try {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      appState = { ...structuredClone(DEFAULT_STATE), ...JSON.parse(saved) };
    }
  } catch {
    appState = structuredClone(DEFAULT_STATE);
  }
  return appState;
}

let saveTimer = null;
export function updateState(mutator) {
  mutator(appState);
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(appState));
  notify();

  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try {
      await fetch('/api/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(appState)
      });
    } catch {
      // Offline / static mode safe
    }
  }, 250);
}

export async function resetAllState() {
  appState = structuredClone(DEFAULT_STATE);
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(appState));
  try {
    await fetch('/api/state/reset', { method: 'POST' });
  } catch {
    // ignore
  }
  notify();
}

export function getAISettings() {
  try {
    return JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

export function saveAISettings(settings) {
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}

// --- Domain Calculations ---

export function calculateMetrics(profile) {
  const heightM = Math.max(1.2, (Number(profile.heightCm) || 175) / 100);
  const weight = Math.max(35, Number(profile.weightKg) || 70);
  const age = Math.max(14, Number(profile.age) || 25);

  const bmi = +(weight / (heightM * heightM)).toFixed(1);
  let bmiCategory = 'Healthy';
  if (bmi < 18.5) bmiCategory = 'Underweight';
  else if (bmi >= 25 && bmi < 30) bmiCategory = 'Overweight';
  else if (bmi >= 30) bmiCategory = 'Obese';

  // Mifflin-St Jeor BMR
  const genderOffset = profile.gender === 'female' ? -161 : 5;
  const bmr = Math.round(10 * weight + 6.25 * (heightM * 100) - 5 * age + genderOffset);

  const activityMult = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    athlete: 1.9
  }[profile.activityLevel] || 1.55;

  const tdee = Math.round(bmr * activityMult);

  let targetCalories = tdee;
  if (profile.goal === 'fat_loss') targetCalories = Math.max(1350, tdee - 450);
  else if (profile.goal === 'muscle_gain') targetCalories = tdee + 300;
  else if (profile.goal === 'endurance') targetCalories = tdee + 200;

  const proteinG = Math.round(weight * (profile.goal === 'muscle_gain' ? 2.0 : 1.8));
  const fatG = Math.round((targetCalories * 0.25) / 9);
  const carbsG = Math.max(60, Math.round((targetCalories - proteinG * 4 - fatG * 9) / 4));

  return { bmi, bmiCategory, bmr, tdee, targetCalories, proteinG, carbsG, fatG };
}

export function calculateSkipRisk(habitInputs) {
  const sleep = Number(habitInputs.sleepHours ?? 7);
  const stress = Number(habitInputs.stressLevel ?? 3); // 1-10
  const soreness = Number(habitInputs.sorenessLevel ?? 3); // 1-10
  const streak = Number(habitInputs.streakDays ?? 5);

  let risk = 22;
  if (sleep < 6.5) risk += (6.5 - sleep) * 14;
  else if (sleep >= 7.5) risk -= 8;

  risk += (stress - 3) * 4.5;
  risk += (soreness - 3) * 3.5;
  risk -= Math.min(streak, 14) * 1.4;

  const score = Math.max(5, Math.min(95, Math.round(risk)));
  let level = 'Low';
  let recommendation = 'Green light for full planned intensity!';
  if (score >= 65) {
    level = 'High';
    recommendation = 'Auto-adjusting tonight to a 20-min low-friction mobility + light pump session to protect your streak.';
  } else if (score >= 40) {
    level = 'Moderate';
    recommendation = 'Reduce working sets by 1 and add an extra 30s rest between sets.';
  }
  return { score, level, recommendation };
}

export function getAveragePerformanceScore(sessions) {
  if (!sessions || sessions.length === 0) return 85;
  const total = sessions.reduce((acc, s) => acc + (s.performanceScore || 85), 0);
  return Math.round(total / sessions.length);
}
