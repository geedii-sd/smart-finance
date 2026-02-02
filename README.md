# SmartFinance

**SmartFinance** is a comprehensive personal financial management application designed to help you track expenses, manage loans, plan for goals, and gain predictive insights into your financial future using Machine Learning.

## Features

- **📊 Smart Dashboard**: Get a real-time overview of your financial health with interactive charts and key metrics.
- **💰 Expense & Income Tracking**: Easily log and categorize your daily transactions to keep your budget in check.
- **🏦 Loan Management**: Track your loans, calculate EMIs, and monitor outstanding balances.
- **🎯 Goal Planning**: Set financial targets and track your progress towards achieving them.
- **🤖 ML Analytics**: Leverage AI-powered insights (via a Python Service) to forecast expenses and detect trends.
- **🔒 Secure & Private**: Built with robust authentication (JWT) to ensure your financial data stays secure.

## Tech Stack

- **Frontend**: React, TypeScript, Tailwind CSS, Vite
- **Backend**: Node.js, Express.js, MongoDB
- **ML Service**: Python, Flask, Scikit-learn

## Getting Started

### Prerequisites

- Node.js (v18+)
- Python (v3.8+)
- MongoDB (Local or Atlas)

### Installation

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/yourusername/smart-finance.git
    cd smart-finance
    ```

2.  **Install dependencies:**

    *Frontend:*
    ```bash
    npm install
    ```

    *Backend:*
    ```bash
    cd src/server
    npm install
    ```

    *ML Service:*
    ```bash
    cd src/ml_service
    pip install -r requirements.txt
    ```

3.  **Environment Setup:**
    - Create `.env` files in root, `src/server`, and `src/ml_service` based on the `.env.example` files provided.

### Running the App

1.  **Start the Backend:**
    ```bash
    cd src/server
    npm run dev
    ```

2.  **Start the ML Service:**
    ```bash
    cd src/ml_service
    python app.py
    ```

3.  **Start the Frontend:**
    ```bash
    npm run dev
    ```

## Contributing

Contributions are welcome! Please open an issue or submit a pull request for any improvements.

## License

This project is licensed under the MIT License.
