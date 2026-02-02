const mongoose = require('mongoose');

const loanSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    loan_name: {
        type: String,
        required: true,
    },
    total_amount: {
        type: Number,
        required: true,
    },
    interest_rate: {
        type: Number,
        required: true,
    },
    emi_amount: {
        type: Number,
        required: true,
    },
    remaining_amount: {
        type: Number,
        required: true,
    },
    due_date: {
        type: Number, // Day of month (1-31)
        required: true,
    },
    start_date: {
        type: Date,
        required: true,
    },
    end_date: {
        type: Date,
        required: true,
    },
    status: {
        type: String,
        enum: ['active', 'closed'],
        default: 'active',
    },
    created_at: {
        type: Date,
        default: Date.now,
    },
});

module.exports = mongoose.model('Loan', loanSchema);
