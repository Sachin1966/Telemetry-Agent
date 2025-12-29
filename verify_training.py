import time
import os
import sys
import shutil
import threading

# Ensure we can import from agent
current_dir = os.path.dirname(os.path.abspath(__file__))
agent_dir = os.path.join(current_dir, 'agent')
sys.path.append(agent_dir)

from orchestrator import Orchestrator, OUTPUT_DIR

def test_continuous_training():
    print("Starting verification test...")
    
    orchestrator = Orchestrator()
    
    # Run start() in a separate thread because it blocks
    t = threading.Thread(target=orchestrator.start, daemon=True)
    t.start()
    
    try:
        print("Orchestrator thread started. Waiting 5 seconds to observe training...")
        time.sleep(5)
        
    finally:
        print("Stopping orchestrator...")
        orchestrator.stop()
        t.join(timeout=2)
        print("Orchestrator stopped.")
    
    # Check output
    found_activity = False
    if os.path.exists(OUTPUT_DIR):
        print(f"Checking {OUTPUT_DIR} for activity...")
        for root, dirs, files in os.walk(OUTPUT_DIR):
            if "metrics.csv" in files:
                print(f"Found metrics.csv in {root}")
                found_activity = True
                # Check if it has data
                try:
                    with open(os.path.join(root, "metrics.csv"), 'r') as f:
                        lines = f.readlines()
                        print(f"  -> Line count: {len(lines)}")
                        if len(lines) > 2: # Header + at least one row
                            print("  -> Data confirmed.")
                except Exception as e:
                    print(f"  -> Error reading metrics.csv: {e}")
    
    if found_activity:
        print("SUCCESS: Training activity detected.")
    else:
        print("FAILURE: No training activity detected (metrics.csv not found or empty).")

if __name__ == "__main__":
    test_continuous_training()
