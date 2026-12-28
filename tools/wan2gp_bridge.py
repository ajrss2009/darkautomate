#!/usr/bin/env python3
"""Ponte FilmForge <-> Wan2GP (API Python `shared.api`).

Executar com o Python do ambiente do Wan2GP, com cwd = pasta do Wan2GP:
    python wan2gp_bridge.py --root C:\\Wan2GP [--cli-arg ...]

Protocolo: uma requisição JSON por linha em stdin; respostas em stdout, linhas "@@FORGE@@ {json}".
Operações: {"id","op":"generate","model_type","settings",["output_dir"]} | {"op":"models"} | {"op":"availability"} |
           {"op":"postprocess","source","spatial","temporal"} | {"op":"defaults","model_type"} | {"op":"cancel"} | {"op":"quit"}
O modelo permanece carregado entre requisições (processo persistente).
"""
import argparse, json, os, queue, sys, threading, time, traceback
from pathlib import Path

TAG = "@@FORGE@@ "
def reply(obj):
    sys.stdout.write(TAG + json.dumps(obj, default=str, ensure_ascii=False) + "\n"); sys.stdout.flush()

# RefMods (plugin Refmods Studio do Wan2GP): identidade dos personagens injetada no MiniMax H3. Carregado na partida, se instalado.
REFMODS = {"patches": None, "api": None, "error": None}
def load_refmods(root):
    pdir = root / "plugins" / "refmods-studio"
    if not (pdir / "__init__.py").exists():
        REFMODS["error"] = "plugin refmods-studio não instalado"; return
    try:
        import importlib, importlib.util
        spec = importlib.util.spec_from_file_location("refmods_studio", pdir / "__init__.py", submodule_search_locations=[str(pdir)])
        pkg = importlib.util.module_from_spec(spec); sys.modules["refmods_studio"] = pkg; spec.loader.exec_module(pkg)
        patches = importlib.import_module("refmods_studio.refmods.patches")
        api = importlib.import_module("refmods_studio.refmods.studio_api")
        patches.install_patches()
        import wgp
        wgp.refresh_model_defs()
        # sem isto o custom_settings do pedido é descartado fora da interface
        patches.install_collect_custom_settings_patch(wgp.collect_custom_settings_from_inputs, lambda n, v: setattr(wgp, n, v))
        REFMODS["patches"], REFMODS["api"] = patches, api
    except Exception as e:
        REFMODS["error"] = f"{type(e).__name__}: {e}"

def run_job(job, cancel):
    while True:
        if cancel.is_set():
            try: job.cancel()
            except Exception: pass
            cancel.clear()
        try: return job.result(timeout=0.5)
        except TimeoutError: continue
        except Exception as e:
            if type(e).__name__ in ("TimeoutError", "Timeout"): continue
            raise

