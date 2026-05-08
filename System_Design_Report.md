# System Design Report: SmartFinance Application

## 1. Abstract
SmartFinance is a comprehensive web-based financial management application designed to help users track their income, expenses, debts, and savings goals. The system integrates machine learning capabilities to provide intelligent insights, such as expense forecasting, anomaly detection, and user segmentation. This report details the system architecture, data flow, database design, and implementation modules.

## 2. System Design and Architecture

The SmartFinance application follows a **Microservices-based Architecture**, consisting of three main components:
1.  **Client-Side Application (Frontend)**: A responsive single-page application (SPA) built with React.js.
2.  **Main Backend Service (API Gateway)**: A RESTful API server built with Node.js and Express to handle business logic and database operations.
3.  **ML Analytics Service**: A dedicated Python/Flask microservice for performing advanced data analysis and predictions.

### Architecture Diagram
```mermaid
graph TD
    User[User] -->|HTTPS| Client[Frontend (React/Vite)]
    Client -->|REST API| Server[Backend API (Node.js/Express)]
    
    subgraph Data Layer
    Server -->|Mongoose ODM| DB[(MongoDB)]
    end
    
    subgraph Services
    Server -->|HTTP JSON| ML[ML Service (Python/Flask)]
    Server -->|SMTP| Email[Email Service (Nodemailer)]
    end
    
    ML -.->|Predict/Analyze| Server
```

## 3. Data Flow Diagrams (DFD)

This section details the flow of data through the system at different levels of abstraction.

### 3.1. Level 0 DFD: Context Diagram
The Level 0 DFD depicts the entire SmartFinance System as a single process interacting with the external User entity.

```mermaid
graph TD
    User[User]
    System((SmartFinance System))

    User -->|Login Details, Income, Expense, Loan Data| System
    System -->|Dashboards, Reports, Alerts, Notifications| User
```

### 3.2. Level 1 DFD: User Module
The Level 1 DFD breaks down the User Module into its primary subprocesses (Authentication, Management, Analytics).

```mermaid
graph TD
    User[User]
    
    P1((1. User Authentication))
    P2((2. Income Management))
    P3((3. Expense Management))
    P4((4. Loan Management))
    P5((5. View Analytics))

    DB_User[(User Database)]
    DB_Income[(Income Table)]
    DB_Expense[(Expense Table)]
    DB_Loan[(Loan Table)]

    %% Authentication Flow
    User -->|Login Credentials| P1
    P1 <-->|Verify Credentials| DB_User

    %% Management Flows
    User -->|Income Details| P2
    P2 -->|Save/Update| DB_Income
    
    User -->|Expense Details| P3
    P3 -->|Save/Update| DB_Expense
    
    User -->|Loan Details| P4
    P4 -->|Save/Update| DB_Loan

    %% Analytics Flow
    P5 -->|Fetch Data| DB_Income
    P5 -->|Fetch Data| DB_Expense
    P5 -->|Fetch Data| DB_Loan
    DB_Income -.->|Income Data| P5
    DB_Expense -.->|Expense Data| P5
    DB_Loan -.->|Loan Data| P5
    P5 -->|Financial Reports & Analytics| User
```

## 4. Database Design

The system uses **MongoDB**, a NoSQL database, to store flexible financial data. The schema is designed using Mongoose ODM.

### 4.1. Entity-Relationship Schema (Conceptual)
*   **User**: One-to-Many with Income, Expense, Loan, Goal, Notification.
*   **Financial Records**: Each record (Income, Expense, etc.) is linked to a specific `userId`.

### 4.2. Schema Definitions

#### **User**
| Field | Type | Description |
| :--- | :--- | :--- |
| `_id` | ObjectId | Unique identifier |
| `name` | String | User's full name |
| `email` | String | User's email (Unique) |
| `password` | String | Hashed password (Bcrypt) |
| `createdAt` | Date | Registration timestamp |

