import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../lib/api';
import { Download, FileText, Calendar } from 'lucide-react';

interface ReportsProps {
  stats: {
    totalIncome: number;
    totalExpenses: number;
    totalEMI: number;
    savings: number;
  };
}

export default function Reports({ stats }: ReportsProps) {
  const { user } = useAuth();
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [reportData, setReportData] = useState<{
    income: any[];
    expenses: any[];
    loans: any[];
    goals: any[];
  }>({
    income: [],
    expenses: [],
    loans: [],
    goals: [],
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user && selectedMonth) {
      fetchReportData();
    }
  }, [user, selectedMonth]);

  const fetchReportData = async () => {
    if (!user) return;

    setLoading(true);

    const monthStart = `${selectedMonth}-01`;
    const monthEnd = `${selectedMonth}-31`;

    const [incomeList, expensesList, loansList, goalsList] = await Promise.all([
      api.income.list(),
      api.expenses.list(),
      api.loans.list(),
      api.goals.list(),
    ]);

    const filteredIncome = (incomeList as any[])
      .filter(item => item.date >= monthStart && item.date <= monthEnd)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const filteredExpenses = (expensesList as any[])
      .filter(item => item.date >= monthStart && item.date <= monthEnd)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    setReportData({
      income: filteredIncome,
      expenses: filteredExpenses,
      loans: loansList,
      goals: goalsList,
    });

    setLoading(false);
  };

  const calculateMonthlyStats = () => {
    const totalIncome = reportData.income.reduce((sum, item) => sum + Number(item.amount), 0);
    const totalExpenses = reportData.expenses.reduce((sum, item) => sum + Number(item.amount), 0);

    const totalEMI = reportData.loans
      .filter(l => l.status === 'active')
      .reduce((sum, item) => sum + Number(item.emi_amount), 0);

    // Identify paid loans to avoid double counting (Expense + Pending EMI deduction)
    const paidLoanIds = new Set<string>();
    // reportData.expenses is already filtered for the current month, so we just check for EMI category
    reportData.expenses.forEach(expense => {
      if (expense.category === 'EMI') {
        // Match by Name OR check if it was created via the "Pay EMI" button (which uses a specific note format)
        // If user manually added it, they might just say "Home Loan EMI"
        const loan = reportData.loans.find(l =>
          expense.note?.toLowerCase().includes(l.loan_name.toLowerCase()) ||
          expense.note?.toLowerCase().includes('emi') // Fallback: if checking monthly report and there's an EMI expense, maybe just count it if amount matches? risky.
        );

        // Safer: Only match if Loan Name is found. 
        // We added toLowerCase() to be slightly more robust.
        const matchedLoan = reportData.loans.find(l =>
          expense.note?.toLowerCase().includes(l.loan_name.toLowerCase())
        );

        if (matchedLoan) {
          if (matchedLoan.id) paidLoanIds.add(matchedLoan.id);
          if (matchedLoan._id) paidLoanIds.add(matchedLoan._id);
        }
      }
    });

    const pendingEMI = reportData.loans
      .filter(l => l.status === 'active' && !paidLoanIds.has(l.id) && !paidLoanIds.has(l._id))
      .reduce((sum, item) => sum + Number(item.emi_amount), 0);

    // Smart Balance: Income - Actual Expenses - Pending Obligations
    const savings = Math.round((totalIncome - totalExpenses - pendingEMI) * 100) / 100;

    return {
      totalIncome: Math.round(totalIncome * 100) / 100,
      totalExpenses: Math.round(totalExpenses * 100) / 100,
      totalEMI: Math.round(totalEMI * 100) / 100,
      savings
    };
  };

  const handleDownloadReport = () => {
    window.print();
  };

  const monthlyStats = calculateMonthlyStats();

  const expensesByCategory = reportData.expenses.reduce((acc, expense) => {
    acc[expense.category] = (acc[expense.category] || 0) + Number(expense.amount);
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="space-y-6">
      {/* Action Bar - Hidden in Print */}
      <div className="bg-white rounded-xl shadow-sm p-6 print:hidden">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-primary-50 rounded-lg">
              <FileText className="w-8 h-8 text-primary-600" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Financial Reports</h2>
              <p className="text-gray-600 mt-1">Generate and download monthly statements</p>
            </div>
          </div>
          <button
            onClick={handleDownloadReport}
            className="flex items-center space-x-2 bg-primary-600 hover:bg-primary-700 text-white px-6 py-2.5 rounded-lg transition-all shadow-sm hover:shadow-md font-medium"
          >
            <Download className="w-5 h-5" />
            <span>Download Report</span>
          </button>
        </div>

        <div className="mt-8 border-t pt-6">
          <label className="block text-sm font-semibold text-gray-700 mb-3">
            Select Statement Period
          </label>
          <div className="flex items-center space-x-3">
            <div className="relative flex-1 max-w-xs">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                max={new Date().toISOString().slice(0, 7)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all"
              />
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center h-96 bg-white rounded-xl shadow-sm">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mb-4"></div>
          <p className="text-gray-500 font-medium">Preparing your report...</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm p-8 print:p-0 print:shadow-none min-h-[1056px] print:min-h-0">
          {/* Print Header - Visible only in Print */}
          <div className="hidden print:flex justify-between items-start border-b-4 border-primary-600 pb-6 mb-8">
            <div>
              <h1 className="text-3xl font-black text-primary-900 tracking-tight">FINANCE TRACKER</h1>
              <p className="text-sm text-gray-500 font-bold uppercase tracking-widest mt-1">Official Financial Statement</p>
            </div>
            <div className="text-right">
              <p className="text-lg font-bold text-gray-900">
                {new Date(selectedMonth + '-01').toLocaleDateString('en', {
                  year: 'numeric',
                  month: 'long',
                })}
              </p>
              <p className="text-xs text-gray-500 mt-1">Generated: {new Date().toLocaleDateString('en-IN', { dateStyle: 'long' })}</p>
            </div>
          </div>

          {/* Report Content */}
          <div className="space-y-10">
            {/* Screen View Header */}
            <div className="print:hidden border-b border-gray-100 pb-6">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                Monthly Performance Report
              </h1>
              <p className="text-lg text-gray-600">
                Analysis for {new Date(selectedMonth + '-01').toLocaleDateString('en', {
                  year: 'numeric',
                  month: 'long',
                })}
              </p>
            </div>

            {/* Summary Grid */}
            <section>
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center print:text-xl">
                <span className="w-1.5 h-6 bg-primary-600 rounded-full mr-3 print:hidden"></span>
                Financial Overview
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 print:gap-0 print:border print:border-gray-200">
                <div className="bg-emerald-50 p-6 rounded-xl print:bg-white print:border-r print:border-b print:rounded-none">
                  <p className="text-sm font-semibold text-emerald-700 mb-2 uppercase tracking-wider">Total Income</p>
                  <p className="text-3xl font-bold text-emerald-600">
                    ₹{monthlyStats.totalIncome.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </p>
                </div>
                <div className="bg-red-50 p-6 rounded-xl print:bg-white print:border-r print:border-b print:rounded-none">
                  <p className="text-sm font-semibold text-red-700 mb-2 uppercase tracking-wider">Total Expenses</p>
                  <p className="text-3xl font-bold text-red-600">
                    ₹{monthlyStats.totalExpenses.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </p>
                </div>
                <div className="bg-indigo-50 p-6 rounded-xl print:bg-white print:border-r print:border-b print:rounded-none">
                  <p className="text-sm font-semibold text-indigo-700 mb-2 uppercase tracking-wider">Total EMI</p>
                  <p className="text-3xl font-bold text-indigo-600">
                    ₹{monthlyStats.totalEMI.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </p>
                </div>
                <div className="bg-gray-50 p-6 rounded-xl print:bg-white print:border-b print:rounded-none">
                  <p className="text-sm font-semibold text-gray-700 mb-2 uppercase tracking-wider">Net Balance</p>
                  <p className={`text-3xl font-bold ${monthlyStats.savings >= 0 ? 'text-green-600' : 'text-orange-600'}`}>
                    ₹{monthlyStats.savings.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </p>
                </div>
              </div>
            </section>

            {/* Income Details */}
            <section className="print:break-inside-avoid">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center print:text-xl">
                <span className="w-1.5 h-6 bg-emerald-500 rounded-full mr-3 print:hidden"></span>
                Inflow Breakdown
              </h3>
              {reportData.income.length === 0 ? (
                <div className="bg-gray-50 p-8 rounded-xl text-center border-2 border-dashed border-gray-200">
                  <p className="text-gray-500 italic">No income records found for this period</p>
                </div>
              ) : (
                <div className="overflow-hidden border border-gray-200 rounded-xl print:rounded-none">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-200 print:bg-gray-100">
                        <th className="px-6 py-4 text-sm font-bold text-gray-700 uppercase tracking-wider">Date</th>
                        <th className="px-6 py-4 text-sm font-bold text-gray-700 uppercase tracking-wider">Source</th>
                        <th className="px-6 py-4 text-sm font-bold text-gray-700 uppercase tracking-wider text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {reportData.income.map((item) => (
                        <tr key={item.id} className="hover:bg-gray-50 transition-colors print:bg-white">
                          <td className="px-6 py-4 text-gray-600 font-medium">
                            {new Date(item.date).toLocaleDateString('en-IN')}
                          </td>
                          <td className="px-6 py-4 text-gray-900 font-semibold">{item.source}</td>
                          <td className="px-6 py-4 text-right font-bold text-emerald-600">
                            ₹{Number(item.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-emerald-50/50 font-bold print:bg-gray-100">
                        <td colSpan={2} className="px-6 py-4 text-gray-900">Total Monthly Income</td>
                        <td className="px-6 py-4 text-right text-emerald-600 text-lg">
                          ₹{monthlyStats.totalIncome.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Expense Details */}
            <section className="print:break-before-page pt-4 print:pt-0">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center print:text-xl">
                <span className="w-1.5 h-6 bg-red-500 rounded-full mr-3 print:hidden"></span>
                Expense Analysis
              </h3>
              {reportData.expenses.length === 0 ? (
                <div className="bg-gray-50 p-8 rounded-xl text-center border-2 border-dashed border-gray-200">
                  <p className="text-gray-500 italic">No expense records found for this period</p>
                </div>
              ) : (
                <div className="space-y-8">
                  <div className="overflow-hidden border border-gray-200 rounded-xl print:rounded-none">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-200 print:bg-gray-100">
                          <th className="px-6 py-4 text-sm font-bold text-gray-700 uppercase tracking-wider">Date</th>
                          <th className="px-6 py-4 text-sm font-bold text-gray-700 uppercase tracking-wider">Category</th>
                          <th className="px-6 py-4 text-sm font-bold text-gray-700 uppercase tracking-wider">Note</th>
                          <th className="px-6 py-4 text-sm font-bold text-gray-700 uppercase tracking-wider text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {reportData.expenses.map((item) => (
                          <tr key={item.id} className="hover:bg-gray-50 transition-colors print:bg-white">
                            <td className="px-6 py-4 text-gray-600 font-medium">
                              {new Date(item.date).toLocaleDateString('en-IN')}
                            </td>
                            <td className="px-6 py-4">
                              <span className="px-2.5 py-1 rounded-md bg-gray-100 text-gray-700 text-xs font-bold print:bg-white print:border print:border-gray-200">
                                {item.category}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-gray-500 italic max-w-xs truncate">{item.note || '-'}</td>
                            <td className="px-6 py-4 text-right font-bold text-red-600">
                              ₹{Number(item.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </td>
                          </tr>
                        ))}
                        <tr className="bg-red-50/50 font-bold print:bg-gray-100">
                          <td colSpan={3} className="px-6 py-4 text-gray-900">Total Monthly Expenditure</td>
                          <td className="px-6 py-4 text-right text-red-600 text-lg">
                            ₹{monthlyStats.totalExpenses.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <div>
                    <h4 className="text-md font-bold text-gray-700 mb-4 uppercase tracking-widest">Spending by Category</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 print:gap-3">
                      {Object.entries(expensesByCategory).map(([category, amount]) => (
                        <div key={category} className="bg-white border border-gray-100 p-4 rounded-xl shadow-sm hover:shadow-md transition-all print:border-gray-200 print:shadow-none print:rounded-none">
                          <p className="text-xs font-bold text-gray-400 uppercase mb-1">{category}</p>
                          <p className="text-xl font-black text-gray-900">
                            ₹{(amount as number).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </p>
                          <div className="mt-2 h-1 w-full bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-red-400 rounded-full"
                              style={{ width: `${Math.min(100, (amount as number / monthlyStats.totalExpenses) * 100)}%` }}
                            ></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* Loans & Goals */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 print:block print:space-y-10">
              <section className="print:break-inside-avoid">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center print:text-xl">
                  <span className="w-1.5 h-6 bg-indigo-500 rounded-full mr-3 print:hidden"></span>
                  Liabilities & EMIs
                </h3>
                {reportData.loans.filter(l => l.status === 'active').length === 0 ? (
                  <p className="text-gray-400 italic bg-gray-50 p-4 rounded-lg">No active liabilities found</p>
                ) : (
                  <div className="space-y-4">
                    {reportData.loans.filter(l => l.status === 'active').map((loan) => (
                      <div key={loan.id} className="p-4 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all print:rounded-none">
                        <div className="flex justify-between items-center mb-3">
                          <h4 className="font-bold text-gray-900">{loan.loan_name}</h4>
                          <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded print:border print:border-indigo-100">
                            EMI: ₹{Number(loan.emi_amount).toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div className="flex justify-between text-xs text-gray-500">
                          <span>Progress: {(((Number(loan.total_amount) - Number(loan.remaining_amount)) / Number(loan.total_amount)) * 100).toFixed(0)}%</span>
                          <span>Remaining: ₹{Number(loan.remaining_amount).toLocaleString('en-IN')}</span>
                        </div>
                        <div className="mt-2 h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-indigo-600"
                            style={{ width: `${((Number(loan.total_amount) - Number(loan.remaining_amount)) / Number(loan.total_amount)) * 100}%` }}
                          ></div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="print:break-inside-avoid">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center print:text-xl">
                  <span className="w-1.5 h-6 bg-amber-500 rounded-full mr-3 print:hidden"></span>
                  Financial Goals
                </h3>
                {reportData.goals.length === 0 ? (
                  <p className="text-gray-400 italic bg-gray-50 p-4 rounded-lg">No active goals registered</p>
                ) : (
                  <div className="space-y-4">
                    {reportData.goals.slice(0, 3).map((goal) => {
                      const progress = (Number(goal.saved_amount) / Number(goal.goal_amount)) * 100;
                      return (
                        <div key={goal.id} className="p-4 border border-gray-200 rounded-xl hover:bg-gray-50 transition-all print:rounded-none">
                          <div className="flex justify-between items-start mb-2">
                            <h4 className="font-bold text-gray-900">{goal.goal_title}</h4>
                            <span className={`text-[10px] font-black uppercase tracking-tighter px-1.5 py-0.5 rounded ₹{
                              goal.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                            }`}>
                              {goal.status}
                            </span>
                          </div>
                          <div className="flex justify-between text-[11px] mb-1.5">
                            <span className="text-gray-500">Goal: ₹{Number(goal.goal_amount).toLocaleString('en-IN')}</span>
                            <span className="font-bold text-emerald-600">{progress.toFixed(0)}%</span>
                          </div>
                          <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden shadow-inner">
                            <div
                              className={`h-full transition-all duration-1000 ${goal.status === 'completed' ? 'bg-emerald-500' : 'bg-amber-500'}`}
                              style={{ width: `${Math.min(100, progress)}%` }}
                            ></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>

            {/* Print Footer */}
            <div className="border-t-2 border-gray-100 pt-8 mt-12 text-center print:border-gray-200">
              <p className="text-sm font-medium text-gray-500 italic">
                This document is an automatically generated financial statement.
              </p>
              <p className="text-xs text-gray-400 mt-2">
                © {new Date().getFullYear()} FinanceTracker Analytics Engine. All rights reserved.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
