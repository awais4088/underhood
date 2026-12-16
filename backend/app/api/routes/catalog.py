"""The public track catalog for the landing page: no sign-in needed, no user data."""

from fastapi import APIRouter

from app.api import serializers as ser
from app.core.deps import Registry
from app.schemas.auth import CatalogEntryOut

router = APIRouter(tags=["catalog"])


@router.get("/catalog", response_model=list[CatalogEntryOut])
def get_catalog(registry: Registry):
    return [ser.catalog_entry(track) for track in registry.languages]
