"""Servidor de prueba con datos falsos para ver las 6 pantallas.
Correr:  pip install fastapi uvicorn jinja2   y luego   uvicorn main:app --reload
Abrir en el celular (misma red):  http://TU_IP:8000/mesas   (uvicorn main:app --host 0.0.0.0)
Los POST solo redirigen: la lógica real (BD, CoDi, webhook) va en tu backend.
"""
import json
from decimal import Decimal
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import RedirectResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

BASE = Path(__file__).parent
app = FastAPI()
app.mount("/static", StaticFiles(directory=BASE / "static"), name="static")
templates = Jinja2Templates(directory=BASE / "templates")


def mxn(valor) -> str:
    v = Decimal(str(valor))
    return f"${v:,.0f}" if v == v.to_integral() else f"${v:,.2f}"


templates.env.filters["mxn"] = mxn

MENU = json.loads((BASE / "data" / "menu.json").read_text(encoding="utf-8"))

MESA = {
    "id": 5, "numero": 5, "total": 575,
    "comensales": [
        {"id": 1, "subtotal": 260, "conceptos": [
            {"id": 11, "nombre": "Pizza", "cantidad": 1, "importe": 220, "pagado": False},
            {"id": 12, "nombre": "Coca", "cantidad": 1, "importe": 40, "pagado": False}]},
        {"id": 2, "subtotal": 195, "conceptos": [
            {"id": 21, "nombre": "Hamburguesa", "cantidad": 1, "importe": 160, "pagado": False},
            {"id": 22, "nombre": "Agua", "cantidad": 1, "importe": 35, "pagado": False}]},
        {"id": 3, "subtotal": 120, "conceptos": [
            {"id": 31, "nombre": "Tacos", "cantidad": 1, "importe": 120, "pagado": True}]},
    ],
}

PAGOS = [
    {"id": 1, "conceptos": "Pizza + Coca", "importe": 260, "metodo": "codi", "estado": "pagado", "etiqueta": "Pagado", "detalle": "CoDi"},
    {"id": 2, "conceptos": "Hamburguesa + Agua", "importe": 195, "metodo": "codi", "estado": "pendiente", "etiqueta": "Pendiente", "detalle": "CoDi enviado"},
    {"id": 3, "conceptos": "Tacos", "importe": 120, "metodo": "efectivo", "estado": "efectivo", "etiqueta": "Efectivo", "detalle": "Efectivo"},
]


def cuenta_de(pagos):
    total = sum(p["importe"] for p in pagos)
    cubierto = sum(p["importe"] for p in pagos if p["estado"] != "pendiente")
    return {"total": total, "cubierto": cubierto, "faltante": total - cubierto}


@app.get("/")
def inicio():
    return RedirectResponse("/mesas")


@app.get("/mesas")
def mesas(request: Request):
    datos = [
        {"numero": 3, "comensales": 2, "total": 310, "estado": "abierta", "etiqueta": "Abierta", "href": "/mesa/5"},
        {"numero": 5, "comensales": 3, "total": 575, "estado": "pagando", "etiqueta": "Pagando", "href": "/mesa/5/panel"},
        {"numero": 7, "comensales": 4, "total": None, "estado": "por-cobrar", "etiqueta": "Por cobrar", "href": "/mesa/5/qr"},
        {"numero": 8, "comensales": 2, "total": 420, "estado": "saldada", "etiqueta": "Saldada", "href": "/mesa/5/saldada"},
    ]
    return templates.TemplateResponse(request, "mesas.html", {"mesas": datos})


@app.get("/mesa/{mesa_id}")
def mesa(request: Request, mesa_id: int):
    return templates.TemplateResponse(request, "mesa.html", {"mesa": MESA, "menu": MENU})


@app.get("/mesa/{mesa_id}/qr")
def qr(request: Request, mesa_id: int):
    # qr_src: data URI o ruta de imagen (p. ej. generada con la librería `segno` o `qrcode`)
    return templates.TemplateResponse(request, "qr.html", {"mesa": MESA, "qr_src": None})


@app.get("/mesa/{mesa_id}/pagar")
def pagar(request: Request, mesa_id: int):
    pendiente = sum(r["importe"] for c in MESA["comensales"] for r in c["conceptos"] if not r["pagado"])
    return templates.TemplateResponse(
        request, "pagar.html", {"mesa": MESA, "partes": len(MESA["comensales"]), "pendiente": pendiente})


@app.get("/mesa/{mesa_id}/panel")
def panel(request: Request, mesa_id: int):
    return templates.TemplateResponse(request, "panel.html", panel_ctx())


@app.get("/mesa/{mesa_id}/panel/fragmento")
def panel_fragmento(request: Request, mesa_id: int):
    return templates.TemplateResponse(request, "_panel_vivo.html", panel_ctx())


def panel_ctx():
    return {"mesa": MESA, "pagos": PAGOS, "cuenta": cuenta_de(PAGOS),
            "actividad": [{"hora": "12:41", "texto": "Pizza + Coca pagado, $260 (CoDi)"}]}


@app.get("/mesa/{mesa_id}/saldada")
def saldada(request: Request, mesa_id: int):
    return templates.TemplateResponse(request, "saldada.html", {"mesa": MESA, "pagos": PAGOS, "cuenta": cuenta_de(PAGOS)})


# --- POST de prueba: solo redirigen -----------------------------------------
def _ir(url):
    return RedirectResponse(url, status_code=303)

@app.post("/mesas")
def abrir_mesa(): return _ir("/mesas")

@app.post("/mesa/{mesa_id}/comensales")
@app.post("/mesa/{mesa_id}/conceptos")
def editar(mesa_id: int): return _ir(f"/mesa/{mesa_id}")

@app.post("/mesa/{mesa_id}/pagar")
@app.post("/mesa/{mesa_id}/pagos/{pago_id}/reenviar")
@app.post("/mesa/{mesa_id}/pagos/{pago_id}/efectivo")
def pagos(mesa_id: int, pago_id: int = 0): return _ir(f"/mesa/{mesa_id}/panel")

@app.post("/mesa/{mesa_id}/cerrar")
def cerrar(mesa_id: int): return _ir(f"/mesa/{mesa_id}/saldada")
