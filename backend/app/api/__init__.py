from fastapi import APIRouter
from .diagnose import router as diagnose_router
from .demo import router as demo_router

router = APIRouter()
router.include_router(diagnose_router, prefix="/diagnose", tags=["diagnose"])
router.include_router(demo_router, prefix="/demo", tags=["demo"])
