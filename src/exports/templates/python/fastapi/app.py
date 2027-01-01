"""Serve the exported site with FastAPI."""

import json
import os
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from starlette.exceptions import HTTPException as StarletteHTTPException
from starlette.middleware.trustedhost import TrustedHostMiddleware
from site_app import form_handlers as forms
from site_app.page_windows import page_windows

ROOT = Path(__file__).resolve().parent
CONFIG = json.loads((ROOT / "site_app" / "site.json").read_text(encoding="utf-8"))
app = FastAPI(openapi_url=None, docs_url=None, redoc_url=None)
hosts = [host.strip() for host in os.environ.get("SITE_ALLOWED_HOSTS", "").split(",") if host.strip()]
if hosts:
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=hosts)
app.mount("/static", StaticFiles(directory=ROOT / "static"), name="static")
templates = Jinja2Templates(directory=ROOT / "templates")


@app.get("/_reuseme/forms/{form}/token")
async def form_token(form: str, request: Request):
    client = request.client.host if request.client else None
    origin = forms.request_origin(str(request.url), client)
    secret = forms.key()
    if form not in CONFIG["forms"]:
        return Response(status_code=404)
    if not origin or not secret or request.headers.get("sec-fetch-site") not in {None, "same-origin"}:
        return Response(status_code=403)
    secure = origin.startswith("https:")
    cookie = "__Host-reuseme_form" if secure else "reuseme_local_form"
    nonce, token = forms.issue_token(secret, form, request.cookies.get(cookie))
    response = JSONResponse({"token": token}, headers={"Cache-Control": "no-store"})
    response.set_cookie(cookie, nonce, secure=secure, httponly=True, samesite="strict", max_age=forms.TOKEN_AGE, path="/")
    return response


@app.post("/_reuseme/forms/{form}")
async def form_submission(form: str, request: Request):
    fields = CONFIG["forms"].get(form)
    client = request.client.host if request.client else None
    origin = forms.request_origin(str(request.url), client)
    secret = forms.key()
    if fields is None:
        return Response(status_code=404)
    if not origin or not secret or request.headers.get("origin") != origin:
        return Response(status_code=403)
    cookie = "__Host-reuseme_form" if origin.startswith("https:") else "reuseme_local_form"
    if not forms.valid_token(secret, form, request.cookies.get(cookie), request.headers.get("x-reuseme-form-token")):
        return Response(status_code=403)
    if not forms.rate_allowed(client):
        return Response(status_code=429)
    if request.headers.get("content-type", "").split(";")[0].strip() != "application/x-www-form-urlencoded":
        return Response(status_code=415)
    body = bytearray()
    async for chunk in request.stream():
        if len(body) + len(chunk) > forms.MAX_BODY:
            return Response(status_code=413)
        body.extend(chunk)
    if not forms.validate_submission(body, fields):
        return Response(status_code=422)
    return Response(status_code=204, headers={"Cache-Control": "no-store"})


def page_view(template):
    async def view(request: Request):
        windows = page_windows(CONFIG["pagination"].get(template, {}), request.query_params)
        return templates.TemplateResponse(request=request, name=template, context={"windows": windows})
    return view


for index, page in enumerate(CONFIG["pages"]):
    app.add_api_route(page["route"], page_view(page["template"]),
                      methods=["GET", "HEAD"], response_class=HTMLResponse, name=f"page_{index}")
    if page["route"] == "/":
        app.add_api_route("/index.html", page_view(page["template"]),
                          methods=["GET", "HEAD"], response_class=HTMLResponse, name="index_alias")


@app.api_route("/robots.txt", methods=["GET", "HEAD"])
@app.api_route("/sitemap.xml", methods=["GET", "HEAD"])
async def public_metadata(request: Request):
    filename = request.url.path.rsplit("/", 1)[-1]
    file = ROOT / "static" / filename
    if not file.is_file():
        raise HTTPException(status_code=404)
    return FileResponse(file)


@app.exception_handler(404)
async def missing(request: Request, _error: StarletteHTTPException):
    return templates.TemplateResponse(request=request, name="404.html", status_code=404)


@app.middleware("http")
async def response_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "same-origin"
    return response
