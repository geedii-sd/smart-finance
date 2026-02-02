import { api } from '../lib/api';

export const checkNotifications = async (
    incomeList: any[],
    expensesList: any[],
    loansList: any[],
    goalsList: any[],
    currentBalance: number
) => {
    try {
        const existingNotifications = await api.notifications.list() || [];
        const today = new Date();
        const currentMonth = today.toISOString().slice(0, 7); // YYYY-MM
        const currentDay = today.getDate();

        // Helper to check if duplicate exists today
        const hasNotificationToday = (type: string, messagePart: string) => {
            return existingNotifications.some((n: any) =>
                n.type === type &&
                n.message.includes(messagePart) &&
                new Date(n.date).toDateString() === today.toDateString()
            );
        };

        // 1. EMI Reminders (Moved from Notifications.tsx)
        // Checks for EMIs due in 0-3 days
        for (const loan of loansList) {
            if (loan.status === 'active') {
                // Simple day check (limitations acknowledged, but keeping consistent with previous logic for now)
                // Improved: Handle month wrapping by creating Date objects
                const dueDateVal = loan.due_date; // Day of month e.g. 5

                let nextDueDate = new Date(today.getFullYear(), today.getMonth(), dueDateVal);

                // If due date has passed for this month, check next month? 
                // Or if today is 4th and due is 2nd, it was due 2 days ago.
                // Let's stick to the prompt description: Due in 0-3 days.

                // Calculate days difference
                // If today is 25th, and due is 28th.

                // Handling the edge case where due date is early next month and today is late this month
                if (today.getDate() > dueDateVal) {
                    nextDueDate = new Date(today.getFullYear(), today.getMonth() + 1, dueDateVal);
                }

                const timeDiff = nextDueDate.getTime() - today.getTime();
                const daysUntilDue = Math.ceil(timeDiff / (1000 * 3600 * 24));

                if (daysUntilDue >= 0 && daysUntilDue <= 3) {
                    if (!hasNotificationToday('emi_reminder', loan.loan_name)) {
                        await api.notifications.create({
                            message: `EMI payment for ${loan.loan_name} is due in ${daysUntilDue === 0 ? 'today' : daysUntilDue + ' days'}`,
                            type: 'emi_reminder',
                            status: 'unread',
                        });
                    }
                }
            }
        }

        // 2. Budget Health Warning (>80% of Income Spent)
        const totalIncome = incomeList.reduce((sum, item) => sum + Number(item.amount), 0);
        const totalExpenses = expensesList
            .filter(e => e.date.startsWith(currentMonth)) // Only this month's expenses
            .reduce((sum, item) => sum + Number(item.amount), 0);

        if (totalIncome > 0) {
            const spentPercentage = (totalExpenses / totalIncome) * 100;
            if (spentPercentage > 80) {
                if (!hasNotificationToday('expense_warning', '80% of your income')) {
                    await api.notifications.create({
                        message: `Warning: You have spent ${spentPercentage.toFixed(0)}% of your income this month.`,
                        type: 'expense_warning',
                        status: 'unread'
                    });
                }
            }
        }

        // 3. Low Balance Alert (< 1000)
        if (currentBalance < 1000) {
            if (!hasNotificationToday('balance_alert', 'running low')) {
                await api.notifications.create({
                    message: `Critical: Your available balance is running low (₹${currentBalance.toFixed(2)}).`,
                    type: 'balance_alert', // You might need to add icon for this in Notifications.tsx
                    status: 'unread'
                });
            }
        }

        // 4. Savings Reminder (No savings this month)
        // Only if there are active goals
        const activeGoals = goalsList.filter((g: any) => g.status === 'active');
        if (activeGoals.length > 0) {
            const hasSavingsThisMonth = expensesList.some((e: any) =>
                e.category === 'Savings' && e.date.startsWith(currentMonth)
            );

            // Check if we are past the 15th of the month and haven't saved yet
            if (!hasSavingsThisMonth && currentDay > 15) {
                if (!hasNotificationToday('savings_reminder', 'contributed to your savings')) {
                    await api.notifications.create({
                        message: `Reminder: You haven't contributed to your savings this month yet!`,
                        type: 'savings_reminder',
                        status: 'unread'
                    });
                }
            }
        }

        // 5. Goal Due Soon (within 7 days)
        for (const goal of activeGoals) {
            const targetDate = new Date(goal.target_date);
            const timeDiff = targetDate.getTime() - today.getTime();
            const daysLeft = Math.ceil(timeDiff / (1000 * 3600 * 24));

            if (daysLeft >= 0 && daysLeft <= 7) {
                if (!hasNotificationToday('goal_due', goal.goal_title)) {
                    await api.notifications.create({
                        message: `Goal '${goal.goal_title}' is due in ${daysLeft} days!`,
                        type: 'goal_due',
                        status: 'unread'
                    });
                }
            }
        }

    } catch (error) {
        console.error('Error running notification checks:', error);
    }
};
