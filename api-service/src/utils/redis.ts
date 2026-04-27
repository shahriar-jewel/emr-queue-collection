import Redis from "ioredis";

const redisConn = new Redis({
    host: 'redis',
    port: 6379,
    retryStrategy(times) {
        if (times > 5) {
            // Stop retrying after 5 attempts
            return null;
        }
        // Retry after X ms
        return Math.min(times * 100, 2000);
    },
    connectTimeout: 5000, // 5 seconds timeout
});

// Handle errors
redisConn.on('error', (err) => {
    console.error('Redis connection error:', err);
});

// Optional: Confirm successful connection
redisConn.on('connect', () => {
    console.log('Redis connected');
});

redisConn.on('ready', () => {
    console.log('Redis connection is ready to use');
});

redisConn.on('close', () => {
    console.warn('Redis connection closed');
});

export default redisConn;
