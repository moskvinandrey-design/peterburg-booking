import calendar
import hashlib
import hmac
import json
import mimetypes
import os
import secrets
import time as time_mod
from datetime import date, timedelta
from http import HTTPStatus
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

import db
import ical_utils

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "static")
SESSION_SECRET = secrets.token_bytes(32)
SESSION_COOKIE = "peterburg_admin_session"


def _sign_session(exp: int) -> str:
    payload = str(exp).encode("utf-8")
    sig = hmac.new(SESSION_SECRET, payload, hashlib.sha256).hexdigest()
    return f"{exp}.{sig}"


def _verify_session(token: str) -> bool:
    if not token or "." not in token:
        return False
    exp_str, sig = token.split(".", 1)
    try:
        exp = int(exp_str)
    except ValueError:
        return False
    if exp < int(time_mod.time()):
        return False
    expected = hmac.new(SESSION_SECRET, exp_str.encode("utf-8"), hashlib.sha256).hexdigest()
    return hmac.compare_digest(sig, expected)


class BookingHandler(BaseHTTPRequestHandler):
    server_version = "PeterburgBooking/1.0"

    def log_message(self, format: str, *args) -> None:
        # Keep console output clean
        pass

    def _send_json(self, status: int, data: dict | list, headers: dict | None = None) -> None:
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        if headers:
            for k, v in headers.items():
                self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def _send_text(self, status: int, text: str, content_type: str = "text/plain; charset=utf-8", filename: str | None = None) -> None:
        body = text.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-cache, no-store, must-revalidate")
        if filename:
            self.send_header("Content-Disposition", f'attachment; filename="{filename}"')
        self.end_headers()
        self.wfile.write(body)

    def _serve_file(self, rel_path: str) -> None:
        safe_path = os.path.normpath(os.path.join(STATIC_DIR, rel_path))
        if not safe_path.startswith(STATIC_DIR) or not os.path.isfile(safe_path):
            self.send_error(HTTPStatus.NOT_FOUND, "Not found")
            return
        mime, _ = mimetypes.guess_type(safe_path)
        if not mime:
            mime = "application/octet-stream"
        if mime.startswith("text/") or mime == "application/javascript":
            mime += "; charset=utf-8"
        with open(safe_path, "rb") as f:
            data = f.read()
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def _read_json(self) -> dict:
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0 or length > 1_000_000:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def _is_admin(self) -> bool:
        cookie_hdr = self.headers.get("Cookie", "")
        if cookie_hdr:
            c = SimpleCookie()
            c.load(cookie_hdr)
            if SESSION_COOKIE in c and _verify_session(c[SESSION_COOKIE].value):
                return True
        auth = self.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            return _verify_session(auth[7:].strip())
        return False

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        qs = parse_qs(parsed.query)

        if path in ("/", "/index.html", "/ru", "/ru/"):
            self._serve_file("index.html")
            return
        if path in ("/en", "/en/", "/index-en.html"):
            self._serve_file("index-en.html")
            return
        if path in ("/sr", "/sr/", "/index-sr.html"):
            self._serve_file("index-sr.html")
            return
        if path in ("/privacy", "/privacy/", "/privacy/sr", "/privacy/sr/"):
            self._serve_file("privacy.html")
            return
        if path in ("/privacy/ru", "/privacy/ru/"):
            self._serve_file("privacy-ru.html")
            return
        if path in ("/privacy/en", "/privacy/en/"):
            self._serve_file("privacy-en.html")
            return
        if path == "/admin" or path == "/admin.html":
            self._serve_file("admin.html")
            return
        if path.startswith("/static/"):
            self._serve_file(path[len("/static/"):])
            return

        if path == "/api/services":
            conn = db.get_conn()
            try:
                rows = conn.execute(
                    "SELECT * FROM services WHERE active = 1 ORDER BY sort_order, id"
                ).fetchall()
                self._send_json(200, {"services": [dict(r) for r in rows]})
            finally:
                conn.close()
            return

        if path == "/api/availability/month":
            try:
                service_id = int(qs.get("service_id", ["0"])[0])
                year = int(qs.get("year", ["0"])[0])
                month = int(qs.get("month", ["0"])[0])
            except ValueError:
                self._send_json(400, {"error": "Некорректные параметры"})
                return
            if not (1 <= month <= 12 and 2020 <= year <= 2100):
                self._send_json(400, {"error": "Некорректная дата"})
                return

            conn = db.get_conn()
            try:
                srv = conn.execute(
                    "SELECT duration_min FROM services WHERE id = ? AND active = 1",
                    (service_id,),
                ).fetchone()
                if not srv:
                    self._send_json(404, {"error": "Услуга не найдена"})
                    return
                duration_min = srv["duration_min"]
                _, num_days = calendar.monthrange(year, month)
                days = {}
                for day_num in range(1, num_days + 1):
                    d_str = date(year, month, day_num).isoformat()
                    slots = db.get_available_slots(conn, d_str, duration_min)
                    if slots:
                        days[d_str] = len(slots)
                self._send_json(200, {"days": days})
            finally:
                conn.close()
            return

        if path == "/api/availability/day":
            try:
                service_id = int(qs.get("service_id", ["0"])[0])
                target_date = qs.get("date", [""])[0]
                date.fromisoformat(target_date)
            except ValueError:
                self._send_json(400, {"error": "Некорректная дата или услуга"})
                return

            conn = db.get_conn()
            try:
                srv = conn.execute(
                    "SELECT duration_min FROM services WHERE id = ? AND active = 1",
                    (service_id,),
                ).fetchone()
                if not srv:
                    self._send_json(404, {"error": "Услуга не найдена"})
                    return
                slots = db.get_available_slots(conn, target_date, srv["duration_min"])
                self._send_json(200, {"date": target_date, "slots": slots})
            finally:
                conn.close()
            return

        if path.startswith("/api/bookings/") and path.endswith("/event.ics"):
            parts = path.strip("/").split("/")
            if len(parts) == 4 and parts[2].isdigit():
                booking_id = int(parts[2])
                conn = db.get_conn()
                try:
                    row = conn.execute("SELECT * FROM bookings WHERE id = ?", (booking_id,)).fetchone()
                    if not row:
                        self.send_error(404, "Booking not found")
                        return
                    tz_name = db.get_setting(conn, "timezone", db.DEFAULT_TZ)
                    ics = ical_utils.generate_ics_feed([dict(row)], tz_name, "Запись в Peterburg")
                    self._send_text(200, ics, "text/calendar; charset=utf-8", filename=f"peterburg-booking-{booking_id}.ics")
                finally:
                    conn.close()
                return

        if path == "/api/calendar/feed.ics":
            token = qs.get("token", [""])[0]
            conn = db.get_conn()
            try:
                expected = db.get_setting(conn, "feed_token", "")
                if not token or not secrets.compare_digest(token, expected):
                    self.send_error(403, "Invalid calendar token")
                    return
                rows = conn.execute(
                    "SELECT * FROM bookings WHERE status = 'confirmed' ORDER BY date, start_min"
                ).fetchall()
                tz_name = db.get_setting(conn, "timezone", db.DEFAULT_TZ)
                ics = ical_utils.generate_ics_feed([dict(r) for r in rows], tz_name)
                self._send_text(200, ics, "text/calendar; charset=utf-8")
            finally:
                conn.close()
            return

        if path == "/api/admin/me":
            self._send_json(200, {"authenticated": self._is_admin()})
            return

        if path == "/api/admin/schedule":
            if not self._is_admin():
                self._send_json(401, {"error": "Требуется авторизация"})
                return
            start_str = qs.get("start", [date.today().isoformat()])[0]
            days = min(31, max(1, int(qs.get("days", ["7"])[0])))
            start_d = date.fromisoformat(start_str)
            end_d = start_d + timedelta(days=days - 1)
            conn = db.get_conn()
            try:
                wb = conn.execute(
                    "SELECT * FROM working_blocks WHERE date BETWEEN ? AND ? ORDER BY date, start_min",
                    (start_d.isoformat(), end_d.isoformat()),
                ).fetchall()
                bk = conn.execute(
                    "SELECT * FROM bookings WHERE date BETWEEN ? AND ? AND status = 'confirmed' ORDER BY date, start_min",
                    (start_d.isoformat(), end_d.isoformat()),
                ).fetchall()
                ext = conn.execute(
                    "SELECT * FROM external_busy_events WHERE date BETWEEN ? AND ? ORDER BY date, start_min",
                    (start_d.isoformat(), end_d.isoformat()),
                ).fetchall()
                self._send_json(
                    200,
                    {
                        "working_blocks": [dict(r) for r in wb],
                        "bookings": [dict(r) for r in bk],
                        "external_busy": [dict(r) for r in ext],
                    },
                )
            finally:
                conn.close()
            return

        if path == "/api/admin/sync-settings":
            if not self._is_admin():
                self._send_json(401, {"error": "Требуется авторизация"})
                return
            conn = db.get_conn()
            try:
                self._send_json(
                    200,
                    {
                        "feed_token": db.get_setting(conn, "feed_token"),
                        "external_ical_url": db.get_setting(conn, "external_ical_url"),
                        "last_ical_sync": db.get_setting(conn, "last_ical_sync"),
                    },
                )
            finally:
                conn.close()
            return

        if path == "/api/admin/report":
            if not self._is_admin():
                self._send_json(401, {"error": "Требуется авторизация"})
                return
            try:
                start_str = qs.get("start", [date.today().isoformat()])[0]
                end_str = qs.get("end", [date.today().isoformat()])[0]
                date.fromisoformat(start_str)
                date.fromisoformat(end_str)
            except ValueError:
                self._send_json(400, {"error": "Некорректный период дат"})
                return
            conn = db.get_conn()
            try:
                rows = conn.execute(
                    """
                    SELECT id, date, start_min, end_min, client_name, client_phone, client_telegram,
                           service_name, duration_min, price_rsd, created_at
                    FROM bookings
                    WHERE date BETWEEN ? AND ? AND status = 'confirmed'
                    ORDER BY date ASC, start_min ASC
                    """,
                    (start_str, end_str),
                ).fetchall()
                items = [dict(r) for r in rows]
                total_rsd = sum(item["price_rsd"] for item in items)
                self._send_json(
                    200,
                    {
                        "start": start_str,
                        "end": end_str,
                        "count": len(items),
                        "total_rsd": total_rsd,
                        "bookings": items,
                    },
                )
            finally:
                conn.close()
            return

        if path == "/api/admin/report.csv":
            if not self._is_admin():
                self._send_json(401, {"error": "Требуется авторизация"})
                return
            try:
                start_str = qs.get("start", [date.today().isoformat()])[0]
                end_str = qs.get("end", [date.today().isoformat()])[0]
                date.fromisoformat(start_str)
                date.fromisoformat(end_str)
            except ValueError:
                self._send_json(400, {"error": "Некорректный период дат"})
                return
            conn = db.get_conn()
            try:
                rows = conn.execute(
                    """
                    SELECT date, start_min, end_min, client_name, client_phone, client_telegram,
                           service_name, price_rsd
                    FROM bookings
                    WHERE date BETWEEN ? AND ? AND status = 'confirmed'
                    ORDER BY date ASC, start_min ASC
                    """,
                    (start_str, end_str),
                ).fetchall()

                def fmt_t(m: int) -> str:
                    return f"{m // 60:02d}:{m % 60:02d}"

                def csv_cell(val: object) -> str:
                    s = str(val).replace('"', '""')
                    return f'"{s}"'

                lines = ["\ufeffДата;Время;Имя клиента;Телефон;Telegram;Услуга;Стоимость (дин)"]
                total = 0
                for r in rows:
                    total += r["price_rsd"]
                    time_range = f"{fmt_t(r['start_min'])} - {fmt_t(r['end_min'])}"
                    lines.append(
                        ";".join(
                            [
                                csv_cell(r["date"]),
                                csv_cell(time_range),
                                csv_cell(r["client_name"]),
                                csv_cell(r["client_phone"]),
                                csv_cell(r["client_telegram"]),
                                csv_cell(r["service_name"]),
                                str(r["price_rsd"]),
                            ]
                        )
                    )
                lines.append(f'"ИТОГО";"";"";"";"";"Записей: {len(rows)}";{total}')
                csv_text = "\r\n".join(lines)
                self._send_text(
                    200,
                    csv_text,
                    "text/csv; charset=utf-8",
                    filename=f"peterburg-report-{start_str}-to-{end_str}.csv",
                )
            finally:
                conn.close()
            return

        self.send_error(HTTPStatus.NOT_FOUND, "Not found")

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        try:
            body = self._read_json()
        except json.JSONDecodeError:
            self._send_json(400, {"error": "Некорректный JSON"})
            return

        if path == "/api/bookings":
            try:
                service_id = int(body.get("service_id", 0))
                target_date = str(body.get("date", ""))
                date.fromisoformat(target_date)
                start_min = int(body.get("start_min", -1))
            except (ValueError, TypeError):
                self._send_json(400, {"error": "Проверьте дату, время и услугу"})
                return

            client_name = str(body.get("client_name", "")).strip()
            client_phone = str(body.get("client_phone", "")).strip()
            client_telegram = str(body.get("client_telegram", "")).strip()
            marketing_opt_in = bool(body.get("marketing_opt_in", False))

            if len(client_name) < 2:
                self._send_json(400, {"error": "Укажите ваше имя"})
                return
            if len(client_phone) < 6:
                self._send_json(400, {"error": "Укажите контактный телефон"})
                return
            if len(client_telegram) < 2:
                self._send_json(400, {"error": "Укажите ваш Telegram"})
                return

            conn = db.get_conn()
            try:
                booking, err = db.create_booking(
                    conn,
                    service_id,
                    target_date,
                    start_min,
                    client_name,
                    client_phone,
                    client_telegram,
                    marketing_opt_in,
                )
                if err:
                    self._send_json(409, {"error": err})
                    return
                self._send_json(
                    201,
                    {
                        "booking": booking,
                        "ics_url": f"/api/bookings/{booking['id']}/event.ics",
                    },
                )
            finally:
                conn.close()
            return

        if path == "/api/admin/login":
            pin = str(body.get("pin", "")).strip()
            conn = db.get_conn()
            try:
                stored = db.get_setting(conn, "admin_pin_hash", "")
                if not db.verify_pin(pin, stored):
                    self._send_json(401, {"error": "Неверный PIN-код"})
                    return
            finally:
                conn.close()
            exp = int(time_mod.time()) + 7 * 24 * 3600
            token = _sign_session(exp)
            self._send_json(
                200,
                {"ok": True, "token": token},
                headers={"Set-Cookie": f"{SESSION_COOKIE}={token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800"},
            )
            return

        if path == "/api/admin/logout":
            self._send_json(
                200,
                {"ok": True},
                headers={"Set-Cookie": f"{SESSION_COOKIE}=; Path=/; HttpOnly; Max-Age=0"},
            )
            return

        if not self._is_admin():
            self._send_json(401, {"error": "Требуется авторизация"})
            return

        if path == "/api/admin/working-range":
            try:
                target_date = str(body["date"])
                date.fromisoformat(target_date)
                start_min = int(body["start_min"])
                end_min = int(body["end_min"])
                is_working = bool(body["is_working"])
            except (KeyError, ValueError, TypeError):
                self._send_json(400, {"error": "Некорректные параметры диапазона"})
                return

            conn = db.get_conn()
            try:
                blocks = db.set_working_range(conn, target_date, start_min, end_min, is_working)
                self._send_json(200, {"working_blocks": blocks})
            finally:
                conn.close()
            return

        if path == "/api/admin/duplicate":
            try:
                source_start = str(body["source_start"])
                source_days = int(body["source_days"])
                target_start = str(body["target_start"])
                target_days = int(body["target_days"])
                overwrite = bool(body.get("overwrite", True))
                date.fromisoformat(source_start)
                date.fromisoformat(target_start)
                if not (1 <= source_days <= 31 and 1 <= target_days <= 90):
                    raise ValueError()
            except (KeyError, ValueError, TypeError):
                self._send_json(400, {"error": "Некорректные параметры дублирования"})
                return

            conn = db.get_conn()
            try:
                res = db.duplicate_schedule(conn, source_start, source_days, target_start, target_days, overwrite)
                self._send_json(200, res)
            finally:
                conn.close()
            return

        if path == "/api/admin/sync-ical":
            url = str(body.get("external_ical_url", "")).strip()
            conn = db.get_conn()
            try:
                if not url:
                    db.set_setting(conn, "external_ical_url", "")
                    conn.execute("DELETE FROM external_busy_events")
                    conn.commit()
                    self._send_json(200, {"synced_segments": 0, "last_sync": ""})
                    return
                res = ical_utils.sync_external_ical(conn, url)
                self._send_json(200, res)
            except Exception as exc:
                self._send_json(400, {"error": f"Ошибка синхронизации: {exc}"})
            finally:
                conn.close()
            return

        if path == "/api/admin/regenerate-token":
            conn = db.get_conn()
            try:
                new_token = secrets.token_urlsafe(18)
                db.set_setting(conn, "feed_token", new_token)
                conn.commit()
                self._send_json(200, {"feed_token": new_token})
            finally:
                conn.close()
            return

        if path == "/api/admin/pin":
            new_pin = str(body.get("pin", "")).strip()
            if len(new_pin) < 4:
                self._send_json(400, {"error": "PIN должен содержать минимум 4 символа"})
                return
            conn = db.get_conn()
            try:
                db.set_setting(conn, "admin_pin_hash", db.hash_pin(new_pin))
                conn.commit()
                self._send_json(200, {"ok": True})
            finally:
                conn.close()
            return

        self.send_error(HTTPStatus.NOT_FOUND, "Not found")

    def do_DELETE(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        if not self._is_admin():
            self._send_json(401, {"error": "Требуется авторизация"})
            return

        if path.startswith("/api/admin/bookings/"):
            bid_str = path.rsplit("/", 1)[-1]
            if not bid_str.isdigit():
                self._send_json(400, {"error": "Некорректный ID записи"})
                return
            conn = db.get_conn()
            try:
                conn.execute("UPDATE bookings SET status = 'cancelled' WHERE id = ?", (int(bid_str),))
                conn.commit()
                self._send_json(200, {"ok": True})
            finally:
                conn.close()
            return

        self.send_error(HTTPStatus.NOT_FOUND, "Not found")


def run_server(host: str = "0.0.0.0", port: int = 8080) -> None:
    db.init_db()
    server = ThreadingHTTPServer((host, port), BookingHandler)
    print(f"Peterburg Booking server running at http://localhost:{port}")
    print(f"Client booking: http://localhost:{port}/")
    print(f"Master admin:   http://localhost:{port}/admin (default PIN: 1234)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down...")
        server.server_close()


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8080"))
    run_server(port=port)
