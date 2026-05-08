import os
import pandas as pd
import numpy as np
from sklearn.linear_model import LinearRegression
import joblib
import datetime
import re

# Path to saved model files (created by train_models.py)
_MODELS_DIR = os.path.join(os.path.dirname(__file__), "models")

def _load_model(filename):
    """Safely load a joblib model, returns None if not found."""
    path = os.path.join(_MODELS_DIR, filename)
    if os.path.exists(path):
        return joblib.load(path)
    return None

class RuleEngine:
    def __init__(self):
        pass

    def validate_transactions(self, transactions):
        if not transactions: return []
        
        # Filter out invalid transaction types (e.g., strings or None)
        transactions = [t for t in transactions if isinstance(t, dict)]
        if not transactions: return []

        anomalies = []
        df = pd.DataFrame(transactions)
        
        # 1. Simple Data Integrity Rules
        for t in transactions:
            if t.get('amount', 0) < 0:
                anomalies.append({"transaction": t, "reason": "Negative amount (Data Integrity)"})
        
        # 2. Statistical Anomaly Detection (Z-Score)
        # Group by category to find spikes relative to normal category spending
        if 'category' in df.columns and 'amount' in df.columns:
            for category in df['category'].unique():
                if category == 'Income': continue # Handle income separately if needed
                
                cat_df = df[df['category'] == category]
                if len(cat_df) < 3: continue # Need at least 3 points for a baseline
                
                mean = cat_df['amount'].mean()
                std = cat_df['amount'].std()
                
                # If std is 0 (all same amounts), we can't do Z-score
                if std == 0: continue
                
                for _, row in cat_df.iterrows():
                    z_score = (row['amount'] - mean) / std
                    if z_score > 2.5: # Flag significant spikes
                        anomalies.append({
                            "transaction": row.to_dict(),
                            "reason": f"Spike detected: {z_score:.1f}x higher than your {category} average"
                        })

        # 3. Absolute High Value Rule (Fallback)
        for t in transactions:
            if not isinstance(t, dict): continue
            
            amount = t.get('amount', 0)
            if amount > 200000: # Increased threshold for modern context
                # Avoid duplicate if already flagged by Z-score
                t_id = t.get('id')
                exists = False
                for a in anomalies:
                    if isinstance(a, dict) and isinstance(a.get('transaction'), dict):
                        if a['transaction'].get('id') == t_id:
                            exists = True
                            break
                
                if not exists:
                    anomalies.append({"transaction": t, "reason": "Unusually high value transaction"})
                    
        return anomalies

    def check_fixed_expenses(self, transactions):
        if not transactions: return []
        
        # Filter out invalid transaction types
        transactions = [t for t in transactions if isinstance(t, dict)]
        if not transactions: return []

        fixed = []
        # Group by description and check frequency
        df = pd.DataFrame(transactions)
        
        # Simple regex for Bills/EMI
        for t in transactions:
            desc = t.get('note', '').lower()
            if any(x in desc for x in ['emi', 'bill', 'subscription', 'rent']):
                fixed.append(t)
        return fixed

class TransactionClassifier:
    def __init__(self):
        # Load pre-trained models (produced by train_models.py)
        self.vectorizer = _load_model("tfidf_vectorizer.pkl")
        self.nb_model   = _load_model("nb_classifier.pkl")
        self.dt_model   = _load_model("dt_classifier.pkl")
        self._models_ready = all([self.vectorizer, self.nb_model, self.dt_model])
        if self._models_ready:
            print("[TransactionClassifier] ✅ Loaded trained NB + DT models.")
        else:
            print("[TransactionClassifier] ⚠️  Models not found. Using keyword fallback. Run train_models.py to activate ML.")

    def _keyword_fallback(self, note):
        """Rule-based fallback used when ML models are not available."""
        if any(w in note for w in ['food', 'restaurant', 'swiggy', 'zomato', 'blinkit', 'bigbasket']):
            return 'Food & Dining'
        if any(w in note for w in ['uber', 'ola', 'fuel', 'petrol', 'diesel', 'rapido', 'metro', 'bus', 'train', 'flight']):
            return 'Transportation'
        if any(w in note for w in ['bill', 'rent', 'emi', 'subscription', 'electricity', 'internet', 'insurance']):
            return 'Bills & Utilities'
        if any(w in note for w in ['amazon', 'flipkart', 'myntra', 'shopping', 'purchase']):
            return 'Shopping'
        return 'Others'

    def predict_category(self, transaction):
        note = transaction.get('note', '').lower()

        if not self._models_ready:
            return self._keyword_fallback(note)

        # Vectorize the note using the trained TF-IDF
        X = self.vectorizer.transform([note]).toarray()

        # Get predictions from both classifiers
        nb_pred = self.nb_model.predict(X)[0]
        dt_pred = self.dt_model.predict(X)[0]

        # Ensemble: use NB probability confidence to decide
        nb_proba = self.nb_model.predict_proba(X).max()

        if nb_pred == dt_pred:
            return nb_pred          # Both agree → high confidence
        elif nb_proba >= 0.6:
            return nb_pred          # NB is more confident
        else:
            return dt_pred          # DT wins by default

class Forecaster:
    def __init__(self):
        self.model = LinearRegression()

    def predict_next_month(self, expenses):
        if not expenses: return 0
        
        df = pd.DataFrame(expenses)
        df['date'] = pd.to_datetime(df['date'])
        # Group by month
        monthly = df.groupby(df['date'].dt.to_period('M'))['amount'].sum().reset_index()
        monthly['month_num'] = np.arange(len(monthly))
        
        if len(monthly) < 2:
            return monthly['amount'].mean() if not monthly.empty else 0

        X = monthly[['month_num']]
        y = monthly['amount']
        
        self.model.fit(X, y)
        next_month = np.array([[len(monthly)]])
        prediction = self.model.predict(next_month)[0]
        return max(0, prediction)

class UserSegmenter:
    def __init__(self):
        # Load pre-trained KMeans model (produced by train_models.py)
        self.kmeans         = _load_model("kmeans_segmenter.pkl")
        self.cluster_labels = _load_model("kmeans_labels.pkl")
        self._model_ready   = self.kmeans is not None and self.cluster_labels is not None
        if self._model_ready:
            print("[UserSegmenter] ✅ Loaded trained KMeans model.")
        else:
            print("[UserSegmenter] ⚠️  KMeans model not found. Using threshold fallback. Run train_models.py to activate ML.")

    def segment_user(self, monthly_avg, savings_rate):
        if self._model_ready:
            # Use the trained KMeans model to predict the cluster
            features = np.array([[monthly_avg, savings_rate]])
            cluster_idx = int(self.kmeans.predict(features)[0])
            return self.cluster_labels.get(cluster_idx, "Moderate Spender")

        # Threshold-based fallback if model not trained yet
        if savings_rate > 0.3:  return "Saver"
        if monthly_avg > 50000: return "High Spender"
        return "Moderate Spender"
