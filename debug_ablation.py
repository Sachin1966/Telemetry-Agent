import requests
import json

try:
    response = requests.get("http://localhost:5000/api/ablation")
    print(f"Status Code: {response.status_code}")
    if response.status_code == 200:
        print("Ablation Data:")
        print(json.dumps(response.json(), indent=2))
    else:
        print(f"Error: {response.text}")
except Exception as e:
    print(f"Request failed: {e}")
