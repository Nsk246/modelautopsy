import os
import json
import pandas as pd
from pathlib import Path
from fastapi import APIRouter, HTTPException
from app.models.schemas import DemoScenario, DiagnosisReport
from app.services.stats_engine import (
    analyze_feature, find_worst_segment,
    classify_drift_type, severity_from_psi,
)
from app.services.claude_service import get_diagnosis

router = APIRouter()

DEMO_DIR = Path(__file__).parent.parent.parent.parent / "data" / "demo_scenarios"

SCENARIOS = [
    DemoScenario(
        id="fraud",
        name="Fraud Detection Model",
        description="Credit card fraud model showing concept drift after new attack vectors emerged",
        domain="Financial Services",
        expected_drift_type="concept_drift",
        severity="critical",
    ),
    DemoScenario(
        id="churn",
        name="Customer Churn Prediction",
        description="Churn model trained on older users, now serving a younger demographic",
        domain="SaaS / E-commerce",
        expected_drift_type="data_drift",
        severity="warning",
    ),
    DemoScenario(
        id="loan",
        name="Loan Approval Model",
        description="Stable aggregate accuracy masking a critical failure in first-time borrowers",
        domain="Banking",
        expected_drift_type="mixed",
        severity="critical",
    ),
]


@router.get("/scenarios", response_model=list[DemoScenario])
def list_scenarios():
    return SCENARIOS


@router.post("/run/{scenario_id}", response_model=DiagnosisReport)
async def run_demo(scenario_id: str):
    scenario = next((s for s in SCENARIOS if s.id == scenario_id), None)
    if not scenario:
        raise HTTPException(status_code=404, detail=f"Scenario '{scenario_id}' not found")

    train_path = DEMO_DIR / f"{scenario_id}_train.csv"
    prod_path = DEMO_DIR / f"{scenario_id}_prod.csv"

    if not train_path.exists() or not prod_path.exists():
        raise HTTPException(
            status_code=404,
            detail=f"Demo data for '{scenario_id}' not found. Run: python data/generate_demo_data.py"
        )

    train_df = pd.read_csv(train_path)
    prod_df = pd.read_csv(prod_path)

    features = [
        c for c in set(train_df.columns) & set(prod_df.columns)
        if train_df[c].nunique() > 1
    ]

    all_results = []
    for feat in features:
        result = analyze_feature(feat, train_df[feat], prod_df[feat])
        all_results.append(result)

    all_results.sort(key=lambda r: r.drift_score, reverse=True)
    top_drifted = [r for r in all_results if r.severity != "stable"][:10] or all_results[:3]

    drift_type = classify_drift_type(all_results)
    worst_segment = find_worst_segment(train_df, prod_df)
    features_drifted = sum(1 for r in all_results if r.severity != "stable")
    overall_score = round(sum(r.drift_score for r in all_results) / max(len(all_results), 1), 4)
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
