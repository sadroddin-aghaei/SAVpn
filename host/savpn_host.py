#!/usr/bin/env python3
# © 2026 Sadroddin Aghaei. All rights reserved.
"""SAVpn native messaging host: launches/stops Xray-core and answers tcping requests.
Protocol: Chrome native messaging (4-byte little-endian length + JSON) over stdin/stdout.
NOTHING else may be written to stdout."""
import hashlib, json, os, shutil, socket, ssl, struct, subprocess, sys, threading, time

BASE = os.path.dirname(os.path.abspath(__file__))
RUN = os.path.join(BASE, "run")
IS_WIN = os.name == "nt"
if IS_WIN:
    import msvcrt
    msvcrt.setmode(sys.stdin.fileno(), os.O_BINARY)
    msvcrt.setmode(sys.stdout.fileno(), os.O_BINARY)

lock = threading.Lock()
proc = None
main_log = None


def send(obj):
    data = json.dumps(obj).encode("utf-8")
    with lock:
        sys.stdout.buffer.write(struct.pack("<I", len(data)) + data)
        sys.stdout.buffer.flush()


def read():
    raw = sys.stdin.buffer.read(4)
    if len(raw) < 4:
        return None
    n = struct.unpack("<I", raw)[0]
    return json.loads(sys.stdin.buffer.read(n).decode("utf-8"))


def find_xray():
    exe = os.path.join(BASE, "xray", "xray.exe" if IS_WIN else "xray")
    if os.path.isfile(exe):
        return exe
    return shutil.which("xray")


def port_open(port):
    try:
        with socket.create_connection(("127.0.0.1", port), timeout=0.3):
            return True
    except OSError:
        return False


def stop():
    global proc
    p, proc = proc, None  # detach first so watch() knows this exit is intentional
    if p and p.poll() is None:
        p.terminate()
        try:
            p.wait(3)
        except subprocess.TimeoutExpired:
            p.kill()
    try:
        os.remove(PIDFILE)
    except OSError:
        pass


def prepare_outbound(ob):
    """Xray >= 26 removed tlsSettings.allowInsecure. Emulate it by pinning the server's
    current certificate (SHA-256) - same trust-on-first-use effect for self-signed/insecure links."""
    t = (ob.get("streamSettings") or {}).get("tlsSettings")
    if not t or "allowInsecure" not in t:
        return ob
    insecure = t.pop("allowInsecure")
    if insecure and not t.get("pinnedPeerCertSha256"):
        vn = (ob.get("settings") or {}).get("vnext") or (ob.get("settings") or {}).get("servers") or [{}]
        addr, port = vn[0].get("address"), vn[0].get("port")
        sni = t.get("serverName") or None
        ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
        try:
            with socket.create_connection((addr, int(port)), timeout=6) as s, \
                    ctx.wrap_socket(s, server_hostname=sni) as ts:
                der = ts.getpeercert(binary_form=True)
        except Exception as e:
            raise RuntimeError(f"گرفتن گواهی سرور (allowInsecure) ناموفق بود: {e}")
        t["pinnedPeerCertSha256"] = hashlib.sha256(der).hexdigest()
    return ob


def free_port():
    with socket.socket() as sk:
        sk.bind(("127.0.0.1", 0))
        return sk.getsockname()[1]


PIDFILE = os.path.join(RUN, "main.pid")


def is_xray(pid):
    try:
        if IS_WIN:
            out = subprocess.run(["tasklist", "/FI", "PID eq %d" % pid, "/FO", "CSV", "/NH"], capture_output=True,
                                 text=True, creationflags=0x08000000).stdout.lower()
            return "xray" in out
        with open("/proc/%d/comm" % pid) as f:
            return "xray" in f.read().lower()
    except Exception:
        return False


def kill_stale():
    """Xray left behind by a previous host (browser killed the host) would keep the port busy."""
    try:
        pid = int(open(PIDFILE).read().strip())
    except Exception:
        return
    if is_xray(pid):
        try:
            if IS_WIN:
                subprocess.run(["taskkill", "/F", "/PID", str(pid)], capture_output=True, creationflags=0x08000000)
            else:
                os.kill(pid, 9)
            time.sleep(0.3)
        except Exception:
            pass
    try:
        os.remove(PIDFILE)
    except OSError:
        pass


def spawn_xray(outbound, port, name):
    """Write config + start xray; returns (process, log_path). Raises RuntimeError with log tail."""
    xray = find_xray()
    if not xray:
        raise RuntimeError("xray پیدا نشد. install.py را اجرا کنید.")
    outbound = prepare_outbound(outbound)
    os.makedirs(RUN, exist_ok=True)
    cfg = {
        "log": {"loglevel": "warning"},
        "inbounds": [{
            "tag": "socks-in", "listen": "127.0.0.1", "port": int(port), "protocol": "socks",
            "settings": {"auth": "noauth", "udp": True},
        }],
        "outbounds": [outbound, {"protocol": "freedom", "tag": "direct"}],
    }
    cfg_path = os.path.join(RUN, name + ".json")
    log_path = os.path.join(RUN, name + ".log")
    with open(cfg_path, "w", encoding="utf-8") as f:
        json.dump(cfg, f, ensure_ascii=False)
    log = open(log_path, "wb")
    kw = {"creationflags": 0x08000000} if IS_WIN else {}  # CREATE_NO_WINDOW
    p = subprocess.Popen([xray, "run", "-c", cfg_path], stdin=subprocess.DEVNULL,
                         stdout=log, stderr=subprocess.STDOUT, **kw)
    for _ in range(60):
        if p.poll() is not None:
            log.close()
            raise RuntimeError("xray اجرا نشد:\n" + log_tail(log_path))
        if port_open(int(port)):
            time.sleep(0.15)
            if p.poll() is not None:
                log.close()
                raise RuntimeError("xray اجرا نشد:\n" + log_tail(log_path))
            return p, log_path
        time.sleep(0.1)
    p.kill()
    raise RuntimeError("xray در زمان مناسب بالا نیامد:\n" + log_tail(log_path))


