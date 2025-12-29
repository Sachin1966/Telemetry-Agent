import json
import os

OUTPUT_DIR = "output"
DATASETS = ["train_FD001", "train_FD002", "train_FD003", "train_FD004"]

print("--- DIAGNOSTIC RESULT ---")

for ds in DATASETS:
    dir_path = os.path.join(OUTPUT_DIR, ds)
    gen_file = os.path.join(dir_path, "generalization_metrics.json")
    orig_file = os.path.join(dir_path, "latest_original.json")
    synth_file = os.path.join(dir_path, "latest_synthetic.json")
    
    print(f"\ndataset: {ds}")
    
    # 1. Check Prerequisites
    orig_exists = os.path.exists(orig_file)
    synth_exists = os.path.exists(synth_file)
    print(f"  latest_original.json:  {'OK' if orig_exists else 'MISSING'} ({os.path.getsize(orig_file) if orig_exists else 0} bytes)")
    print(f"  latest_synthetic.json: {'OK' if synth_exists else 'MISSING'} ({os.path.getsize(synth_file) if synth_exists else 0} bytes)")

    # 2. Check Metrics
    if os.path.exists(gen_file):
        try:
            with open(gen_file, 'r') as f:
                data = json.load(f)
                print(f"  generalization_metrics.json entries: {len(data)}")
                for item in data:
                    print(f"    - {item.get('trainDataset')} -> {item.get('evalDataset')} (Mode: {item.get('mode', 'N/A')}) | Fidelity: {item.get('fidelityScore', 0):.2f}")
        except Exception as e:
            print(f"  ERROR reading metrics: {e}")
    else:
        print("  generalization_metrics.json: MISSING")
