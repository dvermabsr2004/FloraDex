# FloraDex

FloraDex is a kid-friendly plant discovery web app and digital botanical field guide.

## Architecture
- **Frontend (`Frontend/`)**: React + TypeScript + Vite + Tailwind CSS v4.
  - **Config**: `src/config.ts` reads `VITE_API_URL` (falls back to `http://127.0.0.1:8000`).
  - **Device Identity**: `src/utils/deviceId.ts` generates a UUID once via `crypto.randomUUID()` and stores it in `localStorage`.
  - **Home (`src/components/HomeView.tsx`)**: Pocket Plant Encyclopedia dashboard with search, Explore Flora category cards (`Tree`, `Shrub`, `Herb`, `Climber`), identifying tools, recently opened plants (`localStorage`), and safety/Pl@ntNet attribution footer.
  - **Scan (`src/components/ScanView.tsx`)**:
    - **Click Photo** opens the phone's rear camera via `<input type="file" accept="image/*" capture="environment">`.
    - **Upload Photo** uses the same `<input>` without `capture`.
    - Both resize/convert the image to JPEG (`<= 1280px`) and `POST` it to `/api/scan` with `device_id`.
    - Stores a `<= 600px` JPEG thumbnail and `more_info` per `plant.id` in `localStorage` (`src/utils/scanCache.ts`) on `"found"` results.
    - Displays `"Possible matches"` (`plantnet`), collapsible `"Learn more"` (`more_info`), **Dex Voice** (`window.speechSynthesis`), and the unlock quiz.
  - **My Dex (`src/components/MyDexView.tsx`)**: Lists `locked`, `seen`, and `unlocked` plants from `GET /api/dex`, with category filtering, search, and detail modal (`src/components/PlantDetailModal.tsx`).

- **Backend (`Backend/`)**: FastAPI + Supabase + Pl@ntNet (`main.py`, `wiki.py`).
  - `POST /api/scan` — accepts multipart `image` + `device_id`; identifies species via Pl@ntNet and returns `{ result, confidence, plant, dex_status, plantnet, more_info }`.
  - `POST /api/unlock` — accepts `{ device_id, plant_id, answer_index }`; checks quiz answer and updates `dex` status.
  - `GET /api/dex?device_id=...` — returns `{ total, unlocked, level, plants }`.

## Running Locally
1. **Backend** (`Backend/`):
   ```powershell
   pip install -r requirements.txt
   uvicorn main:app --reload --port 8000
   ```
2. **Frontend** (`Frontend/`):
   ```powershell
   npm install
   npm run dev
   ```
   Set `VITE_API_URL` in your environment when pointing to a deployed backend.
