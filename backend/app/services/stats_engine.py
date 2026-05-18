import warnings
from typing import Optional

import numpy as np
import pandas as pd
from scipy.spatial.distance import jensenshannon
from scipy.stats import ks_2samp, wasserstein_distance

from app.models.schemas import FeatureDriftResult, SegmentResult

warnings.filterwarnings("ignore")

PSI_BINS = 10
PSI_EPSILON = 1e-4


def compute_psi(reference: np.ndarray, current: np.ndarray, bins: int = PSI_BINS) -> float:
    combined = np.concatenate([reference, current])
    bin_edges = np.percentile(combined, np.linspace(0, 100, bins + 1))
    bin_edges = np.unique(bin_edges)
    if len(bin_edges) < 2:
        return 0.0
    ref_counts, _ = np.histogram(reference, bins=bin_edges)
    cur_counts, _ = np.histogram(current, bins=bin_edges)
    ref_pct = (ref_counts + PSI_EPSILON) / len(reference)
    cur_pct = (cur_counts + PSI_EPSILON) / len(current)
    psi = np.sum((cur_pct - ref_pct) * np.log(cur_pct / ref_pct))
    return float(round(max(psi, 0.0), 4))


def compute_js_divergence(reference: np.ndarray, current: np.ndarray, bins: int = PSI_BINS) -> float:
    combined = np.concatenate([reference, current])
    bin_edges = np.percentile(combined, np.linspace(0, 100, bins + 1))
    bin_edges = np.unique(bin_edges)
    if len(bin_edges) < 2:
        return 0.0
    ref_hist, _ = np.histogram(reference, bins=bin_edges, density=True)
    cur_hist, _ = np.histogram(current, bins=bin_edges, density=True)
    ref_hist = (ref_hist + PSI_EPSILON) / (ref_hist + PSI_EPSILON).sum()
    cur_hist = (cur_hist + PSI_EPSILON) / (cur_hist + PSI_EPSILON).sum()
    js = jensenshannon(ref_hist, cur_hist)
    return float(round(float(js), 4))


def compute_categorical_psi(ref_series: pd.Series, cur_series: pd.Series) -> float:
    all_cats = set(ref_series.unique()) | set(cur_series.unique())
    ref_freq = ref_series.value_counts(normalize=True)
    cur_freq = cur_series.value_counts(normalize=True)
    psi = 0.0
    for cat in all_cats:
        r = float(ref_freq.get(cat, PSI_EPSILON))
        c = float(cur_freq.get(cat, PSI_EPSILON))
        psi += (c - r) * np.log(c / r)
    return float(round(max(psi, 0.0), 4))


def is_binary(series: pd.Series) -> bool:
    return pd.api.types.is_numeric_dtype(series) and series.dropna().nunique() <= 2


def severity_from_psi(psi: float) -> str:
    if psi < 0.1:
        return "stable"
    elif psi < 0.25:
        return "warning"
    return "critical"


def composite_drift_score(psi: float, js: float) -> float:
    psi_norm = min(psi / 0.5, 1.0)
    return float(round((psi_norm * 0.6 + js * 0.4), 4))


def analyze_feature(feature: str, train_series: pd.Series, prod_series: pd.Series) -> FeatureDriftResult:
    # Binary numeric → treat as categorical (0/1 values)
    if is_binary(train_series):
        train_cat = train_series.dropna().astype(int).astype(str)
        prod_cat  = prod_series.dropna().astype(int).astype(str)
        psi = compute_categorical_psi(train_cat, prod_cat)
        score = min(psi / 0.5, 1.0)
        train_top = train_cat.value_counts(normalize=True).head(5).round(3).to_dict()
        prod_top  = prod_cat.value_counts(normalize=True).head(5).round(3).to_dict()
        return FeatureDriftResult(
            feature=feature, feature_type="binary",
            psi=psi,
            ks_statistic=None, ks_pvalue=None,
            js_divergence=None, wasserstein=None,
            drift_score=round(score, 4),
            severity=severity_from_psi(psi),
            train_mean=None, prod_mean=None,
            train_top_values={str(k): float(v) for k, v in train_top.items()},
            prod_top_values={str(k): float(v) for k, v in prod_top.items()},
            train_histogram=None, prod_histogram=None,
        )

    is_numeric = pd.api.types.is_numeric_dtype(train_series)

    if is_numeric:
        train_vals = train_series.dropna().values
        prod_vals  = prod_series.dropna().values
        if len(train_vals) < 5 or len(prod_vals) < 5:
            return _empty_result(feature, "numeric")

        psi  = compute_psi(train_vals, prod_vals)
        js   = compute_js_divergence(train_vals, prod_vals)
        ks_stat, ks_p = ks_2samp(train_vals, prod_vals)
        wass = float(round(wasserstein_distance(train_vals, prod_vals), 4))
        score = composite_drift_score(psi, js)

        # Build histogram bins for charting
        combined = np.concatenate([train_vals, prod_vals])
        bin_edges = np.percentile(combined, np.linspace(0, 100, 21))
        bin_edges = np.unique(bin_edges)
        train_hist, _ = np.histogram(train_vals, bins=bin_edges, density=True)
        prod_hist,  _ = np.histogram(prod_vals,  bins=bin_edges, density=True)
        bin_labels = [round(float(b), 2) for b in bin_edges[:-1]]

        return FeatureDriftResult(
            feature=feature, feature_type="numeric",
            psi=psi,
            ks_statistic=round(float(ks_stat), 4),
            ks_pvalue=round(float(ks_p), 4),
            js_divergence=js,
            wasserstein=wass,
            drift_score=score,
            severity=severity_from_psi(psi),
            train_mean=round(float(train_vals.mean()), 4),
            prod_mean=round(float(prod_vals.mean()), 4),
            train_top_values=None,
            prod_top_values=None,
            train_histogram={"bins": bin_labels, "values": [round(float(v), 4) for v in train_hist]},
            prod_histogram={"bins":  bin_labels, "values": [round(float(v), 4) for v in prod_hist]},
        )
    else:
        psi = compute_categorical_psi(train_series, prod_series)
        score = min(psi / 0.5, 1.0)
        train_top = train_series.value_counts(normalize=True).head(8).round(3).to_dict()
        prod_top  = prod_series.value_counts(normalize=True).head(8).round(3).to_dict()
        return FeatureDriftResult(
            feature=feature, feature_type="categorical",
            psi=psi,
            ks_statistic=None, ks_pvalue=None,
            js_divergence=None, wasserstein=None,
            drift_score=round(score, 4),
            severity=severity_from_psi(psi),
            train_mean=None, prod_mean=None,
            train_top_values={str(k): float(v) for k, v in train_top.items()},
            prod_top_values={str(k): float(v) for k, v in prod_top.items()},
            train_histogram=None, prod_histogram=None,
        )


