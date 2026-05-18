"""
Generates realistic synthetic demo datasets for all 3 scenarios.
Run once: python data/generate_demo_data.py
"""
import numpy as np
import pandas as pd
from pathlib import Path

np.random.seed(42)
OUT = Path(__file__).parent / "demo_scenarios"
OUT.mkdir(exist_ok=True)
N_TRAIN = 5000
N_PROD = 2000


# ── SCENARIO 1: Fraud Detection (concept drift) ──────────────────────────────
def make_fraud():
    def fraud_data(n, prod=False):
        age = np.random.normal(38, 10, n).clip(18, 80)
        amount = np.random.lognormal(4.5, 1.2, n)
        velocity = np.random.poisson(3, n)
        merchant_cat = np.random.choice(
            ["retail", "travel", "food", "online", "atm"], n,
            p=[0.35, 0.20, 0.25, 0.15, 0.05] if not prod
            else [0.20, 0.10, 0.15, 0.45, 0.10]  # online fraud surged
        )
        hour = np.random.randint(0, 24, n)
        foreign = np.random.choice([0, 1], n, p=[0.85, 0.15] if not prod else [0.60, 0.40])
        device_type = np.random.choice(
            ["mobile", "desktop", "tablet"], n,
            p=[0.50, 0.40, 0.10] if not prod else [0.75, 0.20, 0.05]
        )
        # In prod: new fraud pattern — high amount + online + foreign
        if prod:
            amount = np.where(
                (merchant_cat == "online") & (foreign == 1),
                amount * 3.5, amount
            )
            velocity = np.where(merchant_cat == "online", velocity + 5, velocity)
        return pd.DataFrame({
            "age": age.round(1),
            "transaction_amount": amount.round(2),
            "daily_velocity": velocity,
            "merchant_category": merchant_cat,
            "hour_of_day": hour,
            "is_foreign": foreign,
            "device_type": device_type,
        })

    fraud_data(N_TRAIN).to_csv(OUT / "fraud_train.csv", index=False)
    fraud_data(N_PROD, prod=True).to_csv(OUT / "fraud_prod.csv", index=False)
    print("fraud done")


# ── SCENARIO 2: Customer Churn (data drift) ───────────────────────────────────
def make_churn():
    def churn_data(n, prod=False):
        # Training: established users (older, higher tenure)
        # Production: newer, younger user base joined
        age = (
            np.random.normal(42, 12, n).clip(22, 70) if not prod
            else np.random.normal(29, 8, n).clip(18, 55)
        )
        tenure_months = (
            np.random.gamma(shape=4, scale=12, size=n).clip(1, 120) if not prod
            else np.random.gamma(shape=1.5, scale=6, size=n).clip(1, 48)
        )
        monthly_spend = (
            np.random.lognormal(3.8, 0.6, n) if not prod
            else np.random.lognormal(3.2, 0.8, n)
        )
        support_tickets = np.random.poisson(1.2 if not prod else 2.8, n)
        plan = np.random.choice(
            ["basic", "pro", "enterprise"], n,
            p=[0.30, 0.55, 0.15] if not prod else [0.60, 0.35, 0.05]
        )
        login_freq = (
            np.random.poisson(18, n) if not prod
            else np.random.poisson(9, n)
        )
        region = np.random.choice(
            ["north", "south", "east", "west", "international"], n,
            p=[0.25, 0.25, 0.25, 0.20, 0.05] if not prod
            else [0.15, 0.15, 0.20, 0.20, 0.30]
        )
        return pd.DataFrame({
            "age": age.round(1),
            "tenure_months": tenure_months.round(1),
            "monthly_spend": monthly_spend.round(2),
            "support_tickets_30d": support_tickets,
            "plan_type": plan,
            "logins_per_month": login_freq,
            "region": region,
        })

    churn_data(N_TRAIN).to_csv(OUT / "churn_train.csv", index=False)
    churn_data(N_PROD, prod=True).to_csv(OUT / "churn_prod.csv", index=False)
    print("churn done")


# ── SCENARIO 3: Loan Approval (hidden segment failure) ────────────────────────
def make_loan():
    def loan_data(n, prod=False):
        credit_score = np.random.normal(680, 80, n).clip(300, 850)
        income = np.random.lognormal(10.8, 0.7, n)
        dti = np.random.beta(2, 5, n) * 0.8          # debt-to-income ratio
        loan_amount = np.random.lognormal(10.2, 0.8, n)
        employment_years = np.random.gamma(3, 3, n).clip(0, 40)
        # Key: in prod, more first-time borrowers with no credit history
        borrower_type = np.random.choice(
            ["repeat", "first_time", "thin_file"], n,
            p=[0.65, 0.25, 0.10] if not prod else [0.30, 0.45, 0.25]
        )
        # First-time borrowers have very different income/score profiles
        if prod:
            mask = borrower_type == "first_time"
            credit_score = np.where(mask, np.random.normal(610, 90, n).clip(300, 750), credit_score)
            income = np.where(mask, income * 0.65, income)
            dti = np.where(mask, dti * 1.4, dti)
        property_type = np.random.choice(
            ["single_family", "condo", "multi_family", "townhouse"], n,
            p=[0.55, 0.25, 0.10, 0.10]
        )
        return pd.DataFrame({
            "credit_score": credit_score.round(0),
            "annual_income": income.round(0),
            "debt_to_income_ratio": dti.round(4),
            "loan_amount": loan_amount.round(0),
            "employment_years": employment_years.round(1),
            "borrower_type": borrower_type,
            "property_type": property_type,
        })

    loan_data(N_TRAIN).to_csv(OUT / "loan_train.csv", index=False)
    loan_data(N_PROD, prod=True).to_csv(OUT / "loan_prod.csv", index=False)
    print("loan done")


if __name__ == "__main__":
    make_fraud()
    make_churn()
    make_loan()
    print(f"\nAll demo datasets written to {OUT.resolve()}")
