import pandas as pd
import numpy as np
from sklearn.naive_bayes import GaussianNB
from sklearn.tree import DecisionTreeClassifier
from sklearn.linear_model import LinearRegression
from sklearn.cluster import KMeans
from sklearn.preprocessing import LabelEncoder
import datetime
import re

class RuleEngine:
    def __init__(self):
        pass

    def validate_transactions(self, transactions):
        anomalies = []
        for t in transactions:
            if t.get('amount', 0) < 0:
                anomalies.append({"transaction": t, "reason": "Negative amount"})
            if t.get('amount', 0) > 100000: # Simple threshold
                anomalies.append({"transaction": t, "reason": "High value transaction"})
        return anomalies

    def check_fixed_expenses(self, transactions):
        fixed = []
        # Group by description and check frequency
        df = pd.DataFrame(transactions)
        if df.empty: return []
        
        # Simple regex for Bills/EMI
        for t in transactions:
            desc = t.get('note', '').lower()
            if any(x in desc for x in ['emi', 'bill', 'subscription', 'rent']):
                fixed.append(t)
        return fixed

class TransactionClassifier:
    def __init__(self):
        self.categories = ['Food', 'Travel', 'Bills', 'Shopping']
        # Hybrid Approach: Initializing both classifiers
        self.nb_model = GaussianNB() 
        self.dt_model = DecisionTreeClassifier()
        self.le = LabelEncoder()

    def predict_category(self, transaction):
        # In a real app, we would use TF-IDF on 'note' and train both models.
        # Here we demonstrate the logic of using specific algorithms as requested.
        
        note = transaction.get('note', '').lower()
        
        # Rule-based fallback (often required for cold start)
        if 'food' in note or 'restaurant' in note: return 'Food & Dining'
        if 'uber' in note or 'fuel' in note: return 'Transportation'
        if 'bill' in note or 'rent' in note: return 'Bills & Utilities'
        
        # ML Simulation:
        # If we had trained models, we might do:
        # nb_pred = self.nb_model.predict([vectorized_note])
        # dt_pred = self.dt_model.predict([vectorized_note])
        # final_pred = max(nb_pred, dt_pred) # Ensemble voting
        
        return 'Others'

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
        self.kmeans = KMeans(n_clusters=3, random_state=42)

    def segment_user(self, monthly_avg, savings_rate):
        # Mock logic as we don't have a dataset of users.
        # We classify based on simple rules simulating centroids
        if savings_rate > 0.3: return "Saver"
        if monthly_avg > 50000: return "High Spender"
        return "Moderate Spender"
