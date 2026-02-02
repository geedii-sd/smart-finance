
const API_URL = 'http://localhost:5000/api';

async function testBackend() {
    console.log('Testing Backend Connectivity...');
    try {
        console.log('Attempting Sign In...');
        // Using built-in fetch
        const res = await fetch(`${API_URL}/auth/signin`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'test@example.com', password: 'password123' }),
        });

        if (res.status === 400 || res.status === 200) {
            console.log('Auth Endpoint is reachable (Status: ' + res.status + ')');
        } else {
            console.log('Auth Endpoint returned unexpected status: ' + res.status);
        }

        console.log('Backend seems responsive.');
    } catch (error) {
        console.error('Backend connection failed:', error.message);
    }
}

testBackend();
