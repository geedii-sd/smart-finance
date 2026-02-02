from flask import Flask, request, jsonify
from flask_cors import CORS
from ml_engine import RuleEngine, TransactionClassifier, Forecaster, UserSegmenter
import os

app = Flask(__name__)
CORS(app)

# Initialize ML Engines
rule_engine = RuleEngine()
classifier = TransactionClassifier()
forecaster = Forecaster()
segmenter = UserSegmenter()

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({"status": "healthy", "service": "ml-analytics-v2"}), 200

@app.route('/analyze', methods=['POST'])
def analyze():
    # Detects anomalies, fixed expenses, and suggests categories
    try:
        data = request.json
        transactions = data.get('transactions', [])
        
        anomalies = rule_engine.validate_transactions(transactions)
        fixed_expenses = rule_engine.check_fixed_expenses(transactions)
        
        # Classify any 'uncategorized'
        suggestions = []
        for t in transactions:
            if t.get('category') == 'Others' or not t.get('category'):
                predicted = classifier.predict_category(t)
                suggestions.append({"id": t.get('id'), "suggested_category": predicted})

        return jsonify({
            "anomalies": anomalies,
            "fixed_expenses_count": len(fixed_expenses),
            "suggestions": suggestions
        }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/forecast', methods=['POST'])
def forecast():
    try:
        data = request.json
        expenses = data.get('expenses', [])
        prediction = forecaster.predict_next_month(expenses)
        return jsonify({
            "predicted_amount": prediction,
            "currency": "INR"
        }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/segment', methods=['POST'])
def segment():
    try:
        data = request.json
        monthly_avg = data.get('monthly_avg', 0)
        savings_rate = data.get('savings_rate', 0)
        
        profile = segmenter.segment_user(monthly_avg, savings_rate)
        return jsonify({"profile": profile}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5001))
    app.run(host='0.0.0.0', port=port, debug=True)
