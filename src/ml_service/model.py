import pandas as pd
from sklearn.linear_model import LinearRegression
import numpy as np
import datetime

def train_and_predict(expenses_data):
    """
    Trains a simple Linear Regression model on expense data and predicts next month's total.
    
    Args:
        expenses_data (list): List of dicts with 'date' and 'amount'.
                              Example: [{'date': '2023-01-01', 'amount': 50}, ...]
    
    Returns:
        float: Predicted total amount for the next month.
    """
    if not expenses_data:
        return 0.0

    df = pd.DataFrame(expenses_data)
    df['date'] = pd.to_datetime(df['date'])
    
    # Aggregate by month
    df['month_year'] = df['date'].dt.to_period('M')
    monthly_expenses = df.groupby('month_year')['amount'].sum().reset_index()
    monthly_expenses['month_ordinal'] = monthly_expenses['month_year'].apply(lambda x: x.ordinal)

    if len(monthly_expenses) < 2:
        return monthly_expenses['amount'].mean() # Not enough data for regression, return average using mean

    X = monthly_expenses[['month_ordinal']]
    y = monthly_expenses['amount']

    model = LinearRegression()
    model.fit(X, y)

    # Predict for next month
    last_month_ordinal = monthly_expenses['month_ordinal'].max()
    next_month_ordinal = last_month_ordinal + 1
    prediction = model.predict([[next_month_ordinal]])

    return max(0.0, float(prediction[0])) # Ensure non-negative prediction
