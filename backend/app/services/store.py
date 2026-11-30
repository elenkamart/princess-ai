"""Small SQLite store: accounts with try-on credits, purchases, login codes, sessions.

One file, no server. Every credit change is a single SQL statement, so two
requests can never spend the same credit twice.
"""

from __future__ import annotations

import sqlite3
import threading
import time
from pathlib import Path

SCHEMA = """
CREATE TABLE IF NOT EXISTS accounts (
    email TEXT PRIMARY KEY,
    credits INTEGER NOT NULL DEFAULT 0 CHECK (credits >= 0),
    stripe_customer TEXT,
    created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS purchases (
    session_id TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    credits INTEGER NOT NULL,
    payment_intent TEXT,
    status TEXT NOT NULL,
    token_claimed INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS purchases_pi ON purchases (payment_intent);
CREATE TABLE IF NOT EXISTS login_codes (
    email TEXT NOT NULL,
    code_hash TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    expires_at INTEGER NOT NULL
);
"""


class Store:
    def __init__(self, path: str) -> None:
        if path != ":memory:":
            Path(path).parent.mkdir(parents=True, exist_ok=True)
        self._db = sqlite3.connect(path, check_same_thread=False, isolation_level=None)
        self._db.row_factory = sqlite3.Row
        self._lock = threading.Lock()
        with self._lock:
            self._db.executescript(SCHEMA)

    def _exec(self, sql: str, args: tuple = ()) -> sqlite3.Cursor:
        with self._lock:
            return self._db.execute(sql, args)

    # accounts ---------------------------------------------------------------
    def ensure_account(self, email: str, stripe_customer: str | None = None) -> None:
        self._exec(
            "INSERT INTO accounts (email, credits, stripe_customer, created_at) VALUES (?, 0, ?, ?) "
            "ON CONFLICT(email) DO UPDATE SET stripe_customer = COALESCE(excluded.stripe_customer, accounts.stripe_customer)",
            (email, stripe_customer, int(time.time())),
        )

    def credits(self, email: str) -> int:
        row = self._exec("SELECT credits FROM accounts WHERE email = ?", (email,)).fetchone()
        return row["credits"] if row else 0

    def spend_credit(self, email: str) -> bool:
        cur = self._exec("UPDATE accounts SET credits = credits - 1 WHERE email = ? AND credits > 0", (email,))
        return cur.rowcount == 1

    def add_credits(self, email: str, amount: int) -> None:
        self.ensure_account(email)
        self._exec("UPDATE accounts SET credits = credits + ? WHERE email = ?", (amount, email))

    def remove_credits(self, email: str, amount: int) -> None:
        self._exec("UPDATE accounts SET credits = MAX(credits - ?, 0) WHERE email = ?", (amount, email))

    # purchases --------------------------------------------------------------
    def record_purchase(self, session_id: str, email: str, credits: int, payment_intent: str | None) -> bool:
        """Insert a paid purchase and add its credits. False if it was already recorded."""
        with self._lock:
            try:
                self._db.execute("BEGIN IMMEDIATE")
                cur = self._db.execute(
                    "INSERT OR IGNORE INTO purchases (session_id, email, credits, payment_intent, status, created_at) "
                    "VALUES (?, ?, ?, ?, 'paid', ?)",
                    (session_id, email, credits, payment_intent, int(time.time())),
                )
                if cur.rowcount == 0:
                    self._db.execute("ROLLBACK")
                    return False
                self._db.execute(
                    "INSERT INTO accounts (email, credits, created_at) VALUES (?, 0, ?) ON CONFLICT(email) DO NOTHING",
                    (email, int(time.time())),
                )
                self._db.execute("UPDATE accounts SET credits = credits + ? WHERE email = ?", (credits, email))
                self._db.execute("COMMIT")
                return True
            except Exception:
                self._db.execute("ROLLBACK")
                raise

    def purchase(self, session_id: str) -> sqlite3.Row | None:
        return self._exec("SELECT * FROM purchases WHERE session_id = ?", (session_id,)).fetchone()

    def purchase_by_payment_intent(self, payment_intent: str) -> sqlite3.Row | None:
        return self._exec("SELECT * FROM purchases WHERE payment_intent = ?", (payment_intent,)).fetchone()

    def reverse_purchase(self, session_id: str, status: str) -> bool:
        """Mark a purchase refunded/disputed and take back its credits (never below zero), once."""
        row = self.purchase(session_id)
        if not row or row["status"] != "paid":
            return False
        cur = self._exec("UPDATE purchases SET status = ? WHERE session_id = ? AND status = 'paid'", (status, session_id))
        if cur.rowcount == 1:
            self.remove_credits(row["email"], row["credits"])
            return True
        return False

    def claim_token(self, session_id: str) -> bool:
        cur = self._exec("UPDATE purchases SET token_claimed = 1 WHERE session_id = ? AND token_claimed = 0", (session_id,))
        return cur.rowcount == 1

    # login codes and sessions ------------------------------------------------
    def save_code(self, email: str, code_hash: str, ttl: int) -> None:
        now = int(time.time())
        self._exec("DELETE FROM login_codes WHERE created_at < ?", (now - 3600,))
        self._exec(
            "INSERT INTO login_codes (email, code_hash, expires_at, created_at) VALUES (?, ?, ?, ?)",
            (email, code_hash, now + ttl, now),
        )

    def codes_sent_since(self, email: str, since: int) -> int:
        row = self._exec("SELECT COUNT(*) AS n FROM login_codes WHERE email = ? AND created_at >= ?", (email, since)).fetchone()
        return row["n"]

    def login_code(self, email: str) -> sqlite3.Row | None:
        return self._exec("SELECT rowid, * FROM login_codes WHERE email = ? AND expires_at >= ? ORDER BY created_at DESC, rowid DESC LIMIT 1", (email, int(time.time()))).fetchone()

    def bump_attempts(self, rowid: int) -> None:
        self._exec("UPDATE login_codes SET attempts = attempts + 1 WHERE rowid = ?", (rowid,))

    def use_code(self, rowid: int) -> None:
        """Spend a code: it and every older code stop working, but still count toward the hourly limit."""
        self._exec("UPDATE login_codes SET expires_at = 0 WHERE email = (SELECT email FROM login_codes WHERE rowid = ?)", (rowid,))

    def save_session(self, token_hash: str, email: str, ttl: int) -> None:
        self._exec("INSERT INTO sessions (token_hash, email, expires_at) VALUES (?, ?, ?)", (token_hash, email, int(time.time()) + ttl))

    def session_email(self, token_hash: str) -> str | None:
        row = self._exec("SELECT email FROM sessions WHERE token_hash = ? AND expires_at >= ?", (token_hash, int(time.time()))).fetchone()
        return row["email"] if row else None

    def delete_session(self, token_hash: str) -> None:
        self._exec("DELETE FROM sessions WHERE token_hash = ?", (token_hash,))
