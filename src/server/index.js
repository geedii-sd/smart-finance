require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');

const User = require('./models/User');
const Income = require('./models/Income');
const Expense = require('./models/Expense');
const Goal = require('./models/Goal');
const Loan = require('./models/Loan');
const Notification = require('./models/Notification');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// MongoDB Connection
if (!process.env.MONGODB_URI) {
    console.error('Error: MONGODB_URI is not defined in .env file.');
    console.error('Please create a .env file in src/server/ with MONGODB_URI=your_connection_string');
    process.exit(1);
}

mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log('Connected to MongoDB'))
    .catch((err) => console.error('MongoDB connection error:', err));

// Middleware to verify JWT
const auth = (req, res, next) => {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'Access denied' });

    try {
        const verified = jwt.verify(token, process.env.JWT_SECRET || 'secret_key');
        req.user = verified;
        next();
    } catch (err) {
        res.status(400).json({ error: 'Invalid token' });
    }
};

// Auth Routes
app.post('/api/auth/signup', async (req, res) => {
    try {
        const { email, password, name } = req.body;

        const existingUser = await User.findOne({ email });
        if (existingUser) return res.status(400).json({ error: 'Email already exists' });

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const user = new User({ email, password: hashedPassword, name });
        await user.save();

        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || 'secret_key');
        res.json({ token, user: { id: user._id, email: user.email, name: user.name } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/auth/signin', async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email });
        if (!user) return res.status(400).json({ error: 'User not found' });

        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) return res.status(400).json({ error: 'Invalid password' });

        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || 'secret_key');
        res.json({ token, user: { id: user._id, email: user.email, name: user.name } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/auth/me', auth, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');
        res.json({ user });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


// Income Routes
app.get('/api/income', auth, async (req, res) => {
    try {
        const income = await Income.find({ userId: req.user.id }).sort({ date: -1 });
        res.json(income);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/income', auth, async (req, res) => {
    try {
        const { amount, source, date } = req.body;
        const income = new Income({
            userId: req.user.id,
            amount,
            source,
            date
        });
        await income.save();
        res.json(income);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/income/:id', auth, async (req, res) => {
    try {
        await Income.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
        res.json({ message: 'Deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Expense Routes
app.get('/api/expenses', auth, async (req, res) => {
    try {
        const expenses = await Expense.find({ userId: req.user.id }).sort({ date: -1 });
        res.json(expenses);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/expenses', auth, async (req, res) => {
    try {
        const { amount, category, note, date } = req.body;
        const expense = new Expense({
            userId: req.user.id,
            amount,
            category,
            note,
            date
        });
        await expense.save();

        // Check for Shopping Overspending
        if (category === 'Shopping') {
            const currentMonth = new Date().toISOString().slice(0, 7);
            const monthStart = new Date(currentMonth + '-01');

            const shoppingExpenses = await Expense.find({
                userId: req.user.id,
                category: 'Shopping',
                date: { $gte: monthStart }
            });

            const totalShopping = shoppingExpenses.reduce((sum, e) => sum + Number(e.amount), 0);

            if (totalShopping > 5000) {
                // Check if we already warned recently (e.g., today) to avoid spamming
                const today = new Date();
                today.setHours(0, 0, 0, 0);

                const exists = await Notification.findOne({
                    userId: req.user.id,
                    type: 'expense_warning',
                    date: { $gte: today }
                });

                if (!exists) {
                    await new Notification({
                        userId: req.user.id,
                        type: 'expense_warning',
                        message: `Shopping Alert: You've spent ₹${totalShopping} on shopping this month. Consider sticking to your budget!`,
                        status: 'unread'
                    }).save();
                }
            }
        }

        res.json(expense);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/expenses/:id', auth, async (req, res) => {
    try {
        await Expense.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
        res.json({ message: 'Deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Goal Routes
app.get('/api/goals', auth, async (req, res) => {
    try {
        const goals = await Goal.find({ userId: req.user.id }).sort({ created_at: -1 });
        res.json(goals);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/goals', auth, async (req, res) => {
    try {
        const { goal_title, goal_amount, target_date } = req.body;
        const goal = new Goal({
            userId: req.user.id,
            goal_title,
            goal_amount,
            target_date,
            saved_amount: 0,
        });
        await goal.save();
        res.json(goal);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/goals/:id', auth, async (req, res) => {
    try {
        await Goal.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
        res.json({ message: 'Deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/goals/:id', auth, async (req, res) => {
    try {
        const { saved_amount, status } = req.body;
        const goal = await Goal.findOneAndUpdate(
            { _id: req.params.id, userId: req.user.id },
            { saved_amount, status },
            { new: true }
        );
        res.json(goal);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


// Loan Routes
app.get('/api/loans', auth, async (req, res) => {
    try {
        const loans = await Loan.find({ userId: req.user.id }).sort({ created_at: -1 });
        res.json(loans);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/loans', auth, async (req, res) => {
    try {
        const { loan_name, total_amount, interest_rate, emi_amount, duration_months, due_date } = req.body;

        // Calculate dates
        const start_date = new Date();
        const end_date = new Date();
        end_date.setMonth(end_date.getMonth() + parseInt(duration_months));

        const loan = new Loan({
            userId: req.user.id,
            loan_name,
            total_amount,
            interest_rate,
            emi_amount,
            remaining_amount: total_amount,
            due_date,
            start_date,
            end_date
        });

        await loan.save();
        res.json(loan);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/loans/:id', auth, async (req, res) => {
    try {
        await Loan.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
        res.json({ message: 'Deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/loans/:id', auth, async (req, res) => {
    try {
        const { remaining_amount, status } = req.body;
        const loan = await Loan.findOneAndUpdate(
            { _id: req.params.id, userId: req.user.id },
            { remaining_amount, status },
            { new: true }
        );
        res.json(loan);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


// Helper to generate automated notifications
const generateAutomatedNotifications = async (userId) => {
    try {
        const today = new Date();
        const currentMonth = today.toISOString().slice(0, 7); // YYYY-MM
        const currentDay = today.getDate();

        // 1. EMI Reminders (Due in next 3 days)
        const loans = await Loan.find({ userId, status: 'active' });
        for (const loan of loans) {
            const dueDay = loan.due_date;
            // Simple check: if due day is within next 3 days
            // Note: This is a simplified logic that assumes due_date is just a day number.
            // A more robust system would handle month rollovers.
            let daysUntilDue = dueDay - currentDay;
            if (daysUntilDue < 0) daysUntilDue += 30; // Approx logic for next month

            if (daysUntilDue >= 0 && daysUntilDue <= 3) {
                // Check if we already notified this month
                const exists = await Notification.findOne({
                    userId,
                    type: 'emi_reminder',
                    message: { $regex: loan.loan_name },
                    date: { $gte: new Date(currentMonth + '-01') }
                });

                if (!exists) {
                    await new Notification({
                        userId,
                        type: 'emi_reminder',
                        message: `Reminder: EMI for ${loan.loan_name} (₹${loan.emi_amount}) is due on day ${loan.due_date}.`,
                        status: 'unread'
                    }).save();
                }
            }
        }

        // 2. Balance Alert (Expenses > Income)
        const monthStart = new Date(currentMonth + '-01');
        const income = await Income.find({ userId, date: { $gte: monthStart } });
        const expenses = await Expense.find({ userId, date: { $gte: monthStart } });

        const totalIncome = income.reduce((sum, i) => sum + Number(i.amount), 0);
        const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);

        if (totalExpenses > totalIncome && totalIncome > 0) {
            const exists = await Notification.findOne({
                userId,
                type: 'balance_alert',
                date: { $gte: monthStart }
            });

            if (!exists) {
                await new Notification({
                    userId,
                    type: 'balance_alert',
                    message: `Alert: Your expenses (₹${totalExpenses}) exceed your income (₹${totalIncome}) this month.`,
                    status: 'unread'
                }).save();
            }
        }

        // 3. Goal Motivation (Random active goal)
        const goals = await Goal.find({ userId, status: 'active' });
        if (goals.length > 0) {
            const exists = await Notification.findOne({
                userId,
                type: 'savings_reminder',
                date: { $gte: monthStart }
            });

            if (!exists) {
                const randomGoal = goals[Math.floor(Math.random() * goals.length)];
                const progress = ((randomGoal.saved_amount / randomGoal.goal_amount) * 100).toFixed(1);

                await new Notification({
                    userId,
                    type: 'savings_reminder',
                    message: `Keep going! You're ${progress}% of the way to ${randomGoal.goal_title}. Every Rupee counts!`,
                    status: 'unread'
                }).save();
            }
        }

    } catch (err) {
        console.error('Error generating automated notifications:', err);
    }
};

// Notification Routes
app.get('/api/notifications', auth, async (req, res) => {
    try {
        // Run automated checks before fetching
        await generateAutomatedNotifications(req.user.id);

        const notifications = await Notification.find({ userId: req.user.id }).sort({ date: -1 });
        res.json(notifications);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/notifications', auth, async (req, res) => {
    try {
        const { message, type, status } = req.body;
        // Check for duplicates if needed, or just insert
        // For simplicity, we'll just insert, but logic can be added to prevent duplicate reminders
        const notification = new Notification({
            userId: req.user.id,
            message,
            type,
            status: status || 'unread'
        });
        await notification.save();
        res.json(notification);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.patch('/api/notifications/:id/read', auth, async (req, res) => {
    try {
        const notification = await Notification.findOneAndUpdate(
            { _id: req.params.id, userId: req.user.id },
            { status: 'read' },
            { new: true }
        );
        res.json(notification);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.patch('/api/notifications/read-all', auth, async (req, res) => {
    try {
        await Notification.updateMany(
            { userId: req.user.id, status: 'unread' },
            { status: 'read' }
        );
        res.json({ message: 'All marked as read' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/notifications/:id', auth, async (req, res) => {
    try {
        await Notification.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
        res.json({ message: 'Deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Analytics Routes

// 1. Forecast
app.post('/api/analytics/forecast', auth, async (req, res) => {
    try {
        const expenses = await Expense.find({ userId: req.user.id }).sort({ date: 1 });
        const expenseData = expenses.map(e => ({ date: e.date, amount: e.amount }));

        const mlResponse = await fetch('http://127.0.0.1:5001/forecast', { // Updated endpoint
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ expenses: expenseData })
        });

        if (!mlResponse.ok) throw new Error(`ML Service error: ${mlResponse.status}`);
        const predictionData = await mlResponse.json();
        res.json(predictionData);
    } catch (err) {
        console.error('Forecast error:', err);
        res.status(500).json({ error: 'Failed to generate forecast' });
    }
});

// 2. Analyze (Anomalies & Classification)
app.post('/api/analytics/analyze', auth, async (req, res) => {
    try {
        // Fetch last 3 months of transactions for meaningful analysis
        const threeMonthsAgo = new Date();
        threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

        const income = await Income.find({ userId: req.user.id, date: { $gte: threeMonthsAgo } });
        const expenses = await Expense.find({ userId: req.user.id, date: { $gte: threeMonthsAgo } });

        // Normalize data for Python service
        const transactions = [
            ...income.map(i => ({ id: i._id, amount: i.amount, note: i.source, date: i.date, type: 'income', category: 'Income' })),
            ...expenses.map(e => ({ id: e._id, amount: e.amount, note: e.note, date: e.date, type: 'expense', category: e.category }))
        ];

        const mlResponse = await fetch('http://127.0.0.1:5001/analyze', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ transactions })
        });

        if (!mlResponse.ok) throw new Error(`ML Service error: ${mlResponse.status}`);
        const analysisData = await mlResponse.json();
        res.json(analysisData);
    } catch (err) {
        console.error('Analysis error:', err);
        res.status(500).json({ error: 'Failed to analyze transactions' });
    }
});

// 3. Segment User
app.post('/api/analytics/segment', auth, async (req, res) => {
    try {
        // Calculate stats simply
        const expenses = await Expense.find({ userId: req.user.id });
        const income = await Income.find({ userId: req.user.id });

        const totalIncome = income.reduce((sum, i) => sum + Number(i.amount), 0);
        const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);

        // Simple monthly avg (assuming data spans X months, but for now just taking total/12 or similar is complex without time window. 
        // Let's use 30-day moving average or just total if data is sparse.
        // For segmentation demo, we'll pass total avg.)

        const monthly_avg = totalExpenses > 0 ? totalExpenses : 0; // Simplified
        const savings_rate = totalIncome > 0 ? (totalIncome - totalExpenses) / totalIncome : 0;

        const mlResponse = await fetch('http://127.0.0.1:5001/segment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ monthly_avg, savings_rate })
        });

        if (!mlResponse.ok) throw new Error(`ML Service error: ${mlResponse.status}`);
        const segmentData = await mlResponse.json();
        res.json(segmentData);
    } catch (err) {
        console.error('Segmentation error:', err);
        res.status(500).json({ error: 'Failed to segment user' });
    }
});

// Feedback Route
app.post('/api/feedback', async (req, res) => {
    try {
        const { name, email, message } = req.body;
        console.log('--- NEW FEEDBACK RECEIVED ---');
        console.log(`From: ${name} (${email})`);
        console.log(`Message: ${message}`);
        console.log('-----------------------------');

        // Email Transport Configuration
        // Note: Users must set EMAIL_USER and EMAIL_PASS in .env for this to work
        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            }
        });

        const mailOptions = {
            from: email,
            to: 'gurudharshini25@gmail.com',
            subject: `Feedback from ${name} (FinanceTracker)`,
            text: `You have received a new message from ${name} (${email}):\n\n${message}`
        };

        // Attempt to send email
        if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
            await transporter.sendMail(mailOptions);
            res.json({ message: 'Feedback sent successfully!' });
        } else {
            console.warn('Warning: Email not sent. EMAIL_USER and EMAIL_PASS are not configured in .env');
            // We return success anyway because we logged it to the console as requested for dev/fallback
            res.json({ message: 'Feedback received and logged (Email delivery pending configuration).' });
        }
    } catch (err) {
        console.error('Feedback error:', err);
        res.status(500).json({ error: 'Failed to process feedback' });
    }
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