#### **Income**
| Field | Type | Description |
| :--- | :--- | :--- |
| `_id` | ObjectId | Unique identifier |
| `userId` | ObjectId | Reference to User |
| `amount` | Number | Income amount |
| `source` | String | Source of income (e.g., Salary) |
| `date` | Date | Date of receipt |

#### **Expense**
| Field | Type | Description |
| :--- | :--- | :--- |
| `_id` | ObjectId | Unique identifier |
| `userId` | ObjectId | Reference to User |
| `amount` | Number | Expense amount |
| `category` | String | Expense category (e.g., Food, Travel) |
| `note` | String | Optional description |
| `date` | Date | Date of expense |

#### **Loan**
| Field | Type | Description |
| :--- | :--- | :--- |
| `_id` | ObjectId | Unique identifier |
| `userId` | ObjectId | Reference to User |
| `loan_name` | String | Name of the loan |
| `total_amount` | Number | Principal amount |
| `interest_rate` | Number | Annual Interest Rate (%) |
| `emi_amount` | Number | Monthly EMI |
| `remaining_amount` | Number | Outstanding balance |
| `due_date` | Number | Day of the month due (1-31) |

#### **Goal**
| Field | Type | Description |
| :--- | :--- | :--- |
| `_id` | ObjectId | Unique identifier |
| `userId` | ObjectId | Reference to User |
| `goal_title` | String | Name of the goal |
| `goal_amount` | Number | Target amount |
| `saved_amount` | Number | Amount saved so far |
| `status` | String | 'active' or 'completed' |

#### **Notification**
| Field | Type | Description |
| :--- | :--- | :--- |
| `_id` | ObjectId | Unique identifier |
| `userId` | ObjectId | Reference to User |
| `message` | String | Alert text |
| `type` | String | 'emi_reminder', 'balance_alert', etc. |
| `status` | String | 'read' or 'unread' |

## 5. System Implementation

### 5.1 Technology Stack
*   **Language**: JavaScript (Node.js), TypeScript (React), Python 3.9 (ML).
*   **Web Framework**: Express.js (Backend), React + Vite (Frontend).
*   **Database**: MongoDB Atlas / Local.
*   **ML Libraries**: Scikit-Learn (assumed via `ml_engine`), Pandas, NumPy.
*   **Authentication**: JSON Web Tokens (JWT).

### 5.2 Modules Description

#### **1. Authentication Module**
*   **Path**: `src/components/Auth` & `src/server/index.js`
*   **Functionality**: Handles user registration and login. Securely hashes passwords using `bcryptjs` and manages sessions via JWT. Includes `AuthContext` for maintaining user state across the frontend.

#### **2. Dashboard Module**
*   **Path**: `src/components/Dashboard`
*   **Functionality**: The central hub displaying key metrics. It calls the `Stats` API to aggregate Total Income, Total Expense, and Balance. Visualizes data using `Chart.js`.

#### **3. Transaction Management (Income/Expense)**
*   **Path**: `src/server/models/Income.js`, `Expense.js`
*   **Functionality**: Allows users to add, edit, and delete records. The Expense module includes logic to check for "Shopping" category overspending (> ₹5000/month) and triggers a notification if the limit is exceeded.

#### **4. Loan Management Module**
*   **Path**: `src/server/models/Loan.js`
*   **Functionality**: Tracks user debts. Stores loan details like interest rate and EMI. The backend runs a check to identify loans due within the next 3 days and creates "EMI Reminder" notifications.

#### **5. Smart Notification Module**
*   **Path**: `src/server/models/Notification.js`
*   **Functionality**: A proactive system that alerts users based on rules:
    *   **EMI Reminder**: Due date approaching.
    *   **Balance Alert**: Expenses > Income.
    *   **Goal Motivation**: Encourages users to save for active goals.

#### **6. ML Analytics Module**
*   **Path**: `src/ml_service`
*   **Functionality**: A Python microservice providing intelligence:
    *   **Forecast**: Predits next month's total expenses based on historical data.
    *   **Analyze**: Detects anomalies (unusual spending) and classifies uncategorized transactions.
    *   **User Segmentation**: Categorizes the user (e.g., "Saver", "Spender") based on savings rate and monthly average spending.

