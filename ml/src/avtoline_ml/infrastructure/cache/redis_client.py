"""Redis client factory and readiness probe."""

from dataclasses import dataclass

from redis import Redis

from avtoline_ml.config import Settings


def build_redis(settings: Settings) -> Redis | None:
    """Redis client, or ``None`` when Redis is not configured (local runs)."""
    if settings.redis_host is None:
        return None
    password = settings.redis_password.get_secret_value() if settings.redis_password else None
    return Redis(
        host=settings.redis_host,
        port=settings.redis_port,
        password=password,
        db=settings.redis_db,
        socket_connect_timeout=2,
        socket_timeout=2,
    )


@dataclass(frozen=True, slots=True)
class RedisCheck:
    client: Redis
    name: str = "redis"

    def check(self) -> None:
        if not self.client.ping():
            raise RuntimeError("redis did not answer PING")
