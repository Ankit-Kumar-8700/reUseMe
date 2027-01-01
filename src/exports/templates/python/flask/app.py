"""Serve the exported site with Flask."""

import json
import os
from pathlib import Path

from flask import Flask, jsonify, render_template, request, send_from_directory
from site_app import form_handlers as forms
from site_app.page_windows import page_windows

ROOT = Path(__file__).resolve().parent
CONFIG = json.loads((ROOT / "site_app" / "site.json").read_text(encoding="utf-8"))
app = Flask(__name__)
hosts = os.environ.get("SITE_ALLOWED_HOSTS", "").split(",")
app.config["TRUSTED_HOSTS"] = [host.strip() for host in hosts if host.strip()] or None
app.config["MAX_CONTENT_LENGTH"] = forms.MAX_BODY


@app.get("/_reuseme/forms/<form>/token")
def form_token(form):
    origin = forms.request_origin(request.url, request.remote_addr)
    secret = forms.key()
    if form not in CONFIG["forms"]:
        return "", 404
    if not origin or not secret or request.headers.get("Sec-Fetch-Site") not in {None, "same-origin"}:
        return "", 403
    secure = origin.startswith("https:")
    cookie = "__Host-reuseme_form" if secure else "reuseme_local_form"
    nonce, token = forms.issue_token(secret, form, request.cookies.get(cookie))
    response = jsonify(token=token)
    response.headers["Cache-Control"] = "no-store"
    response.set_cookie(cookie, nonce, secure=secure, httponly=True, samesite="Strict", max_age=forms.TOKEN_AGE, path="/")
    return response


@app.post("/_reuseme/forms/<form>")
def form_submission(form):
    fields = CONFIG["forms"].get(form)
    origin = forms.request_origin(request.url, request.remote_addr)
    secret = forms.key()
    if fields is None:
        return "", 404
    if not origin or not secret or request.headers.get("Origin") != origin:
        return "", 403
    cookie = "__Host-reuseme_form" if origin.startswith("https:") else "reuseme_local_form"
    if not forms.valid_token(secret, form, request.cookies.get(cookie), request.headers.get("X-ReuseMe-Form-Token")):
        return "", 403
    if not forms.rate_allowed(request.remote_addr):
        return "", 429
    if request.mimetype != "application/x-www-form-urlencoded":
        return "", 415
    if not forms.validate_submission(request.get_data(cache=False), fields):
        return "", 422
    return "", 204, {"Cache-Control": "no-store"}


def page_view(template):
    def view():
        return render_template(template, windows=page_windows(CONFIG["pagination"].get(template, {}), request.args))
    return view


for index, page in enumerate(CONFIG["pages"]):
    app.add_url_rule(page["route"], f"page_{index}", page_view(page["template"]))
    if page["route"] == "/":
        app.add_url_rule("/index.html", "index_alias", page_view(page["template"]))


@app.get("/robots.txt")
@app.get("/sitemap.xml")
def public_metadata():
    return send_from_directory(ROOT / "static", request.path[1:])


@app.errorhandler(404)
def missing(_error):
    return render_template("404.html"), 404


@app.after_request
def response_headers(response):
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "same-origin"
    return response