def log_tail(path, n=500):
    try:
        with open(path, "rb") as f:
            lines = f.read()[-4000:].decode("utf-8", "replace").splitlines()
        lines = [l for l in lines if l.strip() and "deprecated" not in l and "migrate to" not in l
                 and ("[Warning]" in l or "[Error]" in l or "failed" in l or "Failed" in l or "error" in l.lower())]
        return "\n".join(lines)[-n:]
    except OSError:
        return ""


def start(outbound, port):
    global proc, main_log
    kill_stale()
    stop()
    port = int(port)
    if port_open(port):  # something else (e.g. v2rayN) already listens here
        port = free_port()
    p, main_log = spawn_xray(outbound, port, "main")
    proc = p
    try:
        with open(PIDFILE, "w") as f:
            f.write(str(p.pid))
    except OSError:
        pass
    threading.Thread(target=watch, args=(p,), daemon=True).start()
    return port


def recv_exact(s, n):
    b = b""
    while len(b) < n:
        c = s.recv(n - len(b))
        if not c:
            raise OSError("اتصال SOCKS بسته شد")
        b += c
    return b


def socks_probe(port, url, timeout=8):
    """HTTP GET through the local SOCKS5 proxy (remote DNS). Returns elapsed ms."""
    from urllib.parse import urlparse
    u = urlparse(url)
    host, dport = u.hostname, u.port or 80
    path = (u.path or "/") + ("?" + u.query if u.query else "")
    t0 = time.time()
    with socket.create_connection(("127.0.0.1", int(port)), timeout=timeout) as s:
        s.settimeout(timeout)
        s.sendall(b"\x05\x01\x00")
        if recv_exact(s, 2) != b"\x05\x00":
            raise OSError("SOCKS handshake failed")
        hb = host.encode()
        s.sendall(b"\x05\x01\x00\x03" + bytes([len(hb)]) + hb + struct.pack(">H", dport))
        h = recv_exact(s, 4)
        if h[1] != 0:
            raise OSError("سرور پروکسی اتصال به مقصد را رد کرد (کد %d)" % h[1])
        recv_exact(s, {1: 4, 4: 16}.get(h[3], 0) + 2) if h[3] != 3 else recv_exact(s, recv_exact(s, 1)[0] + 2)
        s.sendall(f"GET {path} HTTP/1.1\r\nHost: {host}\r\nConnection: close\r\nUser-Agent: SAVpn\r\n\r\n".encode())
        line = s.recv(64)
        if not line.startswith(b"HTTP/"):
            raise OSError("پاسخ نامعتبر از مقصد")
    return int((time.time() - t0) * 1000)


DEFAULT_TEST = ["http://cp.cloudflare.com/generate_204", "http://www.gstatic.com/generate_204"]
sem = threading.Semaphore(4)


def realtest(outbound, url):
    """Real delay test: temp xray instance -> HTTP probe through it."""
    with sem:
        port = free_port()
        p, lp = spawn_xray(outbound, port, "t%d" % port)
        try:
            last = None
            for u in ([url] if url else DEFAULT_TEST):
                try:
                    return socks_probe(port, u, 8)
                except Exception as e:
                    last = e
            raise RuntimeError(str(last))
        finally:
            p.kill()
            for ext in (".json", ".log"):
                try:
                    os.remove(os.path.join(RUN, "t%d%s" % (port, ext)))
                except OSError:
                    pass


def watch(p):
    p.wait()
    if proc is p:  # died on its own
        send({"event": "exited", "error": ("xray به‌طور غیرمنتظره متوقف شد\n" + log_tail(main_log, 300)).strip()})


def tcping(host, port):
    t = time.time()
    with socket.create_connection((host, int(port)), timeout=4):
        pass
    return int((time.time() - t) * 1000)


def handle(m):
    mid, cmd = m.get("id"), m.get("cmd")
    try:
        if cmd == "start":
            send({"id": mid, "ok": True, "port": start(m["outbound"], m["port"])})
        elif cmd == "stop":
            stop()
            send({"id": mid, "ok": True})
        elif cmd == "proxytest":
            if not proc or proc.poll() is not None:
                raise RuntimeError("xray در حال اجرا نیست")
            try:
                ms = socks_probe(m["port"], m.get("url") or DEFAULT_TEST[0], 10)
            except Exception as e:
                raise RuntimeError(f"{e}\n{log_tail(main_log, 400)}".strip())
            send({"id": mid, "ok": True, "ms": ms})
        elif cmd == "realtest":
            send({"id": mid, "ok": True, "ms": realtest(m["outbound"], m.get("url"))})
        elif cmd == "tcping":
            send({"id": mid, "ok": True, "ms": tcping(m["host"], m["port"])})
        else:
            send({"id": mid, "ok": False, "error": "unknown cmd"})
    except Exception as e:
        send({"id": mid, "ok": False, "error": str(e)})


def main():
    try:
        while True:
            m = read()
            if m is None:
                break
            if m.get("cmd") in ("tcping", "realtest", "proxytest"):
                threading.Thread(target=handle, args=(m,), daemon=True).start()
            else:
                handle(m)
    finally:
        stop()


if __name__ == "__main__":
    main()