def refmods_state(session, mt, defaults, wanted, cancel, notes):
    """wanted: [{"name", "images": [...]}] -> valor de custom_settings[h3_refmod_state]; extrai (modo encode) o que faltar."""
    patches, api = REFMODS["patches"], REFMODS["api"]
    if not patches:
        notes.append(f"RefMods indisponível ({REFMODS['error']})"); return None
    have = {str(m.get("id") or m.get("name") or "").split(":")[-1] for m in api.list_mods()}
    picks = []
    for w in wanted:
        name = str(w.get("name") or ""); imgs = [p for p in (w.get("images") or []) if p and os.path.exists(p)]
        if not name or not imgs: continue
        if name not in have:
            spec = {"name": name, "mode": "encode", "concept_type": "identity", "image_paths": imgs, "video_paths": [], "audio_path": None,
                    "remove_background_images_ref": 0, "ref_resolution": 1024, "enc_resolution": 1024, "pool_h": 16, "pool_w": 16,
                    "latent_frames": 90, "identity": 500, "multiplier": 1, "max_tokens": 65536, "description": w.get("label") or name, "save": True,
                    "use_clip_audio": False, "video_trims": {}, "video_as_pictures": False, "pictures_per_second": 1.0, "merge": False,
                    "audio_seconds": 4.0, "order": [["img", p] for p in imgs], "clean_audio": False}
            t0 = time.time()
            ex = {**defaults, "model_type": mt, "video_length": 107, "custom_settings": {patches.SETTING_GENERATE: json.dumps({patches.EXTRACT_WRAPPER_KEY: spec})}}
            run_job(session.submit_task(ex), cancel)
            have = {str(m.get("id") or m.get("name") or "").split(":")[-1] for m in api.list_mods()}
            if name not in have:
                notes.append(f"RefMod {name}: extração não salvou o mod"); continue
            notes.append(f"RefMod {name} extraído em {time.time() - t0:.0f} s ({len(imgs)} imagem(ns))")
        picks.append({"id": name, "strength": float(w.get("strength") or 1.0), "on": True})
    return api.state_rows(picks) if picks else None

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", required=True)
    ap.add_argument("--cli-arg", action="append", default=[])
    a = ap.parse_args()
    root = Path(a.root).resolve()
    sys.path.insert(0, str(root)); os.chdir(root)
    try:
        from shared.api import init
        out_dir = root / "outputs"
        session = init(root=root, output_dir=out_dir, cli_args=a.cli_arg, console_output=False)
    except Exception as e:
        reply({"id": None, "ready": False, "error": f"falha ao iniciar Wan2GP em {root}: {e}"}); return 2
    load_refmods(root)
    reply({"id": None, "ready": True, "refmods": REFMODS["patches"] is not None, "refmodsError": REFMODS["error"]})

    # WINDOWS: uma thread parada lendo o stdin (pipe síncrono) TRAVA qualquer processo filho que herde esse stdin — o
    # OmniVoice chama o Whisper/ffmpeg para transcrever a voz de referência e o job ficava parado para sempre (GPU a 0%).
    # Os comandos são lidos de uma CÓPIA do stdin; o stdin padrão (fd 0, herdado pelos filhos) passa a ser o NUL.
    cmd_in = os.fdopen(os.dup(0), "r", encoding="utf-8")
    nul = os.open(os.devnull, os.O_RDONLY); os.dup2(nul, 0); os.close(nul)
    sys.stdin = open(os.devnull, "r")
    inbox: "queue.Queue[dict]" = queue.Queue()
    cancel = threading.Event()
    def reader():
        for line in cmd_in:
            line = line.strip()
            if not line: continue
            try: msg = json.loads(line)
            except Exception: continue
            if msg.get("op") == "cancel": cancel.set()
            else: inbox.put(msg)
        inbox.put({"op": "quit"})
    threading.Thread(target=reader, daemon=True).start()

    while True:
        msg = inbox.get(); rid = msg.get("id"); op = msg.get("op")
        if op == "quit": return 0
        try:
            if op == "models":
                defs = session.list_model_defs()
                reply({"id": rid, "ok": True, "models": defs})
            elif op == "availability":
                # modelos com pesos baixados (available) ou incompletos (partial), com o tipo de saída de cada um
                status = {a.get("model_type"): a.get("status") for a in session.list_model_availability()}
                keep = {k for k, v in status.items() if v in ("available", "partial")}
                out = []
                for m in session.list_model_metadata():
                    mt = m.get("model_type")
                    if mt not in keep: continue
                    md = m.get("metadata") or m
                    out.append({"model_type": mt, "name": m.get("name") or md.get("name") or mt, "status": status.get(mt),
                                "main_output": md.get("main_output") or [], "inputs": md.get("inputs") or [], "family": md.get("family_label") or md.get("family") or ""})
                reply({"id": rid, "ok": True, "models": out})
            elif op == "postprocess":
                # upscale (flashvsr*2, seedvr2*2, lanczos*2) e/ou fluidez (rife*2) de um vídeo pronto
                cancel.clear()
                job = session.submit_media_postprocessing(msg["source"], spatial_upsampling=msg.get("spatial") or "", temporal_upsampling=msg.get("temporal") or "")
                while True:
                    if cancel.is_set():
                        try: job.cancel()
                        except Exception: pass
                        cancel.clear()
                    try:
                        result = job.result(timeout=0.5); break
                    except Exception as e:
                        if type(e).__name__ in ("TimeoutError", "Timeout"): continue
                        raise
                files = [str(f) for f in (getattr(result, "generated_files", None) or [])]
                errs = [getattr(e, "message", str(e)) for e in (getattr(result, "errors", None) or [])]
                reply({"id": rid, "ok": bool(files) and not errs, "files": files, "errors": errs, "cancelled": bool(getattr(result, "cancelled", False))})
            elif op == "defaults":
                reply({"id": rid, "ok": True, "defaults": session.get_default_settings(msg["model_type"])})
            elif op == "generate":
                cancel.clear()
                mt = msg["model_type"]
                try: defaults = dict(session.get_default_settings(mt))
                except Exception: defaults = {}
                user = dict(msg.get("settings") or {})
                wanted = user.pop("_refmods", None)
                notes = []
                if wanted:
                    st = refmods_state(session, mt, defaults, wanted, cancel, notes)
                    if st:
                        cs = dict(user.get("custom_settings") or {}); cs[REFMODS["patches"].SETTING_GENERATE] = st; user["custom_settings"] = cs
                        notes.append(f"RefMods no pedido: {', '.join(str(w.get('name')) for w in wanted)}")
                unknown = [k for k in user if defaults and k not in defaults and k != "custom_settings"]
                settings = {**defaults, **user, "model_type": mt}
                job = session.submit_task(settings)
                while True:
                    if cancel.is_set():
                        try: job.cancel()
                        except Exception: pass
                        cancel.clear()
                    try:
                        result = job.result(timeout=0.5)
                        break
                    except TimeoutError:
                        continue
                    except Exception as e:  # versões que levantam outro tipo de timeout
                        if type(e).__name__ in ("TimeoutError", "Timeout"): continue
                        raise
                files = [str(f) for f in (getattr(result, "generated_files", None) or [])]
                errs = [getattr(e, "message", str(e)) for e in (getattr(result, "errors", None) or [])]
                ok = bool(getattr(result, "success", bool(files) and not errs))
                reply({"id": rid, "ok": ok, "files": files, "errors": errs, "unknownKeys": unknown, "notes": notes,
                       "cancelled": bool(getattr(result, "cancelled", False))})
            else:
                reply({"id": rid, "ok": False, "errors": [f"op desconhecida: {op}"]})
        except Exception as e:
            reply({"id": rid, "ok": False, "errors": [f"{type(e).__name__}: {e}"], "trace": traceback.format_exc()[-1500:]})

if __name__ == "__main__":
    sys.exit(main())
