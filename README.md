<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:14532d,100:84cc16&height=200&section=header&text=FloraDex&fontSize=70&fontColor=ffffff&animation=fadeIn" width="100%" alt="FloraDex"/>

<img src="https://readme-typing-svg.demolab.com?font=Nunito&size=26&duration=2500&pause=800&color=65A30D&center=true&vCenter=true&width=600&lines=Scan+a+real+plant+%F0%9F%93%B7;Learn+its+story+%F0%9F%93%96;Unlock+it+in+your+Dex+%F0%9F%94%93;Explore.+Learn.+Protect.+%F0%9F%8C%BF" alt="Scan, Learn, Unlock"/>

[![Live App](https://img.shields.io/badge/%F0%9F%8C%BF_Live_App-Open_FloraDex-16a34a?style=for-the-badge&logo=vercel)](https://flora-dex-weld.vercel.app/)
[![Backend API](https://img.shields.io/badge/%E2%9A%A1_Backend_API-Swagger_Docs-0d9488?style=for-the-badge&logo=fastapi&logoColor=white)](https://floradex-api.onrender.com/docs)

![React](https://img.shields.io/badge/React-20232A?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?logo=supabase&logoColor=white)

**A plant discovery game for children, nature lovers and collectors.**

</div>

## 🔗 Live links
| Service | URL |
| --- | --- |
| 🌿 Frontend | https://flora-dex-weld.vercel.app/ |
| ⚡ Backend | https://floradex-api.onrender.com |
| 📘 API docs | https://floradex-api.onrender.com/docs |

> ⏳ The backend runs on a free instance. The first request after a break can take 50 seconds or more.

## ✨ Features
| 📷 Scan | 📖 Learn | 🔓 Unlock |
| :---: | :---: | :---: |
| Camera or upload | Plant card and possible matches | Answer an observation question |
| Pl@ntNet identification | Dex Voice | Collect and level up 🌰→🌱→🌿→🌳 |

## Architecture

```mermaid
flowchart LR
  U[User photo] --> F[React frontend<br/>Vercel]
  F -->|image + device_id| B[FastAPI backend<br/>Render]
  B --> P[Pl@ntNet API]
  B --> S[(Supabase)]
  B --> W[Wikipedia API]
  B --> F
```

## Tech stack
| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Backend | Python, FastAPI, Uvicorn, httpx, Pillow |
| Identification | Pl@ntNet API (pretrained; not trained by us) |
| Database | Supabase (PostgreSQL) |
| Extra info | Wikipedia (CC BY-SA), filtered |

## Structure
```
FloraDex/
├── Backend/
│   ├── main.py            # API
│   ├── wiki.py            # filtered Wikipedia text
│   └── requirements.txt
└── Frontend/src/
    ├── App.tsx, config.ts
    ├── api/floradex.ts    # API calls
    ├── components/        # Home, Scan, My Dex, plant card
    ├── types/  utils/  data/
```

## Scan logic
1. The photo is converted to JPEG and sent to Pl@ntNet.
2. Score below 0.3 → `low_confidence`.
3. Scientific name not in `plants` → `not_in_dex`.
4. Match → saved as `seen`; a correct quiz answer → `unlocked`.
5. Levels: 0-2 Seed, 3-5 Sprout, 6-9 Plant, 10+ Tree.

<details>
<summary><b>API (click to expand)</b></summary>

| Endpoint | Input | Output |
| --- | --- | --- |
| `POST /api/scan` | multipart `image`, `device_id` | `result`, `confidence`, `plant`, `dex_status`, `plantnet`, `more_info` |
| `POST /api/unlock` | JSON `device_id`, `plant_id`, `answer_index` | `correct`, `dex_status`, `level` |
| `GET /api/dex` | query `device_id` | `total`, `unlocked`, `level`, `plants[]` |

- `device_id` is a random UUID.
- `plantnet`: top 3 matches (names, genus, family, score, reference images with credit).
- `more_info`: `sections`, `source_url`, `credit`; may be null or absent.
- `not_in_dex` also returns `identified_name` and `family`.

</details>

<details>
<summary><b>Database (click to expand)</b></summary>

**plants:** `id`, `scientific_name` (unique), `name`, `hindi_name`, `family`, `type` (Tree/Shrub/Herb/Climber), `description`, `habitat`, `hint`, `stages`, `question`, `options`, `correct_index`, `source_url`

**dex:** `device_id`, `plant_id`, `status` (`seen`/`unlocked`), `created_at`; primary key (`device_id`, `plant_id`)

Row Level Security is on with no public policies; only the backend accesses the tables. `correct_index` is never sent to the frontend.

</details>

<details>
<summary><b>Run locally (click to expand)</b></summary>

Create `Backend/.env` (never commit it):
```
SUPABASE_URL=https://<project>.supabase.co
SUPABASE_KEY=<secret key>
PLANTNET_KEY=<api key>
```

```bash
# Backend
cd Backend
pip install -r requirements.txt
uvicorn main:app --reload

# Frontend (second terminal)
cd Frontend
npm install
npm run dev
```

</details>

<details>
<summary><b>Deployment (click to expand)</b></summary>

**Render (backend):** root `Backend`, build `pip install -r requirements.txt`, start `uvicorn main:app --host 0.0.0.0 --port $PORT`, plus the three variables above.

**Vercel (frontend):** root `Frontend`, preset Vite, variable `VITE_API_URL=https://floradex-api.onrender.com`.

Pushing to `main` updates the deployment.

</details>

## Safety and privacy
- No diagnosis or treatment advice; medicinal, food and toxin content is meant to be excluded.
- No login, name or location is requested. The backend does not save scan photos.
- Facts and Wikipedia filtering need human review; the filter can miss text.

## Known limitations
- Identification can be wrong, especially with unclear photos.
- Render's free service sleeps when idle, so the first request is slow.
- CORS currently allows all origins.
- The API has no authentication or rate limiting.

## Future scope
Profiles without personal data, animals and birds.

## 👨‍💻 Team ByteMe
| Divyansh Verma | Shivam Pandey | Abhishek Kumar | Shivansh Negi |
| :---: | :---: | :---: | :---: |
| Team Leader | Member | Member | Member |

<div align="center">

**Don’t just see nature. Discover it.** 🌿

Plant identification powered by [Pl@ntNet](https://plantnet.org)

</div>
