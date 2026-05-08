import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { TrendingUp, AlertCircle, Loader, ShieldCheck, PieChart, Zap } from 'lucide-react';

interface ForecastData {
    predicted_amount: number;
    currency: string;
}

interface AnalysisData {
    anomalies: { reason: string; transaction: any }[];
    fixed_expenses_count: number;
    suggestions: { id: string; suggested_category: string }[];
}

interface SegmentData {
    profile: string;
}

const Analytics: React.FC = () => {
    const [forecast, setForecast] = useState<ForecastData | null>(null);
    const [analysis, setAnalysis] = useState<AnalysisData | null>(null);
    const [segment, setSegment] = useState<SegmentData | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const fetchAnalytics = async () => {
        setLoading(true);
        setError('');
        try {
            // Fetch validation & anomaly analysis (requires transaction history)
            // Ideally we pass transactions here, but the API method handles fetching them from income/expenses
            const [forecastRes, analyzeRes, segmentRes] = await Promise.all([
                api.analytics.getForecast([]), // Backend handles fetching expenses
                api.analytics.analyze([]),    // Backend handles fetching transactions
                api.analytics.segmentUser(0, 0) // Backend calculates stats
            ]);

            setForecast(forecastRes);
            setAnalysis(analyzeRes);
            setSegment(segmentRes);
        } catch (err: any) {
            setError('Failed to load advanced analytics. Please ensure the Python service is running.');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAnalytics();
    }, []);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                    <TrendingUp className="w-6 h-6 text-indigo-600" />
                    AI Financial Insights
                </h2>
                <button
                    onClick={fetchAnalytics}
                    className="text-sm text-indigo-600 hover:text-indigo-700 font-medium px-4 py-2 bg-indigo-50 rounded-lg transition-colors"
                >
                    Refresh Analysis
                </button>
            </div>

            {loading ? (
                <div className="bg-white rounded-xl shadow-sm p-12 flex flex-col items-center justify-center">
                    <Loader className="w-10 h-10 text-indigo-600 animate-spin mb-4" />
                    <p className="text-gray-600 font-medium">Crunching the numbers...</p>
                    <p className="text-sm text-gray-500">Running ML models (Regression, Clustering, Classification)</p>
                </div>
            ) : error ? (
                <div className="bg-red-50 border border-red-200 rounded-xl p-6 flex items-start gap-4">
                    <AlertCircle className="w-6 h-6 text-red-600 mt-1" />
                    <div>
                        <h3 className="font-semibold text-red-900">Analysis Failed</h3>
                        <p className="text-red-700 text-sm mt-1">{error}</p>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {/* Forecast Card */}
                    <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-indigo-500">
                        <div className="flex items-center gap-2 mb-4">
                            <Zap className="w-5 h-5 text-indigo-600" />
                            <h3 className="font-semibold text-gray-700">Next Month Forecast</h3>
                        </div>
                        {forecast && (
                            <>
                                <div className="text-3xl font-bold text-gray-900 mb-2">
                                    ₹{forecast.predicted_amount.toFixed(2)}
                                </div>
                                <p className="text-xs text-gray-500">
                                    Predicted total expenses based on your spending history.
                                </p>
                            </>
                        )}
                    </div>

                    {/* User Segment Card */}
                    <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-emerald-500">
                        <div className="flex items-center gap-2 mb-4">
                            <PieChart className="w-5 h-5 text-emerald-600" />
                            <h3 className="font-semibold text-gray-700">Financial Persona</h3>
                        </div>
                        {segment && (
                            <>
                                <div className="text-2xl font-bold text-emerald-800 mb-2">
                                    {segment.profile}
                                </div>
                                <p className="text-xs text-gray-500">
                                    Categorization is based on monthly average and savings rate.
                                </p>
                            </>
                        )}
                    </div>

                    {/* Anomalies Card */}
                    <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-amber-500">
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                                <AlertCircle className="w-5 h-5 text-amber-600" />
                                <h3 className="font-semibold text-gray-700">Anomalies Detected</h3>
                            </div>
                            <span className="bg-amber-100 text-amber-800 text-xs font-bold px-2 py-1 rounded-full">
                                {analysis?.anomalies.length || 0}
                            </span>
                        </div>
                        <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
                            {analysis?.anomalies.map((a, idx) => (
                                <div key={idx} className="text-sm bg-amber-50 p-3 rounded-lg border border-amber-100 text-amber-900 group transition-all hover:bg-amber-100">
                                    <div className="flex items-start justify-between">
                                        <span className="font-bold block text-sm mb-1">{a.reason}</span>
                                        {a.reason.includes('Spike') && <Zap className="w-3 h-3 text-amber-600 animate-pulse" />}
                                    </div>
                                    <div className="flex items-center justify-between text-xs text-amber-700">
                                        <span>Amount: ₹{Number(a.transaction?.amount).toLocaleString()} ({a.transaction?.note || 'No description'})</span>
                                        <span className="text-amber-500 font-medium">
                                            {a.transaction?.date ? new Date(a.transaction.date).toLocaleDateString('en', { month: 'short', day: 'numeric' }) : ''}
                                        </span>
                                    </div>
                                </div>
                            ))}
                            {(!analysis || analysis.anomalies.length === 0) && (
                                <div className="text-center py-6">
                                    <ShieldCheck className="w-12 h-12 text-emerald-100 mx-auto mb-2" />
                                    <p className="text-sm text-gray-400 italic">No unusual activity detected in recent transactions.</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Insights Summary */}
                    <div className="bg-white rounded-xl shadow-sm p-6 md:col-span-2 lg:col-span-3">
                        <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <ShieldCheck className="w-5 h-5 text-blue-600" />
                            Rule-Based Validation & Insights
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                            <div className="p-4 bg-gray-50 rounded-lg">
                                <span className="text-gray-500 block mb-1">Fixed/Recurring Expenses</span>
                                <span className="text-xl font-bold text-gray-900">
                                    {analysis?.fixed_expenses_count || 0}
                                </span>
                                <p className="text-xs text-gray-400 mt-1">Transactions identified as frequent (e.g. rent, bills)</p>
                            </div>
                            <div className="p-4 bg-gray-50 rounded-lg">
                                <span className="text-gray-500 block mb-1">Smart Categorization Suggestions</span>
                                <span className="text-xl font-bold text-gray-900">
                                    {analysis?.suggestions.length || 0}
                                </span>
                                <p className="text-xs text-gray-400 mt-1">Classification suggestions for uncategorized items.</p>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Analytics;
