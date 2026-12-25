import os
import stat

from fastapi.testclient import TestClient
from jose import jwt

from backend.app.auth import PUBLIC_DEFAULTS, load_secret
from backend.app.main import app


def test_generated_secret_is_kept(tmp_path, monkeypatch):
    monkeypatch.delenv("LUCKYNOTE_SECRET", raising=False)
    first = load_secret(tmp_path)
    assert len(first) == 64
    assert load_secret(tmp_path) == first
    assert stat.S_IMODE(os.stat(tmp_path / "secret.key").st_mode) == 0o600


def test_public_defaults_are_ignored(tmp_path, monkeypatch):
    for value in (*PUBLIC_DEFAULTS, "", "  "):
        monkeypatch.setenv("LUCKYNOTE_SECRET", value)
        assert load_secret(tmp_path) not in {*PUBLIC_DEFAULTS, value}


def test_configured_secret_wins(tmp_path, monkeypatch):
    monkeypatch.setenv("LUCKYNOTE_SECRET", "my-own-long-secret")
    assert load_secret(tmp_path) == "my-own-long-secret"
    assert not (tmp_path / "secret.key").exists()


def test_token_forged_with_public_default_is_rejected():
    with TestClient(app) as client:
        for value in PUBLIC_DEFAULTS:
            forged = jwt.encode({"sub": "1", "exp": 4102444800}, value, algorithm="HS256")
            res = client.get("/api/v1/me", headers={"Authorization": f"Bearer {forged}"})
            assert res.status_code == 401
