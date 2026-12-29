import hashlib
import os
import secrets
import sqlite3
import ssl
import uuid
from datetime import date, datetime, timedelta, timezone
from urllib.parse import unquote, urlparse
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "booking.db")
DEFAULT_TZ = "Europe/Belgrade"


def get_tz(tz_name: str = DEFAULT_TZ):
    try:
        return ZoneInfo(tz_name)
    except ZoneInfoNotFoundError:
        # Fallback to CET (UTC+1) if tzdata is not installed on Windows
        return timezone(timedelta(hours=1))

INITIAL_SERVICES = [
    (
        1,
        "МУЖСКИЕ СТРИЖКИ",
        "Мужская стрижка",
        "(от классики до короткой)",
        "Стрижка выполняется с помощью ножниц, блейда и различных машинок. Услуга включает в себя мытье головы до и после стрижки, укладку с применением пасты/глины.",
        60,
        2500,
        1,
    ),
    (
        2,
        "МУЖСКИЕ СТРИЖКИ",
        "Мужская удлиненная стрижка",
        "",
        "Стрижка выполняется с помощью ножниц, блейда и различных машинок. Услуга включает в себя мытье головы до и после стрижки, укладку с применением пасты/глины.",
        60,
        3000,
        2,
    ),
    (
        3,
        "МУЖСКИЕ СТРИЖКИ",
        "Моделирование бороды",
        "",
        "",
        30,
        1500,
        3,
    ),
    (
        4,
        "МУЖСКИЕ СТРИЖКИ",
        "Комплекс: Мужская стрижка + моделирование бороды",
        "",
        "",
        90,
        3800,
        4,
    ),
    (
        5,
        "МУЖСКИЕ СТРИЖКИ",
        "Комплекс: Удлиненная мужская стрижка + моделирование бороды",
        "",
        "",
        90,
        4200,
        5,
    ),
    (
        6,
        "ЖЕНСКИЕ СТРИЖКИ",
        "Женская стрижка",
        "(повтор референса из Pinterest)",
        "Стрижка выполняется с помощью ножниц и блейда. Услуга включает в себя мытье головы до и после стрижки, сушку по форме.",
        90,
        5000,
        6,
    ),
    (
        7,
        "ЖЕНСКИЕ СТРИЖКИ",
        "Мужская стрижка для девушки",
        "",
        "Стрижка выполняется с помощью ножниц, блейда и различных машинок. Помогу Вам подобрать и адаптировать мужскую стрижку с учетом особенностей женской головы. Услуга включает в себя мытье головы до и после стрижки, укладку с применением профессиональных стайлинговых средств.",
        60,
        4000,
        7,
    ),
    (
        8,
        "ЖЕНСКИЕ СТРИЖКИ",
        "Стрижка чёлки",
        "",
        "",
        30,
        1500,
        8,
    ),
    (
        9,
        "ЖЕНСКИЕ СТРИЖКИ",
        "Женская стрижка «Я не знаю, что хочу»",
        "",
        "Консультация 30 мин + стрижка 1 час 30 мин. Подбор стрижки по форме лица, типу волос, строению костной структуры головы. Форма стрижки для лучшей версии клиента.",
        120,
        7000,
        9,
    ),
    (
        10,
        "УХОД & SPA",
        "Пилинг и массаж головы",
        "",
        "Расслабляющая лечебная процедура SPA-ухода и массажа, направленная на решение проблем кожи головы и волос, улучшение эмоционального состояния клиента. Массаж выполняется с использованием профессиональной косметики. Процедура снимает головные боли, мышечные спазмы, улучшает тонус кожи, нормализует работу сальных желез, стимулирует кровообращение, оказывает лифтинговое и антивозрастное действие, решает проблему выпадения волос и стимулирует их рост.",
        15,
        2000,
        10,
    ),
]


class PgRow(dict):
    def __init__(self, cols: list[str], values: tuple):
        super().__init__(zip(cols, values))
        self._values = values

    def __getitem__(self, key):
        if isinstance(key, int):
            return self._values[key]
        return super().__getitem__(key)


