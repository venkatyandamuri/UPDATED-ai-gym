"""
AI Gym & Fitness Assistant - Local Web Server & API Layer
Built with Python 3.12 standard library (zero external dependencies required).
"""

import http.server
import json
import os
import socketserver
import urllib.error
import urllib.request
from pathlib import Path
from datetime import datetime

PORT = 8000
BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
STATE_FILE = DATA_DIR / "fitness_state.json"

DEFAULT_STATE = {
    "profile": {
        "name": "Alex",
        "age": 26,
        "gender": "male",
        "heightCm": 176,
        "weightKg": 74,
        "goal": "muscle_gain",
        "activityLevel": "moderate",
        "dietaryPref": "balanced"
    },
    "workoutSessions": [
        {
            "id": "s1",
            "date": "2026-12-11",
            "exercise": "Barbell Squat",
            "reps": 32,
            "sets": 4,
            "performanceScore": 86,
            "romScore": 88,
            "symmetryScore": 85,
            "tempoScore": 84,
            "calories": 240
        },
        {
            "id": "s2",
            "date": "2026-12-13",
            "exercise": "Push-Ups",
            "reps": 45,
            "sets": 3,
            "performanceScore": 91,
            "romScore": 90,
            "symmetryScore": 93,
            "tempoScore": 89,
            "calories": 165
        },
        {
            "id": "s3",
            "date": "2026-12-15",
            "exercise": "Bicep Curls",
            "reps": 36,
            "sets": 3,
            "performanceScore": 89,
            "romScore": 92,
            "symmetryScore": 86,
            "tempoScore": 90,
            "calories": 130
        }
    ],
    "loggedMeals": [
        {"id": "m1", "name": "Oats, Whey & Berries", "mealType": "Breakfast", "calories": 440, "protein": 34, "carbs": 52, "fat": 9},
        {"id": "m2", "name": "Grilled Chicken & Quinoa Bowl", "mealType": "Lunch", "calories": 610, "protein": 48, "carbs": 58, "carbs_note": "", "fat": 18}
    ],
    "groceryChecked": {},
    "joinedChallenges": ["c1"],
    "habitInputs": {
        "sleepHours": 7.2,
        "stressLevel": 3,
        "sorenessLevel": 4,
        "streakDays": 6,
        "preferredTime": "Evening (6:30 PM)"
    },
    "buddyMessages": [
        {
            "id": "b1",
            "sender": "ai",
            "text": "Hey Alex! Your 6-day streak is looking strong. How is your energy feeling ahead of today's session?",
            "sentiment": "Encouraging",
            "timestamp": "10:30 AM"
        }
    ],
    "iotDevices": {
        "cableMachine": {"resistanceKg": 25, "autoAdjust": True, "status": "Connected", "setsDone": 2, "restSec": 60},
        "treadmill": {"speedKmh": 8.5, "inclinePct": 2.0, "status": "Standby", "heartRate": 128},
        "smartDumbbells": {"weightKg": 14, "batteryPct": 92, "status": "Connected", "repRate": 18}
    }
}


def ensure_state_file():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if not STATE_FILE.exists():
        STATE_FILE.write_text(json.dumps(DEFAULT_STATE, indent=2), encoding="utf-8")


def load_state():
    ensure_state_file()
    try:
        return json.loads(STATE_FILE.read_text(encoding="utf-8"))
    except Exception:
        return DEFAULT_STATE


def save_state(new_state):
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    STATE_FILE.write_text(json.dumps(new_state, indent=2), encoding="utf-8")


def analyze_sentiment(text: str) -> str:
    t = text.lower()
    if any(w in t for w in ["tired", "exhausted", "sleepy", "drained", "burnout", "fatigue"]):
        return "Fatigued"
    if any(w in t for w in ["skip", "lazy", "unmotivated", "cant", "can't", "quit", "hard", "bored"]):
        return "Low Motivation"
    if any(w in t for w in ["sore", "pain", "hurt", "ache", "stiff"]):
        return "Sore / Recovering"
    if any(w in t for w in ["stressed", "anxious", "busy", "overwhelmed", "work"]):
        return "Stressed"
    if any(w in t for w in ["great", "pumped", "ready", "strong", "excited", "awesome", "let's go", "lets go"]):
        return "Energized"
    return "Focused"


