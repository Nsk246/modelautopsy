import anthropic
from app.core.config import get_settings
from app.models.schemas import FeatureDriftResult, SegmentResult


def build_diagnosis_prompt(
    drift_type: str,
    overall_score: float,
    features_analyzed: int,
    features_drifted: int,
    top_features: list[FeatureDriftResult],
    worst_segment: SegmentResult | None,
) -> str:
    feature_lines = []
    for f in top_features[:5]:
        if f.feature_type == "numeric":
            line = (
                f"- {f.feature} (numeric): PSI={f.psi}, KS={f.ks_statistic}, "
                f"JS={f.js_divergence}, severity={f.severity}, "
                f"train_mean={f.train_mean}, prod_mean={f.prod_mean}"
            )
        else:
            line = (
                f"- {f.feature} (categorical): PSI={f.psi}, "
                f"severity={f.severity}, "
                f"train_dist={f.train_top_values}, prod_dist={f.prod_top_values}"
            )
        feature_lines.append(line)

    segment_block = ""
    if worst_segment:
        segment_block = f"""
WORST SEGMENT FOUND:
- Column: {worst_segment.feature}, Value: {worst_segment.value}
- Training size: {worst_segment.train_size}, Production size: {worst_segment.prod_size}
- Segment drift score: {worst_segment.drift_score}, Severity: {worst_segment.severity}
"""

    return f"""You are a senior ML engineer performing a production model drift diagnostic.

DRIFT ANALYSIS RESULTS:
- Features analyzed: {features_analyzed}
- Features drifted: {features_drifted}
- Overall drift score: {overall_score:.3f} (0=none, 1=severe)
- Classified drift type: {drift_type}

TOP DRIFTED FEATURES:
{chr(10).join(feature_lines)}
{segment_block}

DRIFT TYPE REFERENCE:
- data_drift: input distribution changed, model logic still valid
- concept_drift: relationship between inputs and outputs changed, world has changed
- pipeline_bug: only 1-2 features drifted sharply, likely an upstream data issue
- label_shift: categorical distributions shifted, class balance changed
- mixed: multiple drift types present simultaneously

Your task: produce a structured diagnostic report in this EXACT JSON format, no extra text:

{{
  "narrative": "2-3 sentence plain-English explanation of what is happening and why it matters to the business",
  "root_cause": "One crisp sentence identifying the single most likely root cause",
  "recommendations": [
    "First action to take (most urgent)",
    "Second action to take",
    "Third action to take"
  ],
  "confidence": "high|medium|low"
}}

Rules:
- narrative must mention specific feature names and their drift direction
- root_cause must be actionable, not vague
- recommendations must be concrete steps, not generic advice
- confidence is high if >3 critical features, medium if 1-2, low if only warnings
- Return ONLY valid JSON, no markdown, no preamble"""


async def get_diagnosis(
    drift_type: str,
    overall_score: float,
    features_analyzed: int,
    features_drifted: int,
    top_features: list[FeatureDriftResult],
    worst_segment: SegmentResult | None,
) -> dict:
    settings = get_settings()

    if not settings.anthropic_api_key:
        return {
            "narrative": "API key not configured. Add ANTHROPIC_API_KEY to backend/.env",
            "root_cause": "Missing API key",
            "recommendations": ["Set ANTHROPIC_API_KEY in your environment"],
            "confidence": "low",
        }

    client = anthropic.Anthropic(api_key=settings.anthropic_api_key)
    prompt = build_diagnosis_prompt(
        drift_type, overall_score, features_analyzed,
        features_drifted, top_features, worst_segment,
    )

    message = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=1024,
        messages=[{"role": "user", "content": prompt}],
    )

    import json
    raw = message.content[0].text.strip()
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        import re
        match = re.search(r'\{.*\}', raw, re.DOTALL)
        if match:
            return json.loads(match.group())
        return {
            "narrative": raw[:500],
            "root_cause": "Could not parse structured response",
            "recommendations": ["Check Claude API response format"],
            "confidence": "low",
        }
