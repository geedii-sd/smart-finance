"""
train_models.py
---------------
One-time script to train and save all ML models used by ml_engine.py.
Run this once before starting the Flask server (or anytime you want to retrain):

    python train_models.py

Outputs saved to: ml_service/models/
    - tfidf_vectorizer.pkl
    - nb_classifier.pkl
    - dt_classifier.pkl
    - kmeans_segmenter.pkl
    - kmeans_labels.pkl   (cluster index → segment name mapping)
"""

import os
import numpy as np
import joblib
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.naive_bayes import GaussianNB
from sklearn.tree import DecisionTreeClassifier
from sklearn.cluster import KMeans

# ─────────────────────────────────────────────
# 1. SYNTHETIC TRAINING DATA — Transaction Notes
# ─────────────────────────────────────────────
TRAINING_DATA = [
    # Food & Dining
    ("swiggy order", "Food & Dining"),
    ("zomato lunch delivery", "Food & Dining"),
    ("restaurant dinner", "Food & Dining"),
    ("mcdonalds burger", "Food & Dining"),
    ("dominos pizza", "Food & Dining"),
    ("cafe coffee", "Food & Dining"),
    ("blinkit grocery", "Food & Dining"),
    ("bigbasket vegetables", "Food & Dining"),
    ("food delivery", "Food & Dining"),
    ("biryani order", "Food & Dining"),
    ("hotel dining", "Food & Dining"),
    ("tiffin service", "Food & Dining"),

    # Transportation
    ("uber ride", "Transportation"),
    ("ola cab", "Transportation"),
    ("petrol pump fuel", "Transportation"),
    ("rapido bike", "Transportation"),
    ("metro card recharge", "Transportation"),
    ("bus ticket booking", "Transportation"),
    ("irctc train ticket", "Transportation"),
    ("indigo flight booking", "Transportation"),
    ("toll plaza payment", "Transportation"),
    ("auto fare", "Transportation"),
    ("diesel fill up", "Transportation"),
    ("car service repair", "Transportation"),

    # Bills & Utilities
    ("electricity bill payment", "Bills & Utilities"),
    ("home rent payment", "Bills & Utilities"),
    ("broadband internet bill", "Bills & Utilities"),
    ("mobile recharge", "Bills & Utilities"),
    ("water bill", "Bills & Utilities"),
    ("gas cylinder booking", "Bills & Utilities"),
    ("piped gas bill", "Bills & Utilities"),
    ("emi payment housing loan", "Bills & Utilities"),
    ("netflix subscription", "Bills & Utilities"),
    ("spotify premium", "Bills & Utilities"),
    ("amazon prime subscription", "Bills & Utilities"),
    ("insurance premium payment", "Bills & Utilities"),

    # Shopping
    ("amazon purchase", "Shopping"),
    ("flipkart order", "Shopping"),
    ("myntra clothes", "Shopping"),
    ("meesho shopping", "Shopping"),
    ("nykaa cosmetics", "Shopping"),
    ("reliance digital electronics", "Shopping"),
    ("ikea furniture", "Shopping"),
    ("decathlon sports gear", "Shopping"),
    ("online shopping", "Shopping"),
    ("retail store purchase", "Shopping"),
    ("ajio fashion", "Shopping"),
    ("gift shopping", "Shopping"),

    # Income
    ("salary credited", "Income"),
    ("freelance payment received", "Income"),
    ("interest credited", "Income"),
    ("dividend received", "Income"),
    ("rent received", "Income"),
    ("bonus credited", "Income"),
    ("part time income", "Income"),
    ("cashback credited", "Income"),
]

# ─────────────────────────────────────────────
# 2. SYNTHETIC USER DATA — for KMeans
#    Features: [monthly_avg_spending, savings_rate]
# ─────────────────────────────────────────────
USER_DATA = np.array([
    # Savers (high savings rate, moderate-low spending)
    [15000, 0.45], [18000, 0.50], [12000, 0.60], [20000, 0.40],
    [10000, 0.55], [22000, 0.35], [8000, 0.70],  [25000, 0.38],
    [16000, 0.42], [14000, 0.52],

    # Moderate Spenders (mid spending, moderate savings)
    [35000, 0.20], [30000, 0.15], [40000, 0.18], [28000, 0.22],
    [38000, 0.12], [32000, 0.25], [45000, 0.10], [29000, 0.20],
    [36000, 0.17], [42000, 0.15],

    # High Spenders (high spending, low/no savings)
    [75000, 0.05], [90000, 0.02], [60000, 0.08], [80000, 0.04],
    [70000, 0.06], [110000, 0.01],[85000, 0.03], [65000, 0.07],
    [95000, 0.02], [100000, 0.01],
])


def train_classifier():
    """Train TF-IDF + Naive Bayes + Decision Tree on transaction notes."""
    notes  = [item[0] for item in TRAINING_DATA]
    labels = [item[1] for item in TRAINING_DATA]

    # TF-IDF: converts text notes into numeric feature vectors
    vectorizer = TfidfVectorizer(ngram_range=(1, 2), min_df=1)
    X = vectorizer.fit_transform(notes).toarray()  # GaussianNB needs dense array

    # Train Naive Bayes
    nb_model = GaussianNB()
    nb_model.fit(X, labels)

    # Train Decision Tree
    dt_model = DecisionTreeClassifier(max_depth=15, random_state=42)
    dt_model.fit(X, labels)

    return vectorizer, nb_model, dt_model


def train_segmenter():
    """Train KMeans on synthetic user spending data."""
    kmeans = KMeans(n_clusters=3, random_state=42, n_init=10)
    kmeans.fit(USER_DATA)

    # After fitting, determine which cluster = which label by inspecting centroids
    # Centroid with highest savings_rate → Saver
    # Centroid with highest monthly_avg  → High Spender
    # Remaining                          → Moderate Spender
    centroids = kmeans.cluster_centers_
    savings_rates = centroids[:, 1]
    monthly_avgs  = centroids[:, 0]

    saver_idx        = int(np.argmax(savings_rates))
    high_spender_idx = int(np.argmax(monthly_avgs))
    moderate_idx     = [i for i in range(3) if i != saver_idx and i != high_spender_idx][0]

    cluster_labels = {
        saver_idx:        "Saver",
        high_spender_idx: "High Spender",
        moderate_idx:     "Moderate Spender",
    }

    return kmeans, cluster_labels


def main():
    models_dir = os.path.join(os.path.dirname(__file__), "models")
    os.makedirs(models_dir, exist_ok=True)

    print("🔧 Training TransactionClassifier (TF-IDF + Naive Bayes + Decision Tree)...")
    vectorizer, nb_model, dt_model = train_classifier()
    joblib.dump(vectorizer, os.path.join(models_dir, "tfidf_vectorizer.pkl"))
    joblib.dump(nb_model,   os.path.join(models_dir, "nb_classifier.pkl"))
    joblib.dump(dt_model,   os.path.join(models_dir, "dt_classifier.pkl"))
    print("   ✅ Classifier models saved.")

    print("🔧 Training UserSegmenter (KMeans)...")
    kmeans, cluster_labels = train_segmenter()
    joblib.dump(kmeans,         os.path.join(models_dir, "kmeans_segmenter.pkl"))
    joblib.dump(cluster_labels, os.path.join(models_dir, "kmeans_labels.pkl"))
    print("   ✅ KMeans model saved.")
    print(f"   📊 Cluster mapping: {cluster_labels}")

    print("\n✅ All models trained and saved to: models/")
    print("   You can now start the Flask server: python app.py")


if __name__ == "__main__":
    main()
