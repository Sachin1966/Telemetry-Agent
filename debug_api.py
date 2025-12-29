import requests
import json

try:
    response = requests.get("http://localhost:5000/api/dashboard-data?dataset=train_FD001")
    if response.status_code == 200:
        data = response.json()
        metrics = data.get("quality_metrics", {})
        print("Quality Metrics from API:")
        print(json.dumps(metrics, indent=2))
        
        # Check logs size too
        logs = data.get("recent_logs", [])
        print(f"Log count: {len(logs)}")
    else:
        print(f"Error: Status {response.status_code}")
except Exception as e:
    print(f"Request failed: {e}")
