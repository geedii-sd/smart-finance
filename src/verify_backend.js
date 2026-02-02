
const { api } = require('./lib/api');
const fetch = require('node-fetch');

// Mock localStorage and fetch for Node environment
global.localStorage = {
    getItem: () => null, // Assuming no auth for simple test or we need to login
    removeItem: () => { },
};
global.fetch = fetch;

const API_URL = 'http://localhost:5000/api';

async function testBackend() {
    console.log('Testing Backend Connectivity...');
    try {
        // 1. Test Auth (Login) - assuming a test user exists or we can sign up
        // We'll try to hit the health of server, but index.js doesn't have a root route.
        // We'll try to signin with a dummy user.
        console.log('Attempting Sign In...');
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
