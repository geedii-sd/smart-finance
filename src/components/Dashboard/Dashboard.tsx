import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../lib/api';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  CreditCard,
  Target,
  Bell,
  LogOut,
  PlusCircle,
  ScanEye
} from 'lucide-react';
import DashboardStats from './DashboardStats';
import IncomeManager from './IncomeManager';
import ExpenseTracker from './ExpenseTracker';
import LoanManager from './LoanManager';
import GoalPlanner from './GoalPlanner';
import Notifications from './Notifications';
import Reports from './Reports';
import Analytics from './Analytics';
import { checkNotifications } from '../../utils/notificationHelpers';

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [stats, setStats] = useState({
    totalIncome: 0,
    totalExpenses: 0,
    totalEMI: 0,
    savings: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, [user, selectedMonth]);

  const fetchDashboardData = async () => {
    if (!user) return;

    try {
      const [incomeData, expensesData, loansData, goalsData] = await Promise.all([
        api.income.list(),
        api.expenses.list(),
        api.loans.list(),
        api.goals.list()
      ]);

      // Calculate Income for selected month
      const grossIncome = (incomeData as any[]).reduce((sum, item) => {
        if (item.date && item.date.startsWith(selectedMonth)) {
          return sum + Number(item.amount);
        }
        return sum;
      }, 0);

      // Calculate Expenses for selected month
      const totalExpenses = (expensesData as any[]).reduce((sum, item) => {
        if (item.date && item.date.startsWith(selectedMonth)) {
          return sum + Number(item.amount);
        }
        return sum;
      }, 0);

      // Calculate EMI from active loans (monthly obligation)
      const totalEMI = (loansData as any[]).reduce((sum, item) => {
        if (item.status === 'active') {
          return sum + Number(item.emi_amount);
        }
        return sum;
      }, 0);

      // Calculate Paid Loans based on selected month's expenses
      const paidLoanIds = new Set<string>();
      (expensesData as any[]).forEach((expense) => {
        // Robust date check: Compare year and month
        if (expense.date && expense.category === 'EMI') {
          // Check if expense is in the selected month (YYYY-MM match)
          const isSameMonth = expense.date.startsWith(selectedMonth);

          if (isSameMonth) {
            const loan = (loansData as any[]).find(l => expense.note?.includes(l.loan_name));
            if (loan) {
              if (loan.id) paidLoanIds.add(loan.id);
              if (loan._id) paidLoanIds.add(loan._id);
            }
          }
        }
      });

      // Calculate Pending EMI (Active loans appearing in expenses are NOT pending)
      const pendingEMI = (loansData as any[])
        .filter(l => l.status === 'active' && !paidLoanIds.has(l.id) && !paidLoanIds.has(l._id))
        .reduce((sum, item) => sum + Number(item.emi_amount), 0);

      // Savings Calculation (Smart Balance)
      // Income - Actual Expenses - Pending EMI
      // If EMI is paid, it's in 'totalExpenses', so we don't deduct it again.
      // If EMI is NOT paid, we deduct it as 'pendingEMI' to show disposable income.
      const savings = grossIncome - totalExpenses - pendingEMI;

      setStats({
        totalIncome: Math.round(grossIncome * 100) / 100,
        totalExpenses: Math.round(totalExpenses * 100) / 100,
        totalEMI: Math.round(totalEMI * 100) / 100,
        savings: Math.round(savings * 100) / 100,
      });

      // Run Proactive Notification Checks
      checkNotifications(incomeData, expensesData, loansData, goalsData, savings);

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: ScanEye },
    { id: 'income', label: 'Income', icon: Wallet },
    { id: 'expenses', label: 'Expenses', icon: TrendingDown },
    { id: 'loans', label: 'Loans & EMI', icon: CreditCard },
    { id: 'goals', label: 'Goals', icon: Target },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'reports', label: 'Reports', icon: PlusCircle },
    { id: 'analytics', label: 'AI Analytics', icon: TrendingUp },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'overview':
        return <DashboardStats stats={stats} loading={loading} selectedMonth={selectedMonth} />;
      case 'income':
        return <IncomeManager onUpdate={fetchDashboardData} selectedMonth={selectedMonth} />;
      case 'expenses':
        return <ExpenseTracker onUpdate={fetchDashboardData} selectedMonth={selectedMonth} />;
      case 'loans':
        return <LoanManager onUpdate={fetchDashboardData} currentBalance={stats.savings} />;
      case 'goals':
        return <GoalPlanner currentBalance={stats.savings} />;
      case 'notifications':
        return <Notifications />;
      case 'reports':
        return <Reports stats={stats} />;
      case 'analytics':
        return <Analytics />;
      default:
        return <DashboardStats stats={stats} loading={loading} selectedMonth={selectedMonth} />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 print:bg-white print:p-0">
      <nav className="bg-white shadow-sm border-b border-gray-200 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary-600 rounded-lg flex items-center justify-center">
                <Wallet className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">FinanceTracker</h1>
                <p className="text-xs text-gray-500">Smart Expense Management</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5">
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Viewing:</span>
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="bg-transparent border-none text-sm font-bold text-gray-900 focus:ring-0 cursor-pointer"
                />
              </div>

              <span className="text-sm text-gray-700">
                {user?.user_metadata?.name || user?.email}
              </span>
              <button
                onClick={signOut}
                className="flex items-center space-x-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 print:p-0 print:max-w-none">
        <div className="flex flex-col lg:flex-row gap-6 print:block">
          <aside className="lg:w-64 print:hidden">
            <div className="bg-white rounded-xl shadow-sm p-4 space-y-2">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all ${activeTab === tab.id
                      ? 'bg-primary-50 text-primary-700 font-medium'
                      : 'text-gray-700 hover:bg-gray-50'
                      }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </aside>

          <main className="flex-1">
            {renderContent()}
          </main>
        </div>
      </div>
    </div>
  );
}
