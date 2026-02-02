import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Wallet,
  TrendingUp,
  CreditCard,
  Target,
  Bell,
  BarChart3,
  Menu,
  X,
  Send,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import { api } from '../lib/api';

export default function LandingPage() {
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [feedbackStatus, setFeedbackStatus] = useState<{ type: 'success' | 'error' | null; message: string }>({
    type: null,
    message: '',
  });


  const featuresRef = useRef<HTMLElement>(null);
  const feedbackRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('animate-reveal');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );

    if (featuresRef.current) observer.observe(featuresRef.current);
    if (feedbackRef.current) observer.observe(feedbackRef.current);

    return () => observer.disconnect();
  }, []);

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedbackStatus({ type: null, message: '' });

    try {
      await api.feedback.submit(formData);

      setFeedbackStatus({
        type: 'success',
        message: 'Thank you for your feedback! We will get back to you soon.',
      });
      setFormData({ name: '', email: '', message: '' });
      setTimeout(() => setFeedbackStatus({ type: null, message: '' }), 5000);
    } catch (error: any) {
      setFeedbackStatus({
        type: 'error',
        message: error.message || 'An error occurred. Please try again later.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const features = [
    {
      icon: Wallet,
      title: 'Income Tracking',
      description: 'Track income from multiple sources with detailed records and history.',
    },
    {
      icon: TrendingUp,
      title: 'Expense Management',
      description: 'Categorize and monitor expenses across 9 different categories.',
    },
    {
      icon: CreditCard,
      title: 'EMI Calculator',
      description: 'Calculate and track loan EMIs with automatic payment reminders.',
    },
    {
      icon: Target,
      title: 'Savings Goals',
      description: 'Set financial goals and track your progress towards them.',
    },
    {
      icon: Bell,
      title: 'Smart Alerts',
      description: 'Get notified about upcoming EMI payments and spending warnings.',
    },
    {
      icon: BarChart3,
      title: 'Financial Reports',
      description: 'Generate comprehensive monthly reports and downloadable PDFs.',
    },
  ];

  return (
    <div className="min-h-screen bg-white">
      <nav className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary-600 rounded-lg flex items-center justify-center">
                <Wallet className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold text-gray-900">FinanceTracker</span>
            </div>

            <div className="hidden md:flex items-center space-x-8">
              <a href="#features" className="text-gray-700 hover:text-primary-600 transition-colors">
                Features
              </a>
              <a href="#feedback" className="text-gray-700 hover:text-primary-600 transition-colors">
                Contact
              </a>
              <button
                onClick={() => navigate('/login')}
                className="px-4 py-2 text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
              >
                Login
              </button>
              <button
                onClick={() => navigate('/signup')}
                className="px-6 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors font-medium"
              >
                Get Started
              </button>
            </div>

            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="md:hidden p-2 text-gray-700 hover:bg-gray-100 rounded-lg"
            >
              {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

          {isMenuOpen && (
            <div className="md:hidden pb-4 space-y-3">
              <a href="#features" className="block px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg">
                Features
              </a>
              <a href="#feedback" className="block px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg">
                Contact
              </a>
              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  onClick={() => navigate('/login')}
                  className="px-4 py-2 text-primary-600 hover:bg-primary-50 rounded-lg transition-colors border border-primary-600"
                >
                  Login
                </button>
                <button
                  onClick={() => navigate('/signup')}
                  className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors font-medium"
                >
                  Get Started
                </button>
              </div>
            </div>
          )}
        </div>
      </nav>

      <section className="relative min-h-screen flex items-center overflow-hidden">
        {/* Background Image */}
        <div
          className="absolute inset-0 z-0"
          style={{
            backgroundImage: 'url("https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?q=80&w=2670&auto=format&fit=crop")',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        {/* Light Overlay to ensure text readability */}
        <div className="absolute inset-0 bg-white/20 z-10" />

        {/* Content */}
        <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full py-20">
          <div className="max-w-4xl mx-auto text-center animate-reveal">
            <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6 leading-tight">
              Take Control of Your{' '}
              <span className="bg-gradient-to-r from-primary-600 to-secondary-600 bg-clip-text text-transparent">
                Financial Future
              </span>
            </h1>
            <p className="text-xl text-gray-700 mb-8 max-w-2xl mx-auto font-medium">
              Smart expense tracking, loan management, and savings planning all in one place. Perfect for families managing debt and building wealth.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={() => navigate('/login')}
                className="px-8 py-4 bg-white border-2 border-primary-600 text-primary-600 rounded-lg font-semibold hover:bg-primary-50 transition-all hover:scale-105 shadow-md hover:shadow-lg"
              >
                Sign In
              </button>
              <button
                onClick={() => navigate('/signup')}
                className="px-8 py-4 bg-gradient-to-r from-primary-600 to-secondary-600 text-white rounded-lg font-semibold hover:shadow-xl transition-all hover:scale-105"
              >
                Start Free Today
              </button>
            </div>
          </div>
        </div>
      </section>

      <section id="features" ref={featuresRef} className="py-24 px-4 bg-white opacity-0">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Powerful Features</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">Everything you need to manage your finances effectively</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div
                  key={index}
                  className="p-8 bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 ease-in-out group"
                >
                  <div className="w-14 h-14 bg-primary-50 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-primary-600 transition-colors duration-300">
                    <Icon className="w-7 h-7 text-primary-600 group-hover:text-white transition-colors duration-300" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-3 group-hover:text-primary-700 transition-colors">{feature.title}</h3>
                  <p className="text-gray-600 leading-relaxed group-hover:text-gray-700">{feature.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-24 px-4 bg-gradient-to-b from-gray-50 to-white overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col items-center gap-16">

            {/* IMAGES ROW */}
            <div className="flex flex-col md:flex-row gap-8 w-full justify-center items-center">
              {/* Image 1 */}
              <div className="relative group w-full md:w-5/12 max-w-lg">
                <div className="absolute -inset-1 bg-gradient-to-r from-primary-600 to-secondary-600 rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-1000"></div>
                <div className="relative rounded-2xl overflow-hidden shadow-2xl bg-white">
                  <img src="/expense_viz_inr.png" alt="Expense Visualization" className="w-full" />
                </div>
              </div>

              {/* Image 2 */}
              <div className="relative group w-full md:w-5/12 max-w-lg">
                <div className="absolute -inset-1 bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-1000"></div>
                <div className="relative rounded-2xl overflow-hidden shadow-2xl bg-white">
                  <img src="/analytics_viz_inr.png" alt="Analytics Visualization" className="w-full" />
                </div>
              </div>
            </div>

            {/* TEXT ROW */}
            <div className="max-w-3xl mx-auto text-center">
              <h2 className="text-4xl font-bold text-gray-900 mb-6">
                See Your Money Like Never Before
              </h2>

              <p className="text-lg text-gray-600 mb-10 leading-relaxed">
                Visualize your spending habits with intuitive charts and get AI-powered insights into your financial future.
                Our platform doesn't just track your money; it helps you understand it.
              </p>

              <div className="flex justify-center">
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-4 text-left">
                  {[
                    'Real-time expense categorization',
                    'Predictive spending analysis',
                    'Interactive financial goals',
                    'Customizable reports'
                  ].map((item, i) => (
                    <li key={i} className="flex items-center space-x-3 text-gray-700">
                      <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

          </div>
        </div>
      </section>

      <section id="feedback" ref={feedbackRef} className="py-20 px-4 bg-gradient-to-br from-gray-50 to-gray-100 opacity-0">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Get in Touch</h2>
            <p className="text-xl text-gray-600">
              Have questions or feedback? We'd love to hear from you.
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-8">
            {feedbackStatus.type && (
              <div
                className={`mb-6 p-4 rounded-lg flex items-center space-x-3 ${feedbackStatus.type === 'success'
                  ? 'bg-green-50 border border-green-200'
                  : 'bg-red-50 border border-red-200'
                  }`}
              >
                {feedbackStatus.type === 'success' ? (
                  <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                )}
                <p
                  className={`${feedbackStatus.type === 'success' ? 'text-green-700' : 'text-red-700'
                    }`}
                >
                  {feedbackStatus.message}
                </p>
              </div>
            )}

            <form onSubmit={handleFeedbackSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Name
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleFormChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                  placeholder="Your name"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleFormChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                  placeholder="your@email.com"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Message
                </label>
                <textarea
                  name="message"
                  value={formData.message}
                  onChange={handleFormChange}
                  rows={5}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all resize-none"
                  placeholder="Tell us your feedback or questions..."
                  required
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-primary-600 hover:bg-primary-700 text-white font-semibold py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                <Send className="w-5 h-5" />
                <span>{submitting ? 'Sending...' : 'Send Feedback'}</span>
              </button>
            </form>
          </div>
        </div>
      </section>

      <footer className="bg-gray-900 text-gray-400 py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
            <div>
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 bg-primary-600 rounded-lg flex items-center justify-center">
                  <Wallet className="w-6 h-6 text-white" />
                </div>
                <span className="text-xl font-bold text-white">FinanceTracker</span>
              </div>
              <p className="text-sm">Smart financial management for everyone.</p>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-4">Product</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <a href="#features" className="hover:text-emerald-400 transition-colors">
                    Features
                  </a>
                </li>
                <li>
                  <a href="#feedback" className="hover:text-emerald-400 transition-colors">
                    Contact Us
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-4">Account</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <button
                    onClick={() => navigate('/login')}
                    className="hover:text-emerald-400 transition-colors"
                  >
                    Sign In
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => navigate('/signup')}
                    className="hover:text-emerald-400 transition-colors"
                  >
                    Sign Up
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-gray-800 pt-8 text-center text-sm">
            <p>&copy; 2024 FinanceTracker. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
