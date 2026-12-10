"""Run the internal API: ``python -m avtoline_ml.entrypoints.api``."""

import uvicorn

from avtoline_ml.api.app import create_app


def main() -> None:
    uvicorn.run(
        create_app(),
        # Inside the container; reachable only on the internal Docker network (no Caddy route).
        host="0.0.0.0",  # noqa: S104
        port=8000,
        log_config=None,
        proxy_headers=False,
        server_header=False,
    )


if __name__ == "__main__":
    main()
