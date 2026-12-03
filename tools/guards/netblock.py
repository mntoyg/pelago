"""pytest plugin (-p netblock): refuse every non-loopback socket use in the test process.

A mutated ingest guard once let a test reach the public data servers. This does not cover a native client library
such as libpq or a child process; tools/check.py also points the proxy variables at a closed local port.
"""
import socket

_LOOPBACK = {"127.0.0.1", "::1", "localhost", "", None}
_getaddrinfo, _connect, _connect_ex = socket.getaddrinfo, socket.socket.connect, socket.socket.connect_ex


def _check(host):
    if isinstance(host, bytes):
        host = host.decode(errors="replace")
    if host not in _LOOPBACK:
        raise RuntimeError(f"NETWORK BLOCKED: {host!r}")


def _guarded_getaddrinfo(host, *args, **kwargs):
    _check(host)
    return _getaddrinfo(host, *args, **kwargs)


def _guarded_connect(self, address):
    if isinstance(address, tuple):
        _check(address[0])
    return _connect(self, address)


def _guarded_connect_ex(self, address):
    if isinstance(address, tuple):
        _check(address[0])
    return _connect_ex(self, address)


socket.getaddrinfo = _guarded_getaddrinfo
socket.socket.connect = _guarded_connect
socket.socket.connect_ex = _guarded_connect_ex
