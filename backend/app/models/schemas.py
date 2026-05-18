from pydantic import BaseModel
from typing import Optional


class Histogram(BaseModel):
    bins: list[float]
    values: list[float]


class FeatureDriftResult(BaseModel):
    feature: str
    feature_type: str
    psi: Optional[float]
    ks_statistic: Optional[float]
    ks_pvalue: Optional[float]
    js_divergence: Optional[float]
    wasserstein: Optional[float]
    drift_score: float
    severity: str
    train_mean: Optional[float]
    prod_mean: Optional[float]
    train_top_values: Optional[dict]
    prod_top_values: Optional[dict]
    train_histogram: Optional[Histogram]
    prod_histogram: Optional[Histogram]


class SegmentResult(BaseModel):
    feature: str
    value: str
    train_size: int
    prod_size: int
    performance_drop: Optional[float]
    drift_score: float
    severity: str


class DiagnosisReport(BaseModel):
    drift_type: str
    overall_severity: str
    overall_drift_score: float
    features_analyzed: int
    features_drifted: int
    top_drifted_features: list[FeatureDriftResult]
    worst_segment: Optional[SegmentResult]
    all_feature_results: list[FeatureDriftResult]
    narrative: str
    root_cause: str
    recommendations: list[str]
    confidence: str


class DemoScenario(BaseModel):
    id: str
    name: str
    description: str
    domain: str
    expected_drift_type: str
    severity: str
