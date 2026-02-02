const API_URL = 'http://127.0.0.1:5000/api';

const getHeaders = () => {
    const token = localStorage.getItem('token');
    return {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    };
};

const handleResponse = async (res: Response) => {
    if (!res.ok) {
        const errorData = await res.json().catch(() => ({ error: `Server error: ${res.status}` }));
        throw new Error(errorData.error || 'Request failed');
    }
    return res.json();
};

export const api = {
    auth: {
        signUp: async (data: any) => {
            const res = await fetch(`${API_URL}/auth/signup`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            return handleResponse(res);
        },
        signIn: async (data: any) => {
            const res = await fetch(`${API_URL}/auth/signin`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            return handleResponse(res);
        },
        getUser: async () => {
            const res = await fetch(`${API_URL}/auth/me`, {
                method: 'GET',
                headers: getHeaders(),
            });
            if (!res.ok) return null;
            const result = await res.json();
            return result.user;
        },
        signOut: async () => {
            localStorage.removeItem('token');
        }
    },
    income: {
        list: async () => {
            const res = await fetch(`${API_URL}/income`, {
                method: 'GET',
                headers: getHeaders(),
            });
            return handleResponse(res);
        },
        create: async (data: any) => {
            const res = await fetch(`${API_URL}/income`, {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(data),
            });
            return handleResponse(res);
        },
        delete: async (id: string) => {
            const res = await fetch(`${API_URL}/income/${id}`, {
                method: 'DELETE',
                headers: getHeaders(),
            });
            return handleResponse(res);
        }
    },
    expenses: {
        list: async () => {
            const res = await fetch(`${API_URL}/expenses`, {
                method: 'GET',
                headers: getHeaders(),
            });
            return handleResponse(res);
        },
        create: async (data: any) => {
            const res = await fetch(`${API_URL}/expenses`, {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(data),
            });
            return handleResponse(res);
        },
        delete: async (id: string) => {
            const res = await fetch(`${API_URL}/expenses/${id}`, {
                method: 'DELETE',
                headers: getHeaders(),
            });
            return handleResponse(res);
        }
    },
    goals: {
        list: async () => {
            const res = await fetch(`${API_URL}/goals`, {
                method: 'GET',
                headers: getHeaders(),
            });
            return handleResponse(res);
        },
        create: async (data: any) => {
            const res = await fetch(`${API_URL}/goals`, {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(data),
            });
            return handleResponse(res);
        },
        update: async (id: string, data: any) => {
            const res = await fetch(`${API_URL}/goals/${id}`, {
                method: 'PUT',
                headers: getHeaders(),
                body: JSON.stringify(data),
            });
            return handleResponse(res);
        },
        delete: async (id: string) => {
            const res = await fetch(`${API_URL}/goals/${id}`, {
                method: 'DELETE',
                headers: getHeaders(),
            });
            return handleResponse(res);
        }
    },
    loans: {
        list: async () => {
            const res = await fetch(`${API_URL}/loans`, {
                method: 'GET',
                headers: getHeaders(),
            });
            return handleResponse(res);
        },
        create: async (data: any) => {
            const res = await fetch(`${API_URL}/loans`, {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(data),
            });
            return handleResponse(res);
        },
        update: async (id: string, data: any) => {
            const res = await fetch(`${API_URL}/loans/${id}`, {
                method: 'PUT',
                headers: getHeaders(),
                body: JSON.stringify(data),
            });
            return handleResponse(res);
        },
        delete: async (id: string) => {
            const res = await fetch(`${API_URL}/loans/${id}`, {
                method: 'DELETE',
                headers: getHeaders(),
            });
            return handleResponse(res);
        }
    },
    notifications: {
        list: async () => {
            const res = await fetch(`${API_URL}/notifications`, {
                method: 'GET',
                headers: getHeaders(),
            });
            return handleResponse(res);
        },
        create: async (data: any) => {
            const res = await fetch(`${API_URL}/notifications`, {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(data),
            });
            return handleResponse(res);
        },
        markRead: async (id: string) => {
            const res = await fetch(`${API_URL}/notifications/${id}/read`, {
                method: 'PATCH',
                headers: getHeaders(),
            });
            return handleResponse(res);
        },
        markAllRead: async () => {
            const res = await fetch(`${API_URL}/notifications/read-all`, {
                method: 'PATCH',
                headers: getHeaders(),
            });
            return handleResponse(res);
        },
        delete: async (id: string) => {
            const res = await fetch(`${API_URL}/notifications/${id}`, {
                method: 'DELETE',
                headers: getHeaders(),
            });
            return handleResponse(res);
        }
    },
    analytics: {
        analyze: async (transactions: any[]) => {
            const res = await fetch(`${API_URL}/analytics/analyze`, {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify({ transactions }),
            });
            return handleResponse(res);
        },
        getForecast: async (expenses: any[]) => {
            const res = await fetch(`${API_URL}/analytics/forecast`, {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify({ expenses }),
            });
            return handleResponse(res);
        },
        segmentUser: async (monthly_avg: number, savings_rate: number) => {
            const res = await fetch(`${API_URL}/analytics/segment`, {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify({ monthly_avg, savings_rate }),
            });
            return handleResponse(res);
        }
    },
    feedback: {
        submit: async (data: any) => {
            const res = await fetch(`${API_URL}/feedback`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            return handleResponse(res);
        }
    }
};
