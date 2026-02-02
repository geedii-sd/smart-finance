const mongoose = require('mongoose');

const goalSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    goal_title: {
        type: String,
        required: true,
    },
    goal_amount: {
        type: Number,
        required: true,
    },
    saved_amount: {
        type: Number,
        default: 0,
    },
    target_date: {
        type: Date,
        required: true,
    },
    status: {
        type: String,
        enum: ['active', 'completed'],
        default: 'active',
    },
    created_at: {
        type: Date,
        default: Date.now,
    },
});

module.exports = mongoose.model('Goal', goalSchema);
