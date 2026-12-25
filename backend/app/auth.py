import hashlib
import os
import secrets
from datetime import datetime, timedelta, timezone
from pathlib import Path

from jose import JWTError, jwt
from passlib.context import CryptContext

from .database import DATA_DIR

# 这两个默认值曾写在公开仓库里，谁都能用它们伪造登录，视同没有设置
PUBLIC_DEFAULTS = {"please-change-me", "luckynote-change-me-in-production"}


def load_secret(data_dir: Path) -> str:
    """优先用环境变量；没设置时在数据目录生成一个随机密钥，重启和更新后继续用同一个。"""
    configured = os.environ.get("LUCKYNOTE_SECRET", "").strip()
    if configured and configured not in PUBLIC_DEFAULTS:
        return configured
    path = data_dir / "secret.key"
    saved = path.read_text().strip() if path.exists() else ""
    if saved:
        return saved
    secret = secrets.token_hex(32)
    tmp = path.with_suffix(".tmp")
    tmp.unlink(missing_ok=True)
    with os.fdopen(os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "w") as f:
        f.write(secret)
    tmp.replace(path)
    return secret


SECRET_KEY = load_secret(DATA_DIR)
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 14

pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(password: str, hashed: str) -> bool:
    return pwd_context.verify(password, hashed)


def create_access_token(user_id: int) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    return jwt.encode({"sub": str(user_id), "exp": expire}, SECRET_KEY, algorithm=ALGORITHM)


def decode_token(token: str) -> int | None:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return int(payload.get("sub"))
    except (JWTError, TypeError, ValueError):
        return None


def hash_api_token(raw: str) -> str:
    return hashlib.sha256(raw.encode()).hexdigest()
