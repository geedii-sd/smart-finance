import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../lib/api';
import { PlusCircle, Trash2, Target, TrendingUp, CheckCircle } from 'lucide-react';

interface Goal {
  _id?: string;
  id?: string;
  goal_title: string;
  goal_amount: number;
  saved_amount: number;
  target_date: string;
  status: string;
  created_at: string;
}

interface GoalPlannerProps {
  currentBalance: number;
}

export default function GoalPlanner({ currentBalance }: GoalPlannerProps) {
  const { user } = useAuth();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalAmount, setGoalAmount] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      fetchGoals();
    }
  }, [user]);

  const fetchGoals = async () => {
    if (!user) return;

    try {
      const data = await api.goals.list();
      setGoals(data || []);
    } catch (error) {
      console.error('Error fetching goals:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);

    try {
      await api.goals.create({
        goal_title: goalTitle,
        goal_amount: parseFloat(goalAmount),
        target_date: targetDate,
      });

      setGoalTitle('');
      setGoalAmount('');
      setTargetDate('');
      setShowForm(false);
      fetchGoals();
    } catch (error) {
      console.error('Error creating goal:', error);
    }

    setLoading(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this goal?')) return;

    try {
      await api.goals.delete(id);
      fetchGoals();
    } catch (error) {
      console.error('Error deleting goal:', error);
    }
  };

  const handleAddSavings = async (goal: Goal) => {
    const amount = prompt('Enter amount to add to this goal:');
    if (!amount || isNaN(parseFloat(amount))) return;

    if (parseFloat(amount) > currentBalance) {
      alert(`Insufficient funds! Your current balance is ₹${currentBalance.toFixed(2)}.`);
      return;
    }

    const newSavedAmount = Number(goal.saved_amount) + parseFloat(amount);
    const newStatus = newSavedAmount >= Number(goal.goal_amount) ? 'completed' : 'active';

    try {
      // Use _id if available, otherwise id
      const goalId = goal._id || goal.id;
      if (!goalId) {
        alert('Error: Goal ID missing.');
        return;
      }

      await api.goals.update(goalId, {
        saved_amount: Math.min(newSavedAmount, Number(goal.goal_amount)),
        status: newStatus,
      });

      // Record as Expense (Transfer to Savings)
      await api.expenses.create({
        amount: parseFloat(amount),
        category: 'Savings',
        date: new Date().toISOString().slice(0, 10),
        note: `Transfer to Goal: ${goal.goal_title}`,
      });

      fetchGoals();
    } catch (error) {
      console.error('Error updating savings:', error);
    }
  };

  const calculateMonthlyRequired = (goal: Goal) => {
    const remaining = Number(goal.goal_amount) - Number(goal.saved_amount);
    const today = new Date();
    const target = new Date(goal.target_date);
    const monthsRemaining = Math.max(
      1,
      Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24 * 30))
    );
    return remaining / monthsRemaining;
  };

  const getDaysRemaining = (targetDate: string) => {
    const today = new Date();
    const target = new Date(targetDate);
    const diff = target.getTime() - today.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Savings Goal Planner</h2>
            <p className="text-gray-600 mt-1">Set and track your financial goals</p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center space-x-2 bg-yellow-600 hover:bg-yellow-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            <PlusCircle className="w-5 h-5" />
            <span>New Goal</span>
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="bg-yellow-50 rounded-lg p-6 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Goal Title
                </label>
                <input
                  type="text"
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                  placeholder="Buy a car, Emergency fund, etc."
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Target Amount
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={goalAmount}
                  onChange={(e) => setGoalAmount(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                  placeholder="10000.00"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Target Date
                </label>
                <input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  min={new Date().toISOString().slice(0, 10)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                  required
                />
              </div>
            </div>
            <div className="flex space-x-3 mt-4">
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition-colors disabled:opacity-50"
              >
                {loading ? 'Saving...' : 'Create Goal'}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-6 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 gap-6">
          {goals.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <Target className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p>No savings goals yet. Create your first goal!</p>
            </div>
          ) : (
            goals.map((goal) => {
              const progress = (Number(goal.saved_amount) / Number(goal.goal_amount)) * 100;
              const monthlyRequired = calculateMonthlyRequired(goal);
              const daysRemaining = getDaysRemaining(goal.target_date);
              const isOverdue = daysRemaining < 0;
              const isCompleted = goal.status === 'completed';

              return (
                <div
                  key={goal._id || goal.id}
                  className={`p-6 rounded-lg border-2 ${isCompleted
                    ? 'bg-green-50 border-green-200'
                    : isOverdue
                      ? 'bg-red-50 border-red-200'
                      : 'bg-white border-gray-200'
                    }`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <Target className={`w-6 h-6 ${isCompleted ? 'text-green-600' : 'text-yellow-600'}`} />
                        <h3 className="text-xl font-bold text-gray-900">{goal.goal_title}</h3>
                        {isCompleted && (
                          <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-medium rounded-full flex items-center">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Achieved
                          </span>
                        )}
                        {isOverdue && !isCompleted && (
                          <span className="px-2 py-1 bg-red-100 text-red-700 text-xs font-medium rounded-full">
                            Overdue
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500">
                        Target: {new Date(goal.target_date).toLocaleDateString('en', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                        {!isCompleted && (
                          <span className="ml-2">
                            ({isOverdue ? 'Overdue by' : ''} {Math.abs(daysRemaining)} days{isOverdue ? '' : ' remaining'})
                          </span>
                        )}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDelete(goal._id || goal.id || '')}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Target Amount</p>
                      <p className="text-lg font-semibold text-gray-900">
                        ₹{Number(goal.goal_amount).toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Saved Amount</p>
                      <p className="text-lg font-semibold text-green-600">
                        ₹{Number(goal.saved_amount).toFixed(2)}
                      </p>
                    </div>
                    {!isCompleted && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Save Monthly</p>
                        <p className="text-lg font-semibold text-blue-600">
                          ₹{monthlyRequired.toFixed(2)}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="mb-4">
                    <div className="flex justify-between text-sm text-gray-600 mb-2">
                      <span>Progress</span>
                      <span>{progress.toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-4">
                      <div
                        className={`h-4 rounded-full transition-all ${isCompleted
                          ? 'bg-gradient-to-r from-green-500 to-emerald-500'
                          : 'bg-gradient-to-r from-yellow-500 to-orange-500'
                          }`}
                        style={{ width: `${Math.min(progress, 100)}%` }}
                      ></div>
                    </div>
                  </div>

                  {!isCompleted && (
                    <div className="flex space-x-3">
                      <button
                        onClick={() => handleAddSavings(goal)}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-lg transition-colors font-medium flex items-center justify-center space-x-2"
                      >
                        <TrendingUp className="w-4 h-4" />
                        <span>Add Savings</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
