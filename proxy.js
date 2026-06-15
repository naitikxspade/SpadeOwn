const { HttpsProxyAgent } = require('https-proxy-agent');
const axios = require('axios');

function formatProxy(rawProxy) {
    if (!rawProxy) return null;
    let p = rawProxy.trim();

    // Handle typo
    if (p.startsWith('hytp://')) {
        p = 'http://' + p.substring(7);
    }

    let protocol = 'http';
    let core = p;

    if (p.startsWith('http://') || p.startsWith('https://')) {
        const parts = p.split('://');
        protocol = parts[0];
        core = parts.slice(1).join('://');
    }

    // Case A: Contains '@' (Standard format)
    if (core.includes('@')) {
        const lastAtIndex = core.lastIndexOf('@');
        const authPart = core.substring(0, lastAtIndex);
        const hostPortPart = core.substring(lastAtIndex + 1);

        if (hostPortPart.includes(':')) {
            return `${protocol}://${authPart}@${hostPortPart}`;
        } else {
            return null; // Invalid structure after @
        }
    }

    // Case B: No '@' (Could be Host:Port:User:Pass or Host:Port)
    const parts = core.split(':');

    // Check if it looks like Host:Port:User:Pass
    if (parts.length >= 4 && !isNaN(parts[1])) {
        const host = parts[0];
        const port = parts[1];
        const user = parts[2];
        const password = parts.slice(3).join(':'); // Password might contain colons
        return `${protocol}://${user}:${password}@${host}:${port}`;
    }

    // Check if it looks like Transparent Proxy (Host:Port)
    if (parts.length === 2 && !isNaN(parts[1])) {
        return `${protocol}://${parts[0]}:${parts[1]}`;
    }

    return null;
}

async function testProxy(rawProxy) {
    const formatted = formatProxy(rawProxy);
    if (!formatted) return false;

    try {
        const agent = new HttpsProxyAgent(formatted);

        // Making request to ipify just like python script test site
        const response = await axios.get('https://api.ipify.org?format=json', {
            httpAgent: agent,
            httpsAgent: agent,
            proxy: false,       // Critical fix to ensure agent is respected
            timeout: 10000      // Up to 10 seconds timeout
        });

        if (response.data && response.data.ip) {
            return formatted; // Returned formatted proxy denotes success
        }
        return false;
    } catch (e) {
        // Output reason internally; test fails
        console.error("Proxy Test Error:", e.message);
        return false;
    }
}

module.exports = { formatProxy, testProxy };
