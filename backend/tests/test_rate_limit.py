"""Client IP extraction must not trust the leftmost X-Forwarded-For entry."""

from starlette.requests import Request

from app.core.rate_limit import client_ip


def _request(headers: dict) -> Request:
    return Request(
        {
            "type": "http",
            "headers": [
                (key.lower().encode("latin-1"), value.encode("latin-1"))
                for key, value in headers.items()
            ],
            "client": ("10.0.0.1", 12345),
        }
    )


def test_prefers_cloudflare_client_ip_over_spoofed_xff():
    request = _request(
        {
            "cf-connecting-ip": "203.0.113.7",
            "x-forwarded-for": "1.2.3.4, 203.0.113.7, 10.0.0.1",
        }
    )
    assert client_ip(request) == "203.0.113.7"


def test_falls_back_to_xff_when_cloudflare_header_is_absent():
    request = _request({"x-forwarded-for": "198.51.100.9, 10.0.0.1"})
    assert client_ip(request) == "198.51.100.9"