class PgCursorWrapper:
    def __init__(self, cur):
        self._cur = cur
        self._cols = [d[0] for d in cur.description] if cur.description else []

    def fetchone(self):
        row = self._cur.fetchone()
        if row is None:
            return None
        return PgRow(self._cols, row)

    def fetchall(self):
        return [PgRow(self._cols, r) for r in self._cur.fetchall()]


class PgConnWrapper:
    def __init__(self, raw_conn):
        self._conn = raw_conn

    def _convert_sql(self, sql: str) -> str:
        return sql.replace("?", "%s")

    def execute(self, sql: str, params: tuple | list = ()):
        cur = self._conn.cursor()
        cur.execute(self._convert_sql(sql), params)
        return PgCursorWrapper(cur)

    def executemany(self, sql: str, seq):
        cur = self._conn.cursor()
        cur.executemany(self._convert_sql(sql), seq)
        return PgCursorWrapper(cur)

    def commit(self):
        self._conn.commit()

    def close(self):
        self._conn.close()


def _is_postgres() -> bool:
    return bool(os.environ.get("DATABASE_URL", "").strip())


def get_conn():
    db_url = os.environ.get("DATABASE_URL", "").strip()
    if db_url:
        import pg8000.dbapi

        parsed = urlparse(db_url)
        ssl_ctx = ssl.create_default_context()
        ssl_ctx.check_hostname = False
        ssl_ctx.verify_mode = ssl.CERT_NONE
        raw = pg8000.dbapi.connect(
            user=unquote(parsed.username or ""),
            password=unquote(parsed.password or ""),
            host=parsed.hostname or "localhost",
            port=parsed.port or 5432,
            database=(parsed.path or "").lstrip("/"),
            ssl_context=ssl_ctx if "sslmode=disable" not in db_url else None,
        )
        return PgConnWrapper(raw)

    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def hash_pin(pin: str, salt: str | None = None) -> str:
    if salt is None:
        salt = secrets.token_hex(8)
    digest = hashlib.sha256(f"{salt}:{pin}".encode("utf-8")).hexdigest()
    return f"{salt}${digest}"


def verify_pin(pin: str, stored: str) -> bool:
    if "$" not in stored:
        return False
    salt, _ = stored.split("$", 1)
    return secrets.compare_digest(hash_pin(pin, salt), stored)


