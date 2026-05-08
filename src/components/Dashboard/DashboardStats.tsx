import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../lib/api';
import { TrendingUp, TrendingDown, Wallet, CreditCard, Banknote, AlertTriangle } from 'lucide-react';
import { Chart as ChartJS, ArcElement, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { Pie, Bar } from 'react-chartjs-2';

ChartJS.register(ArcElement, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

interface StatsProps {
  stats: {
    totalIncome: number;
    totalExpenses: number;
    totalEMI: number;
    savings: number;
  };
  loading: boolean;
  selectedMonth: string;
}

export default function DashboardStats({ stats, loading, selectedMonth }: StatsProps) {
  const { user } = useAuth();
  const [expensesByCategory, setExpensesByCategory] = useState<Record<string, number>>({});
  const [monthlyTrends, setMonthlyTrends] = useState<{ month: string; income: number; expenses: number }[]>([]);

  useEffect(() => {
    if (user) {
      fetchExpensesByCategory();
      fetchMonthlyTrends();
    }
  }, [user, selectedMonth]);

  /* 
   * Replaced Supabase with API calls.
   * Note: Optimization opportunity - Fetch all data once in parent or passed down, 
   * but for now fetching here to keep component independent as per original design.
   */
  const fetchExpensesByCategory = async () => {
    if (!user) return;

    try {
      const expenses = await api.expenses.list();

      const categoryTotals: Record<string, number> = {};

      (expenses as any[]).forEach((expense) => {
        if (expense.date && expense.date.startsWith(selectedMonth)) {
          categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + Number(expense.amount);
        }
      });

      setExpensesByCategory(categoryTotals);
    } catch (error) {
      console.error('Error fetching expenses by category:', error);
    }
  };

  const fetchMonthlyTrends = async () => {
    if (!user) return;

    try {
      // Fetch all data once
      const [allIncome, allExpenses] = await Promise.all([
        api.income.list(),
        api.expenses.list()
      ]);

      const months = [];
      for (let i = 5; i >= 0; i--) {
        const date = new Date();
        date.setMonth(date.getMonth() - i);
        const monthStr = date.toISOString().slice(0, 7);
        months.push(monthStr);
      }

      const trends = months.map((month) => {
        const monthlyIncome = (allIncome as any[])
          .filter(i => i.date && i.date.startsWith(month))
          .reduce((sum, i) => sum + Number(i.amount), 0);

        const monthlyExpenses = (allExpenses as any[])
          .filter(e => e.date && e.date.startsWith(month))
          .reduce((sum, e) => sum + Number(e.amount), 0);

        const monthName = new Date(month + '-01').toLocaleDateString('en', { month: 'short' });

        return { month: monthName, income: monthlyIncome, expenses: monthlyExpenses };
      });

      setMonthlyTrends(trends);
    } catch (error) {
      console.error('Error fetching monthly trends:', error);
    }
  };

  const getFinancialRating = () => {
    if (stats.savings > stats.totalIncome * 0.3) return { text: 'Excellent', color: 'text-green-600', bg: 'bg-green-50' };
    if (stats.savings > stats.totalIncome * 0.1) return { text: 'Good', color: 'text-blue-600', bg: 'bg-blue-50' };
    if (stats.savings > 0) return { text: 'Moderate', color: 'text-yellow-600', bg: 'bg-yellow-50' };
    return { text: 'Over-Spending', color: 'text-red-600', bg: 'bg-red-50' };
  };

  const pieData = {
    labels: Object.keys(expensesByCategory),
    datasets: [
      {
        data: Object.values(expensesByCategory),
        backgroundColor: [
          '#10b981', // Emerald
          '#3b82f6', // Blue
          '#f59e0b', // Amber
          '#ef4444', // Red
          '#8b5cf6', // Violet
          '#ec4899', // Pink
          '#06b6d4', // Cyan
          '#84cc16', // Lime
          '#f97316', // Orange
          '#6366f1', // Indigo
          '#14b8a6', // Teal
          '#d946ef', // Fuchsia
          '#64748b', // Slate
          '#a855f7', // Purple
          '#eab308', // Yellow
          '#22c55e', // Green
          '#0ea5e9', // Sky
          '#f43f5e', // Rose
          '#2dd4bf', // Teal-400
          '#fbbf24', // Amber-400
        ],
      },
    ],
  };

  const barData = {
    labels: monthlyTrends.map((t) => t.month),
    datasets: [
      {
        label: 'Income',
        data: monthlyTrends.map((t) => t.income),
        backgroundColor: '#10b981',
      },
      {
        label: 'Expenses',
        data: monthlyTrends.map((t) => t.expenses),
        backgroundColor: '#ef4444',
      },
    ],
  };

  const rating = getFinancialRating();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-emerald-500">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600 text-sm font-medium">Total Income</span>
            <Wallet className="w-8 h-8 text-emerald-500" />
          </div>
          <p className="text-3xl font-bold text-gray-900">₹{stats.totalIncome.toFixed(2)}</p>
          <p className="text-xs text-gray-500 mt-1">For {new Date(selectedMonth + '-01').toLocaleDateString('en', { month: 'long', year: 'numeric' })}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-red-500">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600 text-sm font-medium">Total Expenses</span>
            <TrendingDown className="w-8 h-8 text-red-500" />
          </div>
          <p className="text-3xl font-bold text-gray-900">₹{stats.totalExpenses.toFixed(2)}</p>
          <p className="text-xs text-gray-500 mt-1">For {new Date(selectedMonth + '-01').toLocaleDateString('en', { month: 'long', year: 'numeric' })}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-blue-500">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600 text-sm font-medium">Total EMI</span>
            <CreditCard className="w-8 h-8 text-blue-500" />
          </div>
          <p className="text-3xl font-bold text-gray-900">₹{stats.totalEMI.toFixed(2)}</p>
          <p className="text-xs text-gray-500 mt-1">Monthly payment</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-yellow-500">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600 text-sm font-medium">Current Balance</span>
            <Banknote className="w-8 h-8 text-yellow-500" />
          </div>
          <p className="text-3xl font-bold text-gray-900">₹{stats?.savings.toFixed(2)}</p>
          <p className="text-xs text-gray-500 mt-1">Remaining</p>
        </div>
      </div>

      <div className={`${rating.bg} rounded-xl p-6 border-l-4 ${rating.color.replace('text', 'border')}`}>
        <div className="flex items-center space-x-3">
          {rating.text === 'Over-Spending' ? (
            <AlertTriangle className={`w-6 h-6 ${rating.color}`} />
          ) : (
            <TrendingUp className={`w-6 h-6 ${rating.color}`} />
          )}
          <div>
            <h3 className={`text-lg font-bold ${rating.color}`}>Financial Health: {rating.text}</h3>
            <p className="text-sm text-gray-600 mt-1">
              {rating.text === 'Excellent' && 'Great job! You are saving well and managing your finances effectively.'}
              {rating.text === 'Good' && 'You are doing well, but there is room for improvement in your savings.'}
              {rating.text === 'Moderate' && 'Consider reducing expenses to increase your savings.'}
              {rating.text === 'Over-Spending' && 'Warning! Your expenses exceed your income. Review your spending habits.'}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Expenses by Category</h3>
          {Object.keys(expensesByCategory).length > 0 ? (
            <div className="h-64 flex items-center justify-center">
              <Pie data={pieData} options={{ maintainAspectRatio: false }} />
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-400">
              No expense data available
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">6-Month Trend</h3>
          {monthlyTrends.length > 0 ? (
            <div className="h-64">
              <Bar data={barData} options={{ maintainAspectRatio: false, responsive: true }} />
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-400">
              No trend data available
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
