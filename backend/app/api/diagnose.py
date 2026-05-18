import io
import pandas as pd
from fastapi import APIRouter, UploadFile, File, HTTPException
from app.models.schemas import DiagnosisReport
from app.services.stats_engine import (
    analyze_feature, find_worst_segment,
    classify_drift_type, compute_overall_severity,
)
from app.services.claude_service import get_diagnosis

router = APIRouter()
EXCLUDED = {"id", "index", "row_id", "uuid", "timestamp", "date", "created_at"}


def load_csv(b: bytes) -> pd.DataFrame:
    try:
        return pd.read_csv(io.BytesIO(b))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Could not parse CSV: {e}")


@router.post("/", response_model=DiagnosisReport)
async def diagnose(
    training_file: UploadFile = File(...),
    production_file: UploadFile = File(...),
):
    train_df = load_csv(await training_file.read())
    prod_df  = load_csv(await production_file.read())

    features = [
        c for c in set(train_df.columns) & set(prod_df.columns)
        if c.lower() not in EXCLUDED and train_df[c].nunique() > 1
    ]
    if not features:
        raise HTTPException(status_code=400, detail="No common analyzable features found.")

    all_results = sorted(
        [analyze_feature(f, train_df[f], prod_df[f]) for f in features],
        key=lambda r: r.drift_score, reverse=True
    )

    top_drifted = [r for r in all_results if r.severity != "stable"][:10] or all_results[:3]
    drift_type  = classify_drift_type(all_results)
    worst_seg   = find_worst_segment(train_df, prod_df)
    n_drifted   = sum(1 for r in all_results if r.severity != "stable")
    overall_score = round(sum(r.drift_score for r in all_results) / max(len(all_results), 1), 4)

    claude = await get_diagnosis(
        drift_type=drift_type,
        overall_score=overall_score,
        features_analyzed=len(features),
        features_drifted=n_drifted,
        top_features=top_drifted,
        worst_segment=worst_seg,
    )

    return DiagnosisReport(
        drift_type=drift_type,
        overall_severity=compute_overall_severity(all_results),
        overall_drift_score=overall_score,
        features_analyzed=len(features),
        features_drifted=n_drifted,
        top_drifted_features=top_drifted,
        worst_segment=worst_seg,
        all_feature_results=all_results,
        narrative=claude.get("narrative", ""),
        root_cause=claude.get("root_cause", ""),
        recommendations=claude.get("recommendations", []),
        confidence=claude.get("confidence", "medium"),
    )
