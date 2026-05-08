import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../lib/api';
import { PlusCircle, Trash2, IndianRupee } from 'lucide-react';

interface Income {
  id: string;
  amount: number;
  source: string;
  date: string;
}

interface IncomeManagerProps {
  onUpdate: () => void;
  selectedMonth: string;
}

export default function IncomeManager({ onUpdate, selectedMonth }: IncomeManagerProps) {
  const { user } = useAuth();
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [amount, setAmount] = useState('');
  const [source, setSource] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      fetchIncomes();
    }
  }, [user]);

  const fetchIncomes = async () => {
    if (!user) return;

    try {
      const data = await api.income.list();
      setIncomes(data || []);
    } catch (error) {
      console.error('Error fetching incomes:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);

    try {
      await api.income.create({
        amount: parseFloat(amount),
        source,
        date,
      });

      setAmount('');
      setSource('');
      setDate(new Date().toISOString().slice(0, 10));
      setShowForm(false);
      fetchIncomes();
      onUpdate();
    } catch (error) {
      console.error('Error creating income:', error);
    }

    setLoading(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this income entry?')) return;

    try {
      await api.income.delete(id);
      fetchIncomes();
      onUpdate();
    } catch (error) {
      console.error('Error deleting income:', error);
    }
  };

  const filteredIncomes = incomes.filter(income => income.date && income.date.startsWith(selectedMonth));
  const totalIncome = filteredIncomes.reduce((sum, income) => sum + Number(income.amount), 0);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Income Manager</h2>
            <p className="text-gray-600 mt-1">Track your income for {new Date(selectedMonth + '-01').toLocaleDateString('en', { month: 'long', year: 'numeric' })}</p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            <PlusCircle className="w-5 h-5" />
            <span>Add Income</span>
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="bg-emerald-50 rounded-lg p-6 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Amount
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  placeholder="1000.00"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Source
                </label>
                <input
                  type="text"
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  placeholder="Salary, Freelance, etc."
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  required
                />
              </div>
            </div>
            <div className="flex space-x-3 mt-4">
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors disabled:opacity-50"
              >
                {loading ? 'Saving...' : 'Save Income'}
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

        <div className="bg-gradient-to-r from-emerald-500 to-teal-500 rounded-lg p-6 text-white mb-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-emerald-100 text-sm mb-1">Total Income ({new Date(selectedMonth + '-01').toLocaleDateString('en', { month: 'long', year: 'numeric' })})</p>
              <p className="text-4xl font-bold">₹{totalIncome.toFixed(2)}</p>
            </div>
            <IndianRupee className="w-16 h-16 text-emerald-200 opacity-50" />
          </div>
        </div>

        <div className="space-y-3">
          {filteredIncomes.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <IndianRupee className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p>No income entries for this month.</p>
            </div>
          ) : (
            filteredIncomes.map((income) => (
              <div
                key={income.id}
                className="flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center">
                    <IndianRupee className="w-6 h-6 text-emerald-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">{income.source}</h4>
                    <p className="text-sm text-gray-500">
                      {new Date(income.date).toLocaleDateString('en', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <span className="text-lg font-bold text-emerald-600">
                    ₹{Number(income.amount).toFixed(2)}
                  </span>
                  <button
                    onClick={() => handleDelete(income.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
