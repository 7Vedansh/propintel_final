"""Geoapify Places lookup with a shared, short-lived success cache."""
from collections import OrderedDict
from threading import Lock
from time import monotonic

import math
import requests
from backend.config import settings
from fastapi import APIRouter, HTTPException, Query
from loguru import logger

router = APIRouter()
_cache = OrderedDict()
_cache_lock = Lock()
CACHE_TTL = 3600


def lookup_amenities(lat: float, lon: float):
    key = (lat, lon)
    with _cache_lock:
        cached = _cache.get(key)
        if cached and monotonic() - cached[0] < CACHE_TTL:
            return cached[1]

    if not settings.GEOAPIFY_API_KEY.strip():
        raise HTTPException(status_code=503, detail="Geoapify API key is not configured.")
    try:
        response = requests.get(
            "https://api.geoapify.com/v2/places",
            params={
                "apiKey": settings.GEOAPIFY_API_KEY.strip(),
                "categories": "education.school,healthcare.hospital,commercial.shopping_mall,commercial.marketplace,service.financial.bank,public_transport.train,public_transport.subway,public_transport.bus,airport",
                "filter": f"circle:{lon},{lat},2000",
                "bias": f"proximity:{lon},{lat}",
                "limit": 100,
            },
            timeout=(3, 18),
        )
        response.raise_for_status()
        data = response.json()
        if not isinstance(data, dict) or not isinstance(data.get("features"), list):
            raise ValueError("Invalid Geoapify response")
        elements = []
        for feature in data["features"]:
            props = feature.get("properties") or {}
            coords = (feature.get("geometry") or {}).get("coordinates") or []
            if len(coords) < 2 or not all(isinstance(v, (int, float)) and math.isfinite(v) for v in coords[:2]):
                continue
            categories = props.get("categories") or []
            tags = {"name": props.get("name") or props.get("address_line1") or "Nearby amenity"}
            if any(c == "airport" or c.startswith("airport.") for c in categories):
                tags["aeroway"] = "terminal" if "airport.terminal" in categories else "aerodrome"
            elif "public_transport.subway.entrance" in categories:
                tags["railway"] = "subway_entrance"
            elif "public_transport.subway" in categories:
                tags["station"] = "subway"
                tags["railway"] = "station"
            elif "public_transport.bus" in categories:
                tags["highway"] = "bus_stop"
            elif "public_transport.train" in categories:
                tags["railway"] = "station"
            elif "education.school" in categories:
                tags["amenity"] = "school"
            elif "healthcare.hospital" in categories:
                tags["amenity"] = "hospital"
            elif "service.financial.bank" in categories:
                tags["amenity"] = "bank"
            elif "commercial.shopping_mall" in categories:
                tags["shop"] = "mall"
            else:
                tags["amenity"] = "marketplace"
            elements.append({"id": props.get("place_id") or f"{coords[0]}:{coords[1]}",
                             "lat": coords[1], "lon": coords[0], "tags": tags})
        result = {"elements": elements, "source": "geoapify"}
        with _cache_lock:
            _cache[key] = (monotonic(), result)
            _cache.move_to_end(key)
            while len(_cache) > 256:
                _cache.popitem(last=False)
        return result
    except (requests.RequestException, ValueError) as exc:
        # Request exception strings include the URL and API key: never log them.
        status = getattr(getattr(exc, "response", None), "status_code", None)
        logger.warning("Geoapify amenity lookup failed: {} status={}", type(exc).__name__, status)
        raise HTTPException(status_code=503, detail="Nearby amenities are temporarily unavailable. Please retry.") from None


@router.get("/api/location/amenities")
def nearby_amenities(
    lat: float = Query(..., ge=-90, le=90),
    lon: float = Query(..., ge=-180, le=180),
):
    return lookup_amenities(lat, lon)
