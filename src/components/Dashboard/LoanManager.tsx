import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../lib/api';
import { PlusCircle, Trash2, CreditCard, Calculator, CheckCircle } from 'lucide-react';

interface Loan {
  id: string;
  _id?: string;
  loan_name: string;
  total_amount: number;
  interest_rate: number;
  emi_amount: number;
  remaining_amount: number;
  due_date: number;
  start_date: string;
  end_date: string;
  status: string;
}

interface LoanManagerProps {
  onUpdate: () => void;
  currentBalance: number;
}

export default function LoanManager({ onUpdate, currentBalance }: LoanManagerProps) {
  const { user } = useAuth();
  const [loans, setLoans] = useState<Loan[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loanName, setLoanName] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [interestRate, setInterestRate] = useState('');
  const [durationMonths, setDurationMonths] = useState('');
  const [dueDate, setDueDate] = useState('1');
  const [calculatedEMI, setCalculatedEMI] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      fetchLoans();
    }
  }, [user]);

  useEffect(() => {
    if (totalAmount && interestRate && durationMonths) {
      calculateEMI();
    }
  }, [totalAmount, interestRate, durationMonths]);

  const calculateEMI = () => {
    const P = parseFloat(totalAmount);
    const r = parseFloat(interestRate) / 12 / 100;
    const n = parseFloat(durationMonths);

    if (P > 0 && r > 0 && n > 0) {
      const emi = (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
      setCalculatedEMI(emi);
    } else {
      setCalculatedEMI(0);
    }
  };

  const fetchLoans = async () => {
    if (!user) return;

    try {
      const data = await api.loans.list();
      setLoans(data || []);
    } catch (error) {
      console.error('Error fetching loans:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);

    try {
      await api.loans.create({
        loan_name: loanName,
        total_amount: parseFloat(totalAmount),
        interest_rate: parseFloat(interestRate),
        emi_amount: calculatedEMI,
        duration_months: parseInt(durationMonths),
        due_date: parseInt(dueDate),
      });

      setLoanName('');
      setTotalAmount('');
      setInterestRate('');
      setDurationMonths('');
      setDueDate('1');
      setCalculatedEMI(0);
      setShowForm(false);
      fetchLoans();
      onUpdate();
    } catch (error) {
      console.error('Error creating loan:', error);
    }

    setLoading(false);
  };

  const handleDelete = async (loan: Loan) => {
    if (!confirm('Are you sure you want to delete this loan?')) return;

    const loanId = loan._id || loan.id;

    if (!loanId) {
      alert("Error: Loan ID is missing. Cannot delete loan.");
      return;
    }

    try {
      await api.loans.delete(loanId);
      fetchLoans();
      onUpdate();
    } catch (error) {
      console.error('Error deleting loan:', error);
    }
  };

  const handlePayEMI = async (loan: Loan) => {
    if (Number(loan.emi_amount) > currentBalance) {
      alert(`Insufficient funds! Your current balance is ₹${currentBalance.toFixed(2)}, but EMI is ₹${Number(loan.emi_amount).toFixed(2)}.`);
      return;
    }

    const newRemaining = Number(loan.remaining_amount) - Number(loan.emi_amount);
    const newStatus = newRemaining <= 0 ? 'closed' : 'active';

    // Use _id if available, otherwise id. MongoDB returns _id.
    const loanId = loan._id || loan.id;

    if (!loanId) {
      alert("Error: Loan ID is missing. Cannot process payment.");
      return;
    }

    try {
      // 1. Update Loan Balance
      await api.loans.update(loanId, {
        remaining_amount: Math.max(0, newRemaining),
        status: newStatus,
      });

      // 2. Record as Expense
      await api.expenses.create({
        amount: Number(loan.emi_amount),
        category: 'EMI',
        date: new Date().toISOString().slice(0, 10), // Today
        note: `EMI Payment for ${loan.loan_name}`,
      });

      fetchLoans();
      onUpdate();
    } catch (error: any) {
      console.error('Error paying EMI:', error);
      alert(`Failed to process EMI payment: ${error.message || 'Unknown error'}`);
    }
  };

  const totalLoanAmount = loans.reduce((sum, loan) => sum + Number(loan.remaining_amount), 0);
  const totalEMI = loans.filter(l => l.status === 'active').reduce((sum, loan) => sum + Number(loan.emi_amount), 0);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Loan & EMI Manager</h2>
            <p className="text-gray-600 mt-1">Track your loans and monthly payments</p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            <PlusCircle className="w-5 h-5" />
            <span>Add Loan</span>
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="bg-blue-50 rounded-lg p-6 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Loan Name
                </label>
                <input
                  type="text"
                  value={loanName}
                  onChange={(e) => setLoanName(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Home Loan, Car Loan, etc."
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Total Amount
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={totalAmount}
                  onChange={(e) => setTotalAmount(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="50000.00"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Interest Rate (% per year)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={interestRate}
                  onChange={(e) => setInterestRate(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="8.5"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Duration (months)
                </label>
                <input
                  type="number"
                  value={durationMonths}
                  onChange={(e) => setDurationMonths(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="60"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  EMI Due Date (day of month)
                </label>
                <select
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  {Array.from({ length: 28 }, (_, i) => i + 1).map((day) => (
                    <option key={day} value={day}>{day}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <div className="w-full p-4 bg-green-50 rounded-lg border border-green-200">
                  <p className="text-sm text-gray-600 mb-1">Monthly EMI</p>
                  <p className="text-2xl font-bold text-green-600">
                    ₹{calculatedEMI.toFixed(2)}
                  </p>
                </div>
              </div>
            </div>
            <div className="flex space-x-3 mt-4">
              <button
                type="submit"
                disabled={loading || calculatedEMI === 0}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50"
              >
                {loading ? 'Saving...' : 'Save Loan'}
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg p-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm mb-1">Total Remaining Debt</p>
                <p className="text-4xl font-bold">₹{totalLoanAmount.toFixed(2)}</p>
              </div>
              <CreditCard className="w-16 h-16 text-blue-200 opacity-50" />
            </div>
          </div>

          <div className="bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg p-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-100 text-sm mb-1">Total Monthly EMI</p>
                <p className="text-4xl font-bold">₹{totalEMI.toFixed(2)}</p>
              </div>
              <Calculator className="w-16 h-16 text-purple-200 opacity-50" />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {loans.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <CreditCard className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p>No loans added yet. Start tracking your loans!</p>
            </div>
          ) : (
            loans.map((loan) => {
              const progress = ((Number(loan.total_amount) - Number(loan.remaining_amount)) / Number(loan.total_amount)) * 100;
              return (
                <div
                  key={loan.id}
                  className={`p-6 rounded-lg border-2 ${loan.status === 'closed'
                    ? 'bg-green-50 border-green-200'
                    : 'bg-white border-gray-200'
                    }`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <h3 className="text-xl font-bold text-gray-900">{loan.loan_name}</h3>
                        {loan.status === 'closed' && (
                          <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-medium rounded-full flex items-center">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Paid Off
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500">
                        EMI Due: {loan.due_date} of every month
                      </p>
                    </div>
                    {loan.status === 'active' && (
                      <button
                        onClick={() => handleDelete(loan)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Total Amount</p>
                      <p className="text-lg font-semibold text-gray-900">
                        ₹{Number(loan.total_amount).toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Remaining</p>
                      <p className="text-lg font-semibold text-blue-600">
                        ₹{Number(loan.remaining_amount).toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Monthly EMI</p>
                      <p className="text-lg font-semibold text-red-600">
                        ₹{Number(loan.emi_amount).toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Interest Rate</p>
                      <p className="text-lg font-semibold text-gray-900">
                        {Number(loan.interest_rate).toFixed(2)}%
                      </p>
                    </div>
                  </div>

                  <div className="mb-4">
                    <div className="flex justify-between text-sm text-gray-600 mb-2">
                      <span>Repayment Progress</span>
                      <span>{progress.toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div
                        className="bg-gradient-to-r from-blue-500 to-green-500 h-3 rounded-full transition-all"
                        style={{ width: `${progress}%` }}
                      ></div>
                    </div>
                  </div>

                  {loan.status === 'active' && (
                    <button
                      onClick={() => handlePayEMI(loan)}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-lg transition-colors font-medium"
                    >
                      Pay EMI (₹{Number(loan.emi_amount).toFixed(2)})
                    </button>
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
