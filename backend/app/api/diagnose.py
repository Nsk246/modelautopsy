import io
import pandas as pd
from fastapi import APIRouter, UploadFile, File, HTTPException
from app.models.schemas import DiagnosisReport
from app.services.stats_engine import (
    analyze_feature,
    find_worst_segment,
    classify_drift_type,
    composite_drift_score,
    severity_from_psi,
)
from app.services.claude_service import get_diagnosis

router = APIRouter()

EXCLUDED_COLS = {"id", "index", "row_id", "uuid", "timestamp", "date", "created_at"}


def load_csv(file_bytes: bytes) -> pd.DataFrame:
    try:
        return pd.read_csv(io.BytesIO(file_bytes))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Could not parse CSV: {e}")


def get_common_features(train_df: pd.DataFrame, prod_df: pd.DataFrame) -> list[str]:
    common = set(train_df.columns) & set(prod_df.columns)
    return [
        c for c in common
        if c.lower() not in EXCLUDED_COLS
        and train_df[c].nunique() > 1
    ]


@router.post("/", response_model=DiagnosisReport)
async def diagnose(
    training_file: UploadFile = File(...),
    production_file: UploadFile = File(...),
):
    train_bytes = await training_file.read()
    prod_bytes = await production_file.read()

    train_df = load_csv(train_bytes)
    prod_df = load_csv(prod_bytes)

    features = get_common_features(train_df, prod_df)
    if not features:
        raise HTTPException(status_code=400, detail="No common analyzable features found between files.")

    all_results = []
    for feat in features:
        result = analyze_feature(feat, train_df[feat], prod_df[feat])
        all_results.append(result)

    all_results.sort(key=lambda r: r.drift_score, reverse=True)
    top_drifted = [r for r in all_results if r.severity != "stable"][:10]
    if not top_drifted:
        top_drifted = all_results[:3]

    drift_type = classify_drift_type(all_results)
    worst_segment = find_worst_segment(train_df, prod_df)

    features_drifted = sum(1 for r in all_results if r.severity != "stable")
    overall_score = round(
        sum(r.drift_score for r in all_results) / max(len(all_results), 1), 4
    )
    overall_severity = severity_from_psi(
        sum(r.psi or 0 for r in all_results) / max(len(all_results), 1)
    )

    claude_result = await get_diagnosis(
        drift_type=drift_type,
        overall_score=overall_score,
        features_analyzed=len(features),
        features_drifted=features_drifted,
        top_features=top_drifted,
        worst_segment=worst_segment,
    )

    return DiagnosisReport(
        drift_type=drift_type,
        overall_severity=overall_severity,
        overall_drift_score=overall_score,
        features_analyzed=len(features),
        features_drifted=features_drifted,
        top_drifted_features=top_drifted,
        worst_segment=worst_segment,
        all_feature_results=all_results,
        narrative=claude_result.get("narrative", ""),
        root_cause=claude_result.get("root_cause", ""),
        recommendations=claude_result.get("recommendations", []),
        confidence=claude_result.get("confidence", "medium"),
    )
