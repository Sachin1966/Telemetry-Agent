import json
import os
import glob

output_dir = "output"
datasets = ["train_FD001", "train_FD002", "train_FD003", "train_FD004"]

for ds in datasets:
    path = os.path.join(output_dir, ds, "generalization_metrics.json")
    print(f"--- {ds} ---")
    if os.path.exists(path):
        try:
            with open(path, 'r') as f:
                data = json.load(f)
                count = len(data)
                modes = set(d.get('mode', 'MISSING') for d in data)
                targets = [d.get('evalDataset') for d in data]
                print(f"Entries: {count}")
                print(f"Modes: {modes}")
                print(f"Targets: {targets}")
        except Exception as e:
            print(f"Error reading: {e}")
    else:
        print("File NOT FOUND")
    print()
