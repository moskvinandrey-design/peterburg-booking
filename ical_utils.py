import re
import urllib.request
from datetime import date, datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo

import db


def _escape_ics(text: str) -> str:
    return (
        text.replace("\\", "\\\\")
        .replace(";", "\\;")
        .replace(",", "\\,")
        .replace("\n", "\\n")
    )


def _format_dt_utc(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).strftime("%Y%m%dT%H%M%SZ")


def booking_to_vevent(booking: dict, tz_name: str = db.DEFAULT_TZ) -> str:
    tz = db.get_tz(tz_name)
    d = date.fromisoformat(booking["date"])
    sh, sm = divmod(booking["start_min"], 60)
    eh, em = divmod(booking["end_min"], 60)
    start_dt = datetime.combine(d, time(sh, sm), tzinfo=tz)
    end_dt = datetime.combine(d, time(eh, em), tzinfo=tz)
    now_utc = _format_dt_utc(datetime.now(timezone.utc))

    summary = f"{booking['service_name']} — {booking['client_name']}"
    description = (
        f"Клиент: {booking['client_name']}\n"
        f"Телефон: {booking['client_phone']}\n"
        f"Telegram: {booking['client_telegram']}\n"
        f"Услуга: {booking['service_name']} ({booking['duration_min']} мин)\n"
        f"Стоимость: {booking['price_rsd']} дин"
    )
    if booking.get("notes"):
        description += f"\nЗаметка: {booking['notes']}"

    lines = [
        "BEGIN:VEVENT",
        f"UID:{booking['uid']}",
        f"DTSTAMP:{now_utc}",
        f"DTSTART:{_format_dt_utc(start_dt)}",
        f"DTEND:{_format_dt_utc(end_dt)}",
        f"SUMMARY:{_escape_ics(summary)}",
        f"DESCRIPTION:{_escape_ics(description)}",
        "LOCATION:Peterburg — Butik za šišanje\\, Braće Radić 12\\, Subotica",
        "STATUS:CONFIRMED",
        "END:VEVENT",
    ]
    return "\r\n".join(lines)


def generate_ics_feed(bookings: list[dict], tz_name: str = db.DEFAULT_TZ, cal_name: str = "Peterburg — Записи") -> str:
    header = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Peterburg Butik za sisanje//Booking//RU",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
        f"X-WR-CALNAME:{_escape_ics(cal_name)}",
        f"X-WR-TIMEZONE:{tz_name}",
        "REFRESH-INTERVAL;VALUE=DURATION:PT15M",
        "X-PUBLISHED-TTL:PT15M",
    ]
    events = [booking_to_vevent(b, tz_name) for b in bookings if b.get("status") == "confirmed"]
    footer = ["END:VCALENDAR", ""]
    return "\r\n".join(header + events + footer)


def _unfold_ics_lines(raw_text: str) -> list[str]:
    raw_text = raw_text.replace("\r\n", "\n").replace("\r", "\n")
    lines: list[str] = []
    for line in raw_text.split("\n"):
        if line.startswith((" ", "\t")) and lines:
            lines[-1] += line[1:]
        else:
            lines.append(line)
    return lines


def _parse_ics_datetime(prop_name: str, value: str, default_tz) -> tuple[datetime | None, bool]:
    """Return (datetime in default_tz, is_all_day)."""
    value = value.strip()
    if "VALUE=DATE" in prop_name or (len(value) == 8 and value.isdigit()):
        try:
            d = datetime.strptime(value[:8], "%Y%m%d").date()
            return datetime.combine(d, time(0, 0), tzinfo=default_tz), True
        except ValueError:
            return None, False

    is_utc = value.endswith("Z")
    clean = value.rstrip("Z")
    try:
        naive = datetime.strptime(clean[:15], "%Y%m%dT%H%M%S")
    except ValueError:
        return None, False

    if is_utc:
        return naive.replace(tzinfo=timezone.utc).astimezone(default_tz), False

    tz_match = re.search(r"TZID=([^:;]+)", prop_name)
    if tz_match:
        try:
            src_tz = db.get_tz(tz_match.group(1))
            return naive.replace(tzinfo=src_tz).astimezone(default_tz), False
        except Exception:
            pass
    return naive.replace(tzinfo=default_tz), False


