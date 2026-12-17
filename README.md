# AI Gym & Fitness Assistant (UNLOX)

An interactive web application implementing all 7 core AI fitness modules with a local Python 3.12 backend & persistent state (`data/fitness_state.json`).

## Modules Included
1. **AI Gym Trainer (Workout Detection & Feedback System)** — Real-time simulated pose skeleton + WebRTC webcam mode, joint-angle telemetry, live rep counter, form correction cues, and personalized workout plan generator.
2. **AI Dietician & Calorie Coach** — BMI / BMR / TDEE calculator, macro targets, goal-based meal plans, auto-generated interactive grocery list, meal logger, and NLP Dietician chat.
3. **Smart Gym Assistant (AI + IoT Integration)** — Smart Cable Machine, Treadmill, and Smart Dumbbell telemetry, AI auto-resistance control, live power waveform, rest timer, and MQTT topic stream.
4. **AI Fitness Habit Tracker (Behavioral AI)** — Behavioral skip-risk prediction model, dynamic workout schedule adjuster, motivational nudges, and 28-day consistency heatmap.
5. **Virtual Gym Buddy (AI Chat Companion)** — Sentiment-aware conversational AI companion with mood tracking and optional Gemini / OpenAI API key integration.
6. **Pose-to-Performance Analyzer** — Motion efficiency scoring (ROM, Symmetry, Tempo, Form), Performance Score breakdown, and weekly progress report.
7. **Gym Recommender & Planner** — Filterable nearby gyms, workout programs, and joinable fitness challenges.

## How to Run
- **Option 1:** Double-click `start_app.bat`
- **Option 2:** Run from terminal:
  ```powershell
  python server.py
  ```
  Then open http://localhost:8000
