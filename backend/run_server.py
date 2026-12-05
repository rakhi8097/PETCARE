import sys
import time
import socket
import contextlib

# 1. Critical Windows asyncio ProactorEventLoop WinError 10054 ConnectionResetError patch
if sys.platform == "win32":
    try:
        from asyncio.proactor_events import _ProactorBasePipeTransport

        def _patched_call_connection_lost(self, exc):
            if self._called_connection_lost:
                return
            try:
                self._protocol.connection_lost(exc)
            finally:
                if hasattr(self, "_sock") and self._sock is not None:
                    if hasattr(self._sock, "shutdown") and self._sock.fileno() != -1:
                        try:
                            self._sock.shutdown(socket.SHUT_RDWR)
                        except OSError:
                            pass
                    try:
                        self._sock.close()
                    except OSError:
                        pass
                    self._sock = None
                server = getattr(self, "_server", None)
                if server is not None:
                    try:
                        server._detach()
                    except TypeError:
                        server._detach(self)
                    self._server = None
                self._called_connection_lost = True

        _ProactorBasePipeTransport._call_connection_lost = _patched_call_connection_lost
        print("[System] Applied asyncio ProactorEventLoop Windows 10054 resilience patch.")
    except Exception as e:
        print(f"[Warning] Could not patch proactor_events: {e}")

import uvicorn

# 2. Prevent uvicorn from shutting down on Windows subshell background signals
@contextlib.contextmanager
def _dummy_capture_signals(self):
    yield

uvicorn.Server.capture_signals = _dummy_capture_signals

def run_uvicorn():
    config = uvicorn.Config(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        log_level="info",
        access_log=True,
        loop="asyncio"
    )
    server = uvicorn.Server(config)
    server.run()

if __name__ == "__main__":
    while True:
        try:
            print("[Backend Supervisor] Starting FastAPI on http://0.0.0.0:8000...")
            run_uvicorn()
        except KeyboardInterrupt:
            print("[Backend Supervisor] Interrupted, restarting in 1s...")
            time.sleep(1)
        except BaseException as e:
            print(f"[Backend Supervisor] Process encountered {type(e).__name__}: {e}. Auto-restarting in 1s...")
            time.sleep(1)
