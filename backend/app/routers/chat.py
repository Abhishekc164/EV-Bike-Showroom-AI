import os
import re
import uuid

import httpx
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Bike, Showroom
from ..schemas import ChatIn

router = APIRouter(prefix="/api/chat", tags=["chatbot"])

conversation_context: dict[str, list[dict[str, str]]] = {}


def bike_context(db: Session) -> str:
    bikes = db.query(Bike).order_by(Bike.price).all()
    if not bikes:
        return "No EV models are currently available in the showroom."
    lines = []
    for bike in bikes:
        brand_name = bike.brand.name if bike.brand else "Unknown"
        lines.append(
            f"{brand_name} {bike.name}: ₹{bike.price:,.0f}, {bike.range_km} km range, "
            f"{bike.battery_kwh} kWh battery, {bike.charging_time} charging, "
            f"{bike.top_speed} km/h top speed, warranty {bike.warranty}"
        )
    return "\n".join(lines)


def showroom_context(db: Session) -> str:
    showrooms = db.query(Showroom).order_by(Showroom.city, Showroom.name).all()
    if not showrooms:
        return "No showroom locations are currently available."
    lines = []
    for showroom in showrooms:
        line = (
            f"{showroom.city}: {showroom.name}, {showroom.address}"
        )
        if showroom.phone:
            line += f", phone {showroom.phone}"
        line += f", Google Maps {showroom.map_url}"
        lines.append(line)
    return "\n".join(lines)


def display_bike_name(bike: Bike) -> str:
    brand_name = bike.brand.name if bike.brand else ""
    if bike.name.lower().startswith(brand_name.lower()):
        return bike.name
    return f"{brand_name} {bike.name}".strip()


def grounded_reply(message: str, budget: float | None, db: Session) -> str:
    bikes = db.query(Bike).all()
    lowered = message.lower()

    location_request = any(
        phrase in lowered
        for phrase in ("showroom", "address", "store near", "dealer", "near me", "location")
    )
    if location_request:
        city_matches = db.query(Showroom).all()
        matched = [
            showroom
            for showroom in city_matches
            if showroom.city.lower() in lowered
        ]
        if matched:
            lines = [f"Here are the EV showroom options I found for {matched[0].city}:"]
            for showroom in matched[:4]:
                lines.append(f"- {showroom.name}: {showroom.address}")
                if showroom.phone:
                    lines.append(f"  Phone: {showroom.phone}")
                lines.append(f"  Google Maps: {showroom.map_url}")
            lines.append("Please confirm the address and opening hours before visiting.")
            return "\n".join(lines)

        cities = sorted({showroom.city for showroom in city_matches})
        return (
            "I can provide showroom locations by city. "
            f"Available city listings include {', '.join(cities)}. "
            "Please tell me the city you want to visit."
        )

    if budget is None:
        lakh_match = re.search(r"(?:under|below|within)\s*(\d+(?:\.\d+)?)\s*(?:lakh|lac)", lowered)
        rupee_match = re.search(r"(?:under|below|within)\s*(?:rs\.?|₹)?\s*(\d[\d,]*)", lowered)
        if lakh_match:
            budget = float(lakh_match.group(1)) * 100000
        elif rupee_match:
            budget = float(rupee_match.group(1).replace(",", ""))

    price_was_asked = any(
        phrase in lowered
        for phrase in ("price", "cost", "budget", "how much", "under", "below")
    )

    if "budget" in lowered or "under" in lowered or "recommend" in lowered:
        candidates = sorted(
            (b for b in bikes if budget is None or b.price <= budget),
            key=lambda b: b.price,
        )
        if budget is not None and not candidates:
            return f"I could not find a showroom model within ₹{budget:,.0f}. The lowest listed model may require a higher budget."
        if candidates:
            top = candidates[:3]
            lines = [f"Based on the live showroom inventory, here are {len(top)} options:"]
            for bike in top:
                lines.append(
                    f"- {display_bike_name(bike)}: ₹{bike.price:,.0f}, "
                    f"{bike.range_km} km range, {bike.battery_kwh} kWh battery"
                )
            return "\n".join(lines)

    normalized_brands: dict[str, list[str]] = {
        "ola": ["ola", "ola electric", "ola s1"],
        "ather": ["ather"],
        "tvs": ["tvs", "tvs motor"],
        "ultraviolette": ["ultraviolette", "uv", "f77"],
    }
    mentioned = []
    for bike in bikes:
        brand_name = bike.brand.name.lower() if bike.brand else ""
        brand_aliases = normalized_brands.get(brand_name, [brand_name])
        matches_name = bike.name.lower() in lowered
        matches_alias = any(alias in lowered for alias in brand_aliases)
        if matches_name or matches_alias:
            mentioned.append(bike)

    unique_brands = list(dict.fromkeys(b.brand.name if b.brand else "" for b in mentioned))
    brand_list_words = bool(
        re.search(r"\b(all\s+)?ola(?:\s+electric)?\s+(?:bike|bikes|models|scooters?|s1)\b", lowered)
    ) or lowered.strip() in ("ola", "ola bikes", "ola bike", "ola models")
    asks_specific_bike = any(bike.name.lower() in lowered for bike in bikes)
    if brand_list_words and not asks_specific_bike:
        ola_bikes = [b for b in bikes if b.brand and b.brand.name.lower() == "ola"]
        if ola_bikes:
            lines = ["Here are the OLA models currently in the showroom:"]
            for bike in ola_bikes:
                lines.append(
                    f"- {bike.name}: ₹{bike.price:,.0f}, {bike.range_km} km range, "
                    f"{bike.battery_kwh} kWh battery, {bike.charging_time} charging"
                )
            return "\n".join(lines)

    if len(unique_brands) == 1 and len(mentioned) == 1:
        bike = mentioned[0]
        display_name = display_bike_name(bike)
        if price_was_asked:
            return f"{display_name} is currently listed at ₹{bike.price:,.0f}."
        return (
            f"The {display_name} is a strong option for everyday EV riding. "
            f"It offers an estimated {bike.range_km} km range and uses a {bike.battery_kwh} kWh battery."
        )

    if len(mentioned) >= 2:
        lines = ["Here is a comparison using showroom specifications:"]
        for bike in mentioned[:4]:
            lines.append(
                f"- {display_bike_name(bike)}: ₹{bike.price:,.0f}, "
                f"{bike.range_km} km range, {bike.battery_kwh} kWh battery, "
                f"{bike.charging_time} charging, {bike.top_speed} km/h top speed"
            )
        return "\n".join(lines)
    if mentioned:
        bike = mentioned[0]
        return (
            f"{display_bike_name(bike)} is listed at ₹{bike.price:,.0f}. "
            f"It offers {bike.range_km} km range, a {bike.battery_kwh} kWh battery, "
            f"{bike.charging_time} charging time, {bike.top_speed} km/h top speed, "
            f"and {bike.warranty} warranty."
        )

    if any(word in lowered for word in ("battery", "range", "charge", "charging")):
        lines = ["Here are the current battery, range and charging specifications:"]
        for bike in sorted(bikes, key=lambda b: b.range_km, reverse=True)[:5]:
            lines.append(
                f"- {display_bike_name(bike)}: {bike.battery_kwh} kWh, "
                f"{bike.range_km} km range, {bike.charging_time}"
            )
        return "\n".join(lines)

    if "warranty" in lowered or "maint" in lowered:
        lines = ["Warranty and maintenance information from the showroom catalogue:"]
        for bike in bikes:
            lines.append(f"- {display_bike_name(bike)}: {bike.warranty}")
        lines.append("For service intervals and battery-care details, confirm with the showroom service team.")
        return "\n".join(lines)

    if any(word in lowered for word in ("hello", "hi", "help")):
        return "Hello! I can recommend EV bikes by budget, compare models, or explain range, battery, charging and warranty. What would you like to know?"

    return (
        "I can answer from the live EV inventory, but I could not match that question to a specific model or specification. "
        "Try asking for a model comparison, bikes under a budget, or battery and range details."
    )