def init_db() -> None:
    conn = get_conn()
    is_pg = _is_postgres()
    try:
        if is_pg:
            ddl_statements = [
                """
                CREATE TABLE IF NOT EXISTS services (
                    id INTEGER PRIMARY KEY,
                    category TEXT NOT NULL,
                    name TEXT NOT NULL,
                    subtitle TEXT NOT NULL DEFAULT '',
                    description TEXT NOT NULL DEFAULT '',
                    duration_min INTEGER NOT NULL,
                    price_rsd INTEGER NOT NULL,
                    sort_order INTEGER NOT NULL DEFAULT 0,
                    active INTEGER NOT NULL DEFAULT 1
                )
                """,
                """
                CREATE TABLE IF NOT EXISTS working_blocks (
                    id SERIAL PRIMARY KEY,
                    date TEXT NOT NULL,
                    start_min INTEGER NOT NULL,
                    end_min INTEGER NOT NULL
                )
                """,
                "CREATE INDEX IF NOT EXISTS idx_wb_date ON working_blocks(date)",
                """
                CREATE TABLE IF NOT EXISTS bookings (
                    id SERIAL PRIMARY KEY,
                    uid TEXT NOT NULL UNIQUE,
                    service_id INTEGER NOT NULL REFERENCES services(id),
                    service_name TEXT NOT NULL,
                    duration_min INTEGER NOT NULL,
                    price_rsd INTEGER NOT NULL,
                    date TEXT NOT NULL,
                    start_min INTEGER NOT NULL,
                    end_min INTEGER NOT NULL,
                    client_name TEXT NOT NULL,
                    client_phone TEXT NOT NULL,
                    client_telegram TEXT NOT NULL,
                    notes TEXT NOT NULL DEFAULT '',
                    marketing_opt_in INTEGER NOT NULL DEFAULT 0,
                    status TEXT NOT NULL DEFAULT 'confirmed',
                    created_at TEXT NOT NULL
                )
                """,
                "CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(date)",
                """
                CREATE TABLE IF NOT EXISTS external_busy_events (
                    id SERIAL PRIMARY KEY,
                    date TEXT NOT NULL,
                    start_min INTEGER NOT NULL,
                    end_min INTEGER NOT NULL,
                    summary TEXT NOT NULL DEFAULT '',
                    uid TEXT NOT NULL DEFAULT ''
                )
                """,
                "CREATE INDEX IF NOT EXISTS idx_ext_date ON external_busy_events(date)",
                """
                CREATE TABLE IF NOT EXISTS settings (
                    key TEXT PRIMARY KEY,
                    value TEXT NOT NULL
                )
                """,
            ]
            for stmt in ddl_statements:
                conn.execute(stmt)
        else:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS services (
                    id INTEGER PRIMARY KEY,
                    category TEXT NOT NULL,
                    name TEXT NOT NULL,
                    subtitle TEXT NOT NULL DEFAULT '',
                    description TEXT NOT NULL DEFAULT '',
                    duration_min INTEGER NOT NULL,
                    price_rsd INTEGER NOT NULL,
                    sort_order INTEGER NOT NULL DEFAULT 0,
                    active INTEGER NOT NULL DEFAULT 1
                );

                CREATE TABLE IF NOT EXISTS working_blocks (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    date TEXT NOT NULL,
                    start_min INTEGER NOT NULL,
                    end_min INTEGER NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_wb_date ON working_blocks(date);

                CREATE TABLE IF NOT EXISTS bookings (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    uid TEXT NOT NULL UNIQUE,
                    service_id INTEGER NOT NULL REFERENCES services(id),
                    service_name TEXT NOT NULL,
                    duration_min INTEGER NOT NULL,
                    price_rsd INTEGER NOT NULL,
                    date TEXT NOT NULL,
                    start_min INTEGER NOT NULL,
                    end_min INTEGER NOT NULL,
                    client_name TEXT NOT NULL,
                    client_phone TEXT NOT NULL,
                    client_telegram TEXT NOT NULL,
                    notes TEXT NOT NULL DEFAULT '',
                    marketing_opt_in INTEGER NOT NULL DEFAULT 0,
                    status TEXT NOT NULL DEFAULT 'confirmed',
                    created_at TEXT NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(date);

                CREATE TABLE IF NOT EXISTS external_busy_events (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    date TEXT NOT NULL,
                    start_min INTEGER NOT NULL,
                    end_min INTEGER NOT NULL,
                    summary TEXT NOT NULL DEFAULT '',
                    uid TEXT NOT NULL DEFAULT ''
                );
                CREATE INDEX IF NOT EXISTS idx_ext_date ON external_busy_events(date);

                CREATE TABLE IF NOT EXISTS settings (
                    key TEXT PRIMARY KEY,
                    value TEXT NOT NULL
                );
                """
            )

        if is_pg:
            conn.execute(
                "ALTER TABLE bookings ADD COLUMN IF NOT EXISTS marketing_opt_in INTEGER NOT NULL DEFAULT 0"
            )
        else:
            cols = [r[1] for r in conn.execute("PRAGMA table_info(bookings)").fetchall()]
            if "marketing_opt_in" not in cols:
                conn.execute("ALTER TABLE bookings ADD COLUMN marketing_opt_in INTEGER NOT NULL DEFAULT 0")

        count = conn.execute("SELECT COUNT(*) FROM services").fetchone()[0]
        if count == 0:
            conn.executemany(
                """
                INSERT INTO services (id, category, name, subtitle, description, duration_min, price_rsd, sort_order)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                INITIAL_SERVICES,
            )

        defaults = {
            "admin_pin_hash": hash_pin("1234"),
            "feed_token": secrets.token_urlsafe(18),
            "external_ical_url": "",
            "last_ical_sync": "",
            "timezone": DEFAULT_TZ,
        }
        insert_setting_sql = (
            "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO NOTHING"
            if is_pg
            else "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)"
        )
        for k, v in defaults.items():
            conn.execute(insert_setting_sql, (k, v))

        # Seed a default sample schedule for the next 7 days if working_blocks is empty
        # so the app is immediately testable out of the box.
        wb_count = conn.execute("SELECT COUNT(*) FROM working_blocks").fetchone()[0]
        if wb_count == 0:
            tz = get_tz(DEFAULT_TZ)
            today = datetime.now(tz).date()
            for offset in range(0, 7):
                d = today + timedelta(days=offset)
                if d.weekday() != 6:  # Mon-Sat 10:00 - 20:00
                    conn.execute(
                        "INSERT INTO working_blocks (date, start_min, end_min) VALUES (?, ?, ?)",
                        (d.isoformat(), 600, 1200),
                    )
        conn.commit()
    finally:
        conn.close()


def get_setting(conn: sqlite3.Connection, key: str, default: str = "") -> str:
    row = conn.execute("SELECT value FROM settings WHERE key = ?", (key,)).fetchone()
    return row["value"] if row else default


def set_setting(conn: sqlite3.Connection, key: str, value: str) -> None:
    conn.execute(
        "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        (key, value),
    )


def _merge_intervals(intervals: list[tuple[int, int]]) -> list[tuple[int, int]]:
    if not intervals:
        return []
    sorted_iv = sorted(intervals, key=lambda x: (x[0], x[1]))
    merged = [sorted_iv[0]]
    for s, e in sorted_iv[1:]:
        prev_s, prev_e = merged[-1]
        if s <= prev_e:
            merged[-1] = (prev_s, max(prev_e, e))
        else:
            merged.append((s, e))
    return merged


def _subtract_interval(
    intervals: list[tuple[int, int]], rem_s: int, rem_e: int
) -> list[tuple[int, int]]:
    result = []
    for s, e in intervals:
        if rem_e <= s or rem_s >= e:
            result.append((s, e))
        else:
            if s < rem_s:
                result.append((s, rem_s))
            if rem_e < e:
                result.append((rem_e, e))
    return result


def set_working_range(
    conn: sqlite3.Connection, target_date: str, start_min: int, end_min: int, is_working: bool
) -> list[dict]:
    """Paint [start_min, end_min) as working or non-working on target_date."""
    start_min = max(0, min(1440, start_min))
    end_min = max(0, min(1440, end_min))
    if end_min <= start_min:
        return get_working_blocks(conn, target_date)

    rows = conn.execute(
        "SELECT start_min, end_min FROM working_blocks WHERE date = ?", (target_date,)
    ).fetchall()
    intervals = [(r["start_min"], r["end_min"]) for r in rows]

    if is_working:
        intervals.append((start_min, end_min))
        updated = _merge_intervals(intervals)
    else:
        updated = _subtract_interval(intervals, start_min, end_min)

    conn.execute("DELETE FROM working_blocks WHERE date = ?", (target_date,))
    for s, e in updated:
        conn.execute(
            "INSERT INTO working_blocks (date, start_min, end_min) VALUES (?, ?, ?)",
            (target_date, s, e),
        )
    conn.commit()
    return get_working_blocks(conn, target_date)


def get_working_blocks(conn: sqlite3.Connection, target_date: str) -> list[dict]:
    rows = conn.execute(
        "SELECT id, date, start_min, end_min FROM working_blocks WHERE date = ? ORDER BY start_min",
        (target_date,),
    ).fetchall()
    return [dict(r) for r in rows]


def duplicate_schedule(
    conn: sqlite3.Connection,
    source_start: str,
    source_days: int,
    target_start: str,
    target_days: int,
    overwrite: bool = True,
) -> dict:
    """
    Duplicate a pattern of `source_days` (e.g. 1 day or 7 days) starting at `source_start`
    across `target_days` (e.g. 7 for a week, 30 for a month) starting at `target_start`.
    """
    src_date = date.fromisoformat(source_start)
    tgt_date = date.fromisoformat(target_start)

    pattern: list[list[tuple[int, int]]] = []
    for i in range(source_days):
        d_str = (src_date + timedelta(days=i)).isoformat()
        rows = conn.execute(
            "SELECT start_min, end_min FROM working_blocks WHERE date = ? ORDER BY start_min",
            (d_str,),
        ).fetchall()
        pattern.append([(r["start_min"], r["end_min"]) for r in rows])

    updated_dates = 0
    skipped_dates = 0
    for i in range(target_days):
        d_str = (tgt_date + timedelta(days=i)).isoformat()
        day_blocks = pattern[i % source_days]

        if not overwrite:
            existing = conn.execute(
                "SELECT COUNT(*) FROM working_blocks WHERE date = ?", (d_str,)
            ).fetchone()[0]
            if existing > 0:
                skipped_dates += 1
                continue

        conn.execute("DELETE FROM working_blocks WHERE date = ?", (d_str,))
        for s, e in day_blocks:
            conn.execute(
                "INSERT INTO working_blocks (date, start_min, end_min) VALUES (?, ?, ?)",
                (d_str, s, e),
            )
        updated_dates += 1

    conn.commit()
    return {"updated_dates": updated_dates, "skipped_dates": skipped_dates}


def get_available_slots(
    conn: sqlite3.Connection, target_date: str, duration_min: int
) -> list[int]:
    """Return list of available start_min (in 30-min intervals) for a service duration."""
    tz_name = get_setting(conn, "timezone", DEFAULT_TZ)
    now_local = datetime.now(get_tz(tz_name))
    today_str = now_local.date().isoformat()
    if target_date < today_str:
        return []

    wb_rows = conn.execute(
        "SELECT start_min, end_min FROM working_blocks WHERE date = ? ORDER BY start_min",
        (target_date,),
    ).fetchall()
    if not wb_rows:
        return []
    work_intervals = [(r["start_min"], r["end_min"]) for r in wb_rows]

    booking_rows = conn.execute(
        "SELECT start_min, end_min FROM bookings WHERE date = ? AND status = 'confirmed'",
        (target_date,),
    ).fetchall()
    ext_rows = conn.execute(
        "SELECT start_min, end_min FROM external_busy_events WHERE date = ?",
        (target_date,),
    ).fetchall()
    busy_intervals = [(r["start_min"], r["end_min"]) for r in booking_rows] + [
        (r["start_min"], r["end_min"]) for r in ext_rows
    ]

    min_start = 0
    if target_date == today_str:
        min_start = now_local.hour * 60 + now_local.minute + 15

    slots: list[int] = []
    for t in range(0, 1440, 30):
        if t < min_start:
            continue
        end_t = t + duration_min
        if end_t > 1440:
            continue
        in_work = any(ws <= t and end_t <= we for ws, we in work_intervals)
        if not in_work:
            continue
        has_conflict = any(t < be and end_t > bs for bs, be in busy_intervals)
        if not has_conflict:
            slots.append(t)

    return slots


def create_booking(
    conn: sqlite3.Connection,
    service_id: int,
    target_date: str,
    start_min: int,
    client_name: str,
    client_phone: str,
    client_telegram: str,
    marketing_opt_in: bool = False,
) -> tuple[dict | None, str | None]:
    service = conn.execute(
        "SELECT * FROM services WHERE id = ? AND active = 1", (service_id,)
    ).fetchone()
    if not service:
        return None, "Услуга не найдена"

    duration_min = service["duration_min"]
    available = get_available_slots(conn, target_date, duration_min)
    if start_min not in available:
        return None, "Выбранное время уже занято или недоступно"

    uid = f"{uuid.uuid4()}@peterburg-subotica"
    tz_name = get_setting(conn, "timezone", DEFAULT_TZ)
    created_at = datetime.now(get_tz(tz_name)).isoformat()
    end_min = start_min + duration_min

    conn.execute(
        """
        INSERT INTO bookings (
            uid, service_id, service_name, duration_min, price_rsd,
            date, start_min, end_min, client_name, client_phone, client_telegram,
            marketing_opt_in, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?)
        """,
        (
            uid,
            service["id"],
            service["name"],
            duration_min,
            service["price_rsd"],
            target_date,
            start_min,
            end_min,
            client_name.strip(),
            client_phone.strip(),
            client_telegram.strip(),
            1 if marketing_opt_in else 0,
            created_at,
        ),
    )
    conn.commit()
    row = conn.execute("SELECT * FROM bookings WHERE uid = ?", (uid,)).fetchone()
    return dict(row), None
