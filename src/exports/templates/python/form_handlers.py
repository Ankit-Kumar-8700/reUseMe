"""Validate and discard demo submissions without retaining field values."""

import datetime
import decimal
import hmac
import os
import re
import secrets
import threading
import time
from urllib.parse import parse_qs, urlsplit

MAX_BODY = 32768
TOKEN_AGE = 300
_attempts = {}
_lock = threading.Lock()


def request_origin(url, client):
    address = urlsplit(url)
    origin = f"{address.scheme}://{address.netloc}"
    configured = os.environ.get("SITE_PUBLIC_ORIGIN", "").rstrip("/")
    if address.scheme == "https" and configured == origin:
        return origin
    if address.scheme == "http" and address.hostname in {"localhost", "127.0.0.1", "::1"} and client in {"127.0.0.1", "::1"}:
        return origin
    return None


def _sign(key, form, nonce, timestamp):
    return hmac.digest(key, f"{form}:{nonce}:{timestamp}".encode(), "sha256").hex()


def key():
    value = os.environ.get("SITE_FORM_SECRET", "").encode()
    return value if len(value) >= 32 else None


def issue_token(secret, form, nonce):
    if not nonce or not re.fullmatch(r"[A-Za-z0-9_-]{32,80}", nonce):
        nonce = secrets.token_urlsafe(32)
    timestamp = str(int(time.time()))
    return nonce, timestamp + "." + _sign(secret, form, nonce, timestamp)


def valid_token(secret, form, nonce, token):
    if not nonce or not token or not re.fullmatch(r"[A-Za-z0-9_-]{32,80}", nonce):
        return False
    if not re.fullmatch(r"\d{1,12}\.[a-f0-9]{64}", token):
        return False
    timestamp, signature = token.split(".")
    return 0 <= time.time() - int(timestamp) <= TOKEN_AGE and hmac.compare_digest(signature, _sign(secret, form, nonce, timestamp))


def rate_allowed(client):
    minute = int(time.monotonic() // 60)
    with _lock:
        if len(_attempts) >= 2048:
            for address, (since, _) in list(_attempts.items()):
                if since != minute:
                    del _attempts[address]
        if len(_attempts) >= 2048 and client not in _attempts:
            return False
        since, count = _attempts.get(client, (minute, 0))
        count = count + 1 if since == minute else 1
        _attempts[client] = minute, count
        return count <= 12


def _valid_value(value, field):
    kind = field["kind"]
    if len(value) > field["limit"]:
        return False
    if "choices" in field:
        return value in field["choices"]
    if kind == "email":
        return bool(re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", value))
    if kind == "tel":
        return bool(re.fullmatch(r"[+0-9 ().-]{3,40}", value))
    if kind == "number":
        amount = decimal.Decimal(value)
        return amount.is_finite() and ("max" not in field or amount <= field["max"])
    if kind == "date":
        return bool(re.fullmatch(r"\d{4}-\d{2}-\d{2}", value)) and bool(datetime.date.fromisoformat(value))
    if kind == "time":
        return bool(re.fullmatch(r"\d{2}:\d{2}(?::\d{2})?", value)) and bool(datetime.time.fromisoformat(value))
    return True


def validate_submission(body, fields):
    try:
        values = parse_qs(body.decode(), keep_blank_values=True, max_num_fields=40, errors="strict")
        if any(values.pop("__reuseme_trap", ())) or set(values) - fields.keys():
            return False
        for name, field in fields.items():
            submitted = values.get(name, [])
            if not submitted or submitted == [""]:
                if field["required"]:
                    return False
                continue
            if len(submitted) != 1 or not _valid_value(submitted[0], field):
                return False
        return True
    except (ValueError, UnicodeError, decimal.InvalidOperation):
        return False
