#!/bin/bash

echo "🚀 Attempting to start server on port 5000..."

# Function to kill processes on port 5000
kill_port_5000() {
    local pids=$(lsof -ti:5000 2>/dev/null)
    if [ ! -z "$pids" ]; then
        echo "🔪 Killing processes on port 5000: $pids"
        echo $pids | xargs kill -9 2>/dev/null
        sleep 1
    fi
}

# Try multiple times
for i in {1..10}; do
    echo "🔄 Attempt $i/10..."
    
    # Kill any processes on port 5000
    kill_port_5000
    
    # Check if port is free
    if ! lsof -ti:5000 >/dev/null 2>&1; then
        echo "✅ Port 5000 is free, starting server..."
        PORT=5000 npm run dev
        break
    else
        echo "⚠️ Port 5000 still in use, waiting..."
        sleep 2
    fi
done

echo "❌ Could not free port 5000 after 10 attempts"