def _empty_result(feature: str, ftype: str) -> FeatureDriftResult:
    return FeatureDriftResult(
        feature=feature, feature_type=ftype,
        psi=0.0, ks_statistic=None, ks_pvalue=None,
        js_divergence=0.0, wasserstein=None,
        drift_score=0.0, severity="stable",
        train_mean=None, prod_mean=None,
        train_top_values=None, prod_top_values=None,
        train_histogram=None, prod_histogram=None,
    )


def find_worst_segment(train_df: pd.DataFrame, prod_df: pd.DataFrame) -> Optional[SegmentResult]:
    cat_cols = [
        c for c in train_df.columns
        if (not pd.api.types.is_numeric_dtype(train_df[c]) or is_binary(train_df[c]))
        and train_df[c].nunique() <= 20
    ]
    if not cat_cols:
        return None

    worst: Optional[SegmentResult] = None
    worst_score = -1.0

    for col in cat_cols:
        all_vals = set(train_df[col].dropna().unique()) | set(prod_df[col].dropna().unique())
        for val in all_vals:
            t_slice = train_df[train_df[col] == val]
            p_slice = prod_df[prod_df[col] == val]
            if len(t_slice) < 10 or len(p_slice) < 10:
                continue
            numeric_cols = [
                c for c in train_df.columns
                if pd.api.types.is_numeric_dtype(train_df[c])
                and not is_binary(train_df[c])
                and c != col
            ]
            if not numeric_cols:
                continue
            scores = []
            for nc in numeric_cols[:5]:
                t_vals = t_slice[nc].dropna().values
                p_vals = p_slice[nc].dropna().values
                if len(t_vals) >= 5 and len(p_vals) >= 5:
                    scores.append(compute_psi(t_vals, p_vals))
            if not scores:
                continue
            avg = float(np.mean(scores))
            if avg > worst_score:
                worst_score = avg
                worst = SegmentResult(
                    feature=col, value=str(val),
                    train_size=len(t_slice), prod_size=len(p_slice),
                    performance_drop=None,
                    drift_score=round(avg, 4),
                    severity=severity_from_psi(avg),
                )
    return worst


def classify_drift_type(results: list[FeatureDriftResult]) -> str:
    if not results:
        return "stable"
    critical = [r for r in results if r.severity == "critical"]
    warning  = [r for r in results if r.severity == "warning"]
    numeric_drifted = [r for r in critical + warning if r.feature_type == "numeric"]
    cat_drifted     = [r for r in critical + warning if r.feature_type in ("categorical", "binary")]
    total_drifted   = len(critical) + len(warning)
    drift_ratio     = total_drifted / max(len(results), 1)
    if total_drifted == 0:
        return "stable"
    if len(cat_drifted) > len(numeric_drifted) and drift_ratio > 0.4:
        return "label_shift"
    elif len(critical) >= 3 and drift_ratio > 0.5:
        return "concept_drift"
    elif len(numeric_drifted) > len(cat_drifted) and drift_ratio < 0.4:
        return "pipeline_bug"
    elif drift_ratio > 0.3:
        return "data_drift"
    else:
        return "mixed"


def compute_overall_severity(results: list[FeatureDriftResult]) -> str:
    """Use worst individual severity, not average PSI."""
    severities = [r.severity for r in results]
    if "critical" in severities:
        return "critical"
    elif "warning" in severities:
        return "warning"
    return "stable"
