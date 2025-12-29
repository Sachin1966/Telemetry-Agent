import os
import time
from agent.agent_core import AgentInstance, OUTPUT_DIR

def test_trigger():
    dataset_name = "train_FD004"
    print(f"Testing AgentInstance for {dataset_name}")
    print(f"Output Dir: {OUTPUT_DIR}")
    
    agent = AgentInstance(dataset_name, input_dim=10) # Input dim doesn't matter for trigger check
    
    # Create flag
    flag_path = os.path.join(OUTPUT_DIR, dataset_name, "trigger_gen.flag")
    with open(flag_path, 'w') as f:
        f.write("TRUE")
    print(f"Created flag at {flag_path}")
    
    # Check trigger
    print("Checking trigger...")
    agent.check_generation_trigger()
    
    if not os.path.exists(flag_path):
        print("SUCCESS: Flag deleted.")
    else:
        print("FAILURE: Flag still exists.")

if __name__ == "__main__":
    test_trigger()