def generate_local_buddy_reply(message: str, mode: str, state: dict) -> dict:
    sentiment = analyze_sentiment(message)
    profile = state.get("profile", DEFAULT_STATE["profile"])
    name = profile.get("name", "Athlete")
    goal = profile.get("goal", "fitness").replace("_", " ")
    lower = message.lower()

    if mode == "dietician":
        weight = float(profile.get("weightKg", 74))
        protein_target = round(weight * 1.8)
        if "protein" in lower:
            reply = f"For your {weight} kg frame and {goal} goal, aim for ~{protein_target}g protein/day. Quick boosters: Greek yogurt + whey (35g), 150g chicken breast (45g), or tofu + lentil bowl (32g)."
        elif "swap" in lower or "substitute" in lower or "vegetarian" in lower:
            reply = "Smart swaps: replace chicken with paneer/tofu + edamame, white rice with quinoa or millets for extra fiber, and sugary snacks with roasted almonds + berries."
        elif "pre" in lower or "before" in lower:
            reply = "30–45 mins pre-workout: 1 banana + black coffee or oats with honey (~30g fast carbs) for steady energy without heaviness."
        elif "post" in lower or "after" in lower:
            reply = f"Within 60 mins post-workout: 30–40g lean protein + 40–60g complex carbs (e.g., whey shake + rice cakes, or chicken & sweet potato) to maximize recovery toward your {protein_target}g daily protein target."
        else:
            reply = f"Keeping your {goal} target on track, {name}: focus on hitting {protein_target}g protein, 2.5–3L hydration, and balanced whole foods. Ask me for meal swaps, pre-workout fuel, or grocery ideas!"
        return {"reply": reply, "sentiment": "Nutrition Guidance", "source": "local-nlp"}

    # Virtual Gym Buddy mode
    if sentiment == "Fatigued":
        reply = f"I hear you, {name}—fatigue is your nervous system asking for smart pacing. Let's switch today to a 20-minute Zone 2 walk + mobility flow instead of skipping completely. Consistency beats intensity!"
    elif sentiment == "Low Motivation":
        reply = f"Totally normal to have low-spark days, {name}. Commit to just a 5-minute warm-up in the AI Trainer—90% of the time momentum kicks in right after Set 1. I've got your back!"
    elif sentiment == "Sore / Recovering":
        reply = f"Listen to that soreness! Drop IoT resistance by 20% today or run an active recovery session focusing on form score and controlled tempo rather than heavy load."
    elif sentiment == "Stressed":
        reply = f"Training is one of the fastest stress resets. Let's do 3 crisp sets of controlled compound movements with 90s breathing rests—no PR pressure today."
    elif sentiment == "Energized":
        reply = f"Love that energy, {name}! Your {goal} trajectory is primed for a strong session. Fire up the AI Gym Trainer and aim for a 90+ Performance Score today!"
    else:
        reply = f"You're locked in, {name}. With your {goal} goal active, stay steady on form quality and hit your protein target afterward. Want a quick warm-up cue or workout tweak?"

    return {"reply": reply, "sentiment": sentiment, "source": "local-nlp"}


class FitnessRequestHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(BASE_DIR), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _send_json(self, status_code: int, payload: dict):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self) -> dict:
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0:
            return {}
        raw = self.rfile.read(length).decode("utf-8")
        return json.loads(raw)

    def do_GET(self):
        if self.path == "/api/health":
            self._send_json(200, {"status": "ok", "service": "AI Gym & Fitness Assistant", "time": datetime.now().isoformat()})
            return
        if self.path == "/api/state":
            self._send_json(200, load_state())
            return
        super().do_GET()

    def do_POST(self):
        if self.path == "/api/state":
            try:
                data = self._read_json()
                if not isinstance(data, dict):
                    self._send_json(400, {"error": "Invalid state payload"})
                    return
                save_state(data)
                self._send_json(200, {"saved": True})
            except Exception as exc:
                self._send_json(500, {"error": str(exc)})
            return

        if self.path == "/api/state/reset":
            save_state(DEFAULT_STATE)
            self._send_json(200, DEFAULT_STATE)
            return

        if self.path == "/api/chat":
            try:
                body = self._read_json()
                message = str(body.get("message", "")).strip()
                mode = str(body.get("mode", "buddy"))
                api_key = str(body.get("apiKey", "")).strip()
                provider = str(body.get("provider", "gemini")).strip().lower()
                state = load_state()

                if api_key:
                    llm_result = self._try_llm_chat(message, mode, state, api_key, provider)
                    if llm_result:
                        self._send_json(200, llm_result)
                        return

                result = generate_local_buddy_reply(message, mode, state)
                self._send_json(200, result)
            except Exception as exc:
                self._send_json(500, {"error": str(exc)})
            return

        self._send_json(404, {"error": "Not found"})

    def _try_llm_chat(self, message: str, mode: str, state: dict, api_key: str, provider: str):
        profile = state.get("profile", {})
        system_prompt = (
            f"You are an AI {'Dietician & Calorie Coach' if mode == 'dietician' else 'Virtual Gym Buddy'} "
            f"for {profile.get('name', 'the user')} (weight: {profile.get('weightKg', 74)}kg, "
            f"height: {profile.get('heightCm', 176)}cm, goal: {profile.get('goal', 'fitness')}). "
            "Keep advice concise, motivating, practical, and safe (2-4 sentences)."
        )
        sentiment = analyze_sentiment(message) if mode != "dietician" else "Nutrition Guidance"

        try:
            if provider == "openai":
                req_data = json.dumps({
                    "model": "gpt-4o-mini",
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": message}
                    ],
                    "max_tokens": 220
                }).encode("utf-8")
                req = urllib.request.Request(
                    "https://api.openai.com/v1/chat/completions",
                    data=req_data,
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"Bearer {api_key}"
                    },
                    method="POST"
                )
                with urllib.request.urlopen(req, timeout=12) as resp:
                    parsed = json.loads(resp.read().decode("utf-8"))
                    reply = parsed["choices"][0]["message"]["content"].strip()
                    return {"reply": reply, "sentiment": sentiment, "source": "openai"}
            else:
                url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={api_key}"
                req_data = json.dumps({
                    "contents": [{"parts": [{"text": f"{system_prompt}\n\nUser: {message}"}]}]
                }).encode("utf-8")
                req = urllib.request.Request(
                    url,
                    data=req_data,
                    headers={"Content-Type": "application/json"},
                    method="POST"
                )
                with urllib.request.urlopen(req, timeout=12) as resp:
                    parsed = json.loads(resp.read().decode("utf-8"))
                    reply = parsed["candidates"][0]["content"]["parts"][0]["text"].strip()
                    return {"reply": reply, "sentiment": sentiment, "source": "gemini"}
        except Exception:
            return None

    def log_message(self, format, *args):
        # Quiet clean logging
        pass


class ReusableTCPServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True

    def handle_error(self, request, client_address):
        # Ignore benign browser connection aborts
        import sys
        _, exc, _ = sys.exc_info()
        if isinstance(exc, (ConnectionAbortedError, ConnectionResetError, BrokenPipeError)):
            return
        super().handle_error(request, client_address)


def main():
    ensure_state_file()
    with ReusableTCPServer(("0.0.0.0", PORT), FitnessRequestHandler) as httpd:
        print(f"AI Gym & Fitness Assistant running at http://127.0.0.1:{PORT} (and http://localhost:{PORT})")
        print("Press Ctrl+C to stop.")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServer stopped.")


if __name__ == "__main__":
    main()