@router.post("")
async def chat(payload: ChatIn, db: Session = Depends(get_db)):
    conversation_id = payload.conversation_id or str(uuid.uuid4())
    history = conversation_context.setdefault(conversation_id, [])
    history.append({"role": "user", "content": payload.message})

    lowered_message = payload.message.lower()
    inventory_bikes = db.query(Bike).all()
    asks_comparison = "compare" in lowered_message or " vs " in lowered_message
    asks_location = any(
        phrase in lowered_message
        for phrase in ("showroom", "address", "store near", "dealer", "near me", "location")
    )
    asks_specific_model = any(
        bike.name.lower() in lowered_message
        or (bike.brand and bike.brand.name.lower() in lowered_message)
        for bike in inventory_bikes
    )
    direct_reply = None
    if asks_location:
        direct_reply = grounded_reply(payload.message, payload.budget, db)
    elif asks_specific_model and not asks_comparison:
        direct_reply = grounded_reply(payload.message, payload.budget, db)

    api_key = (
        os.getenv("GROQ_API_KEY")
        or os.getenv("LLM_API_KEY")
        or os.getenv("OPENAI_API_KEY")
    )
    reply = direct_reply
    if api_key and reply is None:
        system = (
            "You are EV Assist, a premium EV showroom assistant. Use only the supplied showroom inventory "
            "facts. If information is missing, say it is not available. Do not invent specifications. "
            "Answer in warm, concise conversational language. Use plain sentences or at most 4 short bullet points. "
            "Never use Markdown tables, pipe characters, long feature lists, or repeated brand names. "
            "Do not offer generic sales prompts unless the customer asks for a purchase or test ride.\n\n"
            f"Inventory:\n{bike_context(db)}"
            f"\n\nShowroom locations:\n{showroom_context(db)}"
        )
        messages = [{"role": "system", "content": system}] + history[-8:]
        try:
            async with httpx.AsyncClient(timeout=20) as client:
                response = await client.post(
                    f"{os.getenv('LLM_BASE_URL', os.getenv('GROQ_BASE_URL', os.getenv('OPENAI_BASE_URL', 'https://api.openai.com/v1'))).rstrip('/')}/chat/completions",
                    headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                    json={
                        "model": os.getenv("LLM_MODEL", os.getenv("GROQ_MODEL", os.getenv("OPENAI_MODEL", "llama-3.3-70b-versatile"))),
                        "messages": messages,
                        "temperature": 0.2,
                    },
                )
                response.raise_for_status()
                reply = response.json()["choices"][0]["message"]["content"]
        except (httpx.HTTPError, KeyError, IndexError):
            reply = None

    if reply is None:
        reply = grounded_reply(payload.message, payload.budget, db)

    history.append({"role": "assistant", "content": reply})
    return {"conversation_id": conversation_id, "reply": reply}
