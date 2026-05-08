
import sys
import os
import numpy as np
import joblib
from sklearn.metrics import classification_report, accuracy_score

# Add current dir to path to import training data
sys.path.append(os.path.dirname(__file__))
from train_models import TRAINING_DATA, train_classifier

def evaluate():
    print("📊 Evaluating SmartFinance ML Models...")
    
    # 1. Transaction Classifier
    notes  = [item[0] for item in TRAINING_DATA]
    labels = [item[1] for item in TRAINING_DATA]
    
    vectorizer, nb_model, dt_model = train_classifier()
    X = vectorizer.transform(notes).toarray()
    
    # NB Evaluation
    nb_preds = nb_model.predict(X)
    nb_acc = accuracy_score(labels, nb_preds)
    
    # DT Evaluation
    dt_preds = dt_model.predict(X)
    dt_acc = accuracy_score(labels, dt_preds)
    
    print(f"\n✅ Transaction Classifier Accuracy:")
    print(f"   - Naive Bayes: {nb_acc*100:.2f}%")
    print(f"   - Decision Tree: {dt_acc*100:.2f}%")
    
    print("\nDetailed Report (Naive Bayes):")
    print(classification_report(labels, nb_preds))

if __name__ == "__main__":
    evaluate()