def sync_external_ical(conn, url: str) -> dict:
    """Fetch external .ics feed (iPhone iCloud or Google Calendar) and store busy intervals."""
    url = url.strip()
    if url.startswith("webcal://"):
        url = "https://" + url[len("webcal://"):]
    if not url.startswith(("http://", "https://")):
        raise ValueError("URL должен начинаться с https://, http:// или webcal://")

    req = urllib.request.Request(url, headers={"User-Agent": "PeterburgBooking/1.0"})
    with urllib.request.urlopen(req, timeout=12) as resp:
        raw = resp.read().decode("utf-8", errors="replace")

    tz_name = db.get_setting(conn, "timezone", db.DEFAULT_TZ)
    tz = db.get_tz(tz_name)
    today = datetime.now(tz).date()
    horizon_end = today + timedelta(days=90)

    lines = _unfold_ics_lines(raw)
    events: list[dict] = []
    current: dict | None = None

    for line in lines:
        if line == "BEGIN:VEVENT":
            current = {}
        elif line == "END:VEVENT":
            if current and "dtstart" in current:
                events.append(current)
            current = None
        elif current is not None and ":" in line:
            prop, val = line.split(":", 1)
            prop_upper = prop.upper()
            if prop_upper.startswith("DTSTART"):
                dt, all_day = _parse_ics_datetime(prop, val, tz)
                if dt:
                    current["dtstart"] = dt
                    current["all_day"] = all_day
            elif prop_upper.startswith("DTEND"):
                dt, _ = _parse_ics_datetime(prop, val, tz)
                if dt:
                    current["dtend"] = dt
            elif prop_upper == "SUMMARY":
                current["summary"] = val.strip()
            elif prop_upper == "UID":
                current["uid"] = val.strip()

    conn.execute("DELETE FROM external_busy_events")
    inserted = 0

    for ev in events:
        start_dt: datetime = ev["dtstart"]
        end_dt: datetime = ev.get("dtend") or (
            start_dt + timedelta(days=1) if ev.get("all_day") else start_dt + timedelta(minutes=60)
        )
        if end_dt <= start_dt:
            continue

        # Skip events from our own feed to avoid self-duplication
        uid = ev.get("uid", "")
        if uid.endswith("@peterburg-subotica"):
            continue

        cur_day = max(start_dt.date(), today - timedelta(days=1))
        last_day = min((end_dt - timedelta(seconds=1)).date(), horizon_end)

        while cur_day <= last_day:
            day_start = datetime.combine(cur_day, time(0, 0), tzinfo=tz)
            day_end = day_start + timedelta(days=1)
            seg_start = max(start_dt, day_start)
            seg_end = min(end_dt, day_end)
            if seg_end > seg_start:
                s_min = int((seg_start - day_start).total_seconds() // 60)
                e_min = int((seg_end - day_start).total_seconds() // 60)
                if e_min > s_min:
                    conn.execute(
                        """
                        INSERT INTO external_busy_events (date, start_min, end_min, summary, uid)
                        VALUES (?, ?, ?, ?, ?)
                        """,
                        (
                            cur_day.isoformat(),
                            s_min,
                            e_min,
                            ev.get("summary", "Занято (внешний календарь)"),
                            uid,
                        ),
                    )
                    inserted += 1
            cur_day += timedelta(days=1)

    now_iso = datetime.now(tz).isoformat()
    db.set_setting(conn, "external_ical_url", url)
    db.set_setting(conn, "last_ical_sync", now_iso)
    conn.commit()
    return {"synced_segments": inserted, "last_sync": now_iso}
