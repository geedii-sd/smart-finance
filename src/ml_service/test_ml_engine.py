import sys
import os

# Add the current directory to sys.path to import ml_engine
sys.path.append(os.path.dirname(__file__))

def test_imports():
    print("Testing imports...")
    try:
        import pandas as pd
        import numpy as np
        from sklearn.linear_model import LinearRegression
        import joblib
        from ml_engine import RuleEngine
        print("✅ All imports successful!")
    except ImportError as e:
        print(f"❌ Import failed: {e}")
        sys.exit(1)

def test_validate_transactions():
    print("\nTesting validate_transactions...")
    from ml_engine import RuleEngine
    engine = RuleEngine()
    
    # Test with normal case
    transactions = [
        {"id": 1, "amount": 100, "category": "Food", "note": "Lunch"},
        {"id": 2, "amount": -10, "category": "Misc", "note": "Refund"}, # Negative amount
        {"id": 3, "amount": 250000, "category": "Shopping", "note": "Laptop"}, # High value
    ]
    
    anomalies = engine.validate_transactions(transactions)
    print(f"Found {len(anomalies)} anomalies.")
    for a in anomalies:
        print(f" - Reason: {a['reason']}, Txn ID: {a['transaction'].get('id')}")
    
    # Verify we caught the negative and high value
    reasons = [a['reason'] for a in anomalies]
    assert any("Negative amount" in r for r in reasons), "Failed to detect negative amount"
    assert any("high value" in r for r in reasons), "Failed to detect high value"

    # Test with edge case: strings in transactions (should be handled by my fix)
    edge_transactions = [
        {"id": 4, "amount": 300000},
        "this is a string", 
        None
    ]
    try:
        anomalies = engine.validate_transactions(edge_transactions)
        print("✅ Correctly handled non-dict elements in transactions.")
    except Exception as e:
        print(f"❌ Failed to handle edge case: {e}")
        sys.exit(1)

if __name__ == "__main__":
    test_imports()
    test_validate_transactions()
    print("\n🎉 All tests passed!")
