#!/bin/bash

echo "🚀 TaskFlow Load Test"
echo "===================="

API_URL="${API_URL:-http://localhost:8080}"
CONCURRENT="${CONCURRENT:-10}"
TOTAL="${TOTAL:-100}"

echo "Target: $API_URL"
echo "Concurrent requests: $CONCURRENT"
echo "Total requests: $TOTAL"
echo ""

# Function to create a job
create_job() {
    curl -s -X POST "$API_URL/api/v1/jobs"         -H "Content-Type: application/json"         -d '{
            "queue_id": "11111111-1111-1111-1111-111111111111",
            "name": "Load Test Job '$1'",
            "type": "compute",
            "payload": {"test": true, "index": '$1'},
            "priority": '$((RANDOM % 20 + 1))'
        }' > /dev/null
}

export -f create_job
export API_URL

echo "Starting load test..."
seq 1 $TOTAL | xargs -P $CONCURRENT -I{} bash -c 'create_job "$@"' _ {}

echo ""
echo "✅ Load test complete!"
echo "Checking stats..."
curl -s "$API_URL/api/v1/stats" | python3 -m json.tool 2>/dev/null || curl -s "$API_URL/api/v1/stats"
