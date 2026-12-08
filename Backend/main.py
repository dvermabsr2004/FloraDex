import os
from io import BytesIO
from uuid import UUID

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, ImageOps
from pydantic import BaseModel
from supabase import create_client

from wiki import wiki_info

load_dotenv()
db = create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_KEY"])
PLANTNET_KEY = os.environ["PLANTNET_KEY"]

app = FastAPI(title="FloraDex API")
# Open CORS for the demo. Put your frontend URL here later.
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


def public(plant):
    """Plant details without the quiz answer."""
    return {k: v for k, v in plant.items() if k != "correct_index"}


def dex_rows(device_id):
    rows = db.table("dex").select("plant_id,status").eq("device_id", str(device_id)).execute().data
    return {r["plant_id"]: r["status"] for r in rows}


def level_for(statuses):
    n = sum(s == "unlocked" for s in statuses.values())
    return "Tree" if n >= 10 else "Plant" if n >= 6 else "Sprout" if n >= 3 else "Seed"


def plantnet_details(results):
    """Top 3 matches with the data Pl@ntNet sends."""
    return [{
        "scientific_name": x["species"]["scientificNameWithoutAuthor"],
        "common_names": x["species"].get("commonNames", [])[:3],
        "genus": x["species"]["genus"]["scientificNameWithoutAuthor"],
        "family": x["species"]["family"]["scientificNameWithoutAuthor"],
        "score": x["score"],
        "images": [{"url": i["url"]["m"], "author": i.get("author"), "license": i.get("license")}
                   for i in x.get("images", [])[:3]],
    } for x in results[:3]]


@app.post("/api/scan")
def scan(image: UploadFile = File(...), device_id: UUID = Form(...)):
    # Convert any readable photo (WebP etc.) to JPEG
    try:
        photo = BytesIO()
        ImageOps.exif_transpose(Image.open(image.file)).convert("RGB").save(photo, "JPEG")
    except OSError:
        raise HTTPException(400, "Please use a JPG, PNG or WebP photo")

    try:
        r = httpx.post(
            "https://my-api.plantnet.org/v2/identify/all",
            params={"api-key": PLANTNET_KEY, "include-related-images": "true"},
            files={"images": ("plant.jpg", photo.getvalue(), "image/jpeg")},
            data={"organs": "auto"},
            timeout=30,
        )
    except httpx.HTTPError:
        raise HTTPException(502, "Could not reach Pl@ntNet")

    empty = {"plant": None, "dex_status": None}
    if r.status_code == 404:  # no species recognised
        return {"result": "low_confidence", "confidence": 0, **empty}
    if r.status_code != 200:
        print("Pl@ntNet error:", r.status_code, r.text)
        raise HTTPException(502, "Could not identify the plant")

    results = r.json()["results"]
    matches = plantnet_details(results)
    best = results[0]
    score = best["score"]
    name = best["species"]["scientificNameWithoutAuthor"]
    print("Identified:", name, score)

    if score < 0.3:
        return {"result": "low_confidence", "confidence": score, **empty, "plantnet": matches}

    rows = db.table("plants").select("*").ilike("scientific_name", name).execute().data
    if not rows:
        return {"result": "not_in_dex", "confidence": score, **empty, "plantnet": matches,
                "identified_name": name, "family": matches[0]["family"],
                "more_info": wiki_info(name)}

    plant = rows[0]
    db.table("dex").upsert(
        {"device_id": str(device_id), "plant_id": plant["id"]},
        on_conflict="device_id,plant_id",
        ignore_duplicates=True,
    ).execute()
    return {
        "result": "found",
        "confidence": score,
        "plant": public(plant),
        "dex_status": dex_rows(device_id)[plant["id"]],
        "plantnet": matches,
        "more_info": wiki_info(name),
    }


class Answer(BaseModel):
    device_id: UUID
    plant_id: int
    answer_index: int


@app.post("/api/unlock")
def unlock(a: Answer):
    statuses = dex_rows(a.device_id)
    if a.plant_id not in statuses:
        raise HTTPException(400, "Scan this plant first")

    plant = db.table("plants").select("correct_index").eq("id", a.plant_id).execute().data[0]
    correct = a.answer_index == plant["correct_index"]
    if correct:
        db.table("dex").update({"status": "unlocked"}).eq("device_id", str(a.device_id)).eq(
            "plant_id", a.plant_id
        ).execute()
        statuses[a.plant_id] = "unlocked"

    return {"correct": correct, "dex_status": statuses[a.plant_id], "level": level_for(statuses)}


@app.get("/api/dex")
def dex(device_id: UUID):
    plants = db.table("plants").select("*").order("id").execute().data
    statuses = dex_rows(device_id)
    items = []
    for p in plants:
        status = statuses.get(p["id"], "locked")
        item = {"id": p["id"], "status": status, "type": p["type"], "hint": p["hint"]}
        if status != "locked":
            item["plant"] = public(p)
        items.append(item)
    return {
        "total": len(plants),
        "unlocked": sum(s == "unlocked" for s in statuses.values()),
        "level": level_for(statuses),
        "plants": items,
    }