## 6. System Modules

### 6.1 Module Description:
There are 3 main types of modules involved in the SmartFinance system:

**User Module:**
*   User Dashboard
*   Income Management
*   Expense Tracker
*   Loan Manager
*   Goal Planner
*   Smart Notifications

**ML Analytics Module:**
*   Financial Forecasting
*   Transaction Analysis
*   User Segmentation

**Creation Module:**
*   Register a New User
*   Secure Login

### 6.1.1 User Module:

**User Dashboard:**
The User Dashboard serves as the central hub of the application, providing a real-time summary of the user's financial health. It displays key metrics such as Total Income, Total Expenses, and Current Balance, visualized through interactive charts.

**Income Management:**
This module allows users to track all sources of revenue. Users can record income details including amount, source, and date, ensuring a complete picture of their financial inflows.

**Expense Tracker:**
The Expense Tracker enables users to monitor their spending by category. It includes built-in logic to detect overspending in specific categories (like Shopping) and provides a detailed history of all expenditures.

**Loan Manager:**
This module helps users track their debts and liabilities. It stores loan details such as interest rates, EMI amounts, and due dates, providing a clear overview of remaining balances and repayment schedules.

**Goal Planner:**
The Goal Planner allows users to set and track financial targets (e.g., buying a car, emergency fund). It monitors progress and provides motivational updates to help users stay on track.

**Smart Notifications:**
A proactive alerting system that generates reminders for upcoming EMIs, warnings when expenses exceed income, and motivational nudges for savings goals.

### 6.1.2 ML Analytics Module:

**Financial Forecasting:**
Using historical spending patterns, this module predicts the user's expected expenses for the upcoming month, helping them plan their budget more effectively.

**Transaction Analysis:**
An intelligent service that identifies anomalies in spending and automatically suggests categories for uncategorized transactions, ensuring data accuracy and depth.

**User Segmentation:**
This module analyzes the user's savings rate and spending habits to categorize them into profiles like "Saver" or "Spender," providing personalized financial insights.

### 6.1.3 Creation Module:

**Register a New User:**
The registration module allows new users to create an account by providing their name, email, and a secure password. The system ensures data integrity and stores user credentials safely.

**Secure Login:**
By providing a registered email and password, the login module authenticates users and generates a secure JSON Web Token (JWT) for session management, ensuring private access to financial data.

## 7. Conclusion
The SmartFinance application provides a robust and intelligent platform for personal financial management. By integrating a React-based frontend with a Node.js/Express backend and a specialized Python-based Machine Learning service, the system offers more than just transaction tracking. Features like expense forecasting, anomaly detection, and automated goal tracking empower users to make data-driven financial decisions. The microservices architecture ensures that the system is scalable and modular, allowing for independent updates to the core logic and the AI-driven analytics.

## 8. Future Enhancements
While the current version of SmartFinance covers essential financial management needs, several enhancements could further improve its utility and user experience:

*   **Bank API Integration**: Implementing services like Plaid or Salt Edge to automatically sync bank transactions and credit card statements in real-time.
*   **Mobile Application**: Developing native iOS and Android versions using React Native to allow users to record expenses and receive notifications while on the go.
*   **Advanced Investment Tracking**: Adding a module to track stocks, crypto portfolios, and mutual fund investments with real-time price updates.
*   **OCR for Receipts**: Integrating Computer Vision (OCR) to automatically extract data from receipt images, reducing manual entry.
*   **Multi-Currency Support**: Enabling users to manage accounts and transactions in multiple currencies with automatic conversion rates.
*   **Collaborative Budgeting**: Introducing shared folders and budgets for families or roommates to manage collective expenses.
*   **Gamification**: Adding reward systems and financial milestones to encourage better savings habits.
*   **Voice Assistant Integration**: Allowing users to add transactions or check their balance using Siri, Google Assistant, or Alexa.


