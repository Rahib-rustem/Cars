"""Authenticated internal API (`/internal/v1`). Business endpoints are added from M1 on."""

from fastapi import APIRouter

from avtoline_ml import __version__
from avtoline_ml.api.dependencies import ContainerDep, InternalAuth

router = APIRouter(prefix="/internal/v1", tags=["internal"], dependencies=[InternalAuth])


@router.get("/ping", summary="Authenticated connectivity check")
def ping(container: ContainerDep) -> dict[str, str]:
    return {"service": container.settings.service_name, "version": __version__}
