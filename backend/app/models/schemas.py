from pydantic import BaseModel
from typing import Optional


class FeatureDriftResult(BaseModel):
    feature: str
    feature_type: str              # "numeric" | "categorical"
    psi: Optional[float]
    ks_statistic: Optional[float]
    ks_pvalue: Optional[float]
    js_divergence: Optional[float]
    wasserstein: Optional[float]
    drift_score: float             # 0-1 composite
    severity: str                  # "stable" | "warning" | "critical"
    train_mean: Optional[float]
    prod_mean: Optional[float]
    train_top_values: Optional[dict]
    prod_top_values: Optional[dict]


class SegmentResult(BaseModel):
    feature: str
    value: str
    train_size: int
    prod_size: int
    performance_drop: Optional[float]
    drift_score: float
    severity: str


class DiagnosisReport(BaseModel):
    drift_type: str                # "data_drift" | "concept_drift" | "pipeline_bug" | "label_shift" | "mixed"
    overall_severity: str          # "stable" | "warning" | "critical"
    overall_drift_score: float
    features_analyzed: int
    features_drifted: int
    top_drifted_features: list[FeatureDriftResult]
    worst_segment: Optional[SegmentResult]
    all_feature_results: list[FeatureDriftResult]
    narrative: str                 # Claude-generated plain English diagnosis
    root_cause: str                # Claude-generated 1-sentence root cause
    recommendations: list[str]     # Claude-generated ranked action list
    confidence: str                # "high" | "medium" | "low"


class DemoScenario(BaseModel):
    id: str
    name: str
    description: str
    domain: str
    expected_drift_type: str
    severity: str
