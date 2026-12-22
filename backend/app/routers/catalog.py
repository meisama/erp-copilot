from fastapi import APIRouter

from app.services import store

router = APIRouter(prefix="/api/catalog", tags=["catalog"])


@router.get("")
def list_catalog():
    return store.list_catalog()
