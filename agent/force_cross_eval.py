import os
import json
import numpy as np
import scipy.stats
import sys

# Add current dir to path to import analysis_utils if needed, or just re-implement simple metrics
sys.path.append(os.getcwd())

OUTPUT_DIR = "output"
DATASETS = ["train_FD001", "train_FD002", "train_FD003", "train_FD004"]

def load_json(path):
    if not os.path.exists(path): return None
    try:
        with open(path, 'r') as f: return json.load(f)
    except: return None

def compute_metrics(real, synth):
    # Flatten: (Batch * Time, Sensors)
    real_flat = real.reshape(-1, real.shape[-1])
    synth_flat = synth.reshape(-1, synth.shape[-1])
    
    # Simple metrics for the script
    # 1. Mean MAE
    real_mean = np.mean(real_flat, axis=0)
    synth_mean = np.mean(synth_flat, axis=0)
    mean_mae = np.mean(np.abs(real_mean - synth_mean))
    
    # 2. Wasserstein
    wd_scores = []
    for i in range(real_flat.shape[1]):
        wd = scipy.stats.wasserstein_distance(real_flat[:, i], synth_flat[:, i])
        wd_scores.append(wd)
    wasserstein_dist = np.mean(wd_scores)
    
    # 3. Correlation
    real_corr = np.nan_to_num(np.corrcoef(real_flat, rowvar=False))
    synth_corr = np.nan_to_num(np.corrcoef(synth_flat, rowvar=False))
    corr_diff = np.mean(np.abs(real_corr - synth_corr))
    
    # 4. Fidelity Score
    w_wd = 0.5
    w_corr = 0.5
    wd_score = max(0, 1.0 - wasserstein_dist)
    corr_score = max(0, 1.0 - corr_diff)
    fidelity = (w_wd * wd_score + w_corr * corr_score) * 100
    
    return {
        "meanAbsError": mean_mae,
        "wassersteinDistance": wasserstein_dist,
        "correlationDiff": corr_diff,
        "fidelityScore": fidelity
    }

print("Loading data for all datasets...")
data_store = {}

for ds in DATASETS:
    synth_path = os.path.join(OUTPUT_DIR, ds, "latest_synthetic.json")
    orig_path = os.path.join(OUTPUT_DIR, ds, "latest_original.json")
    
    synth_json = load_json(synth_path)
    orig_json = load_json(orig_path)
    
    if synth_json and orig_json:
        data_store[ds] = {
            "synth": np.array(synth_json["generated_metrics"]),
            "real": np.array(orig_json["original_data"])
        }
        print(f"Loaded {ds}: Synth shape {data_store[ds]['synth'].shape}, Real shape {data_store[ds]['real'].shape}")
    else:
        print(f"MISSING data for {ds}")

print("\nComputing 4x4 Evaluation Matrix...")

for train_ds in DATASETS:
    if train_ds not in data_store:
        print(f"Skipping {train_ds} (No data)")
        continue
        
    results = []
    my_synth = data_store[train_ds]["synth"]
    
    for eval_ds in DATASETS:
        if eval_ds not in data_store: continue
        
        target_real = data_store[eval_ds]["real"]
        
        # Truncate to min
        min_len = min(len(target_real), len(my_synth))
        if min_len < 2: 
            print(f"Not enough data for {train_ds}->{eval_ds}")
            continue
            
        metrics = compute_metrics(target_real[:min_len], my_synth[:min_len])
        
        is_self = (train_ds == eval_ds)
        mode = "self_eval" if is_self else "cross_eval"
        
        results.append({
            "mode": mode,
            "trainDataset": train_ds,
            "evalDataset": eval_ds,
            "fidelityScore": metrics["fidelityScore"],
            "metrics": {
                "meanAbsError": metrics["meanAbsError"],
                "wassersteinDistance": metrics["wassersteinDistance"],
                "correlationDiff": metrics["correlationDiff"]
            }
        })
        print(f"  Computed {train_ds} -> {eval_ds} ({mode}): {metrics['fidelityScore']:.2f}%")
        
    # Save
    out_file = os.path.join(OUTPUT_DIR, train_ds, "generalization_metrics.json")
    with open(out_file, 'w') as f:
        json.dump(results, f, indent=2)
    print(f"Saved {out_file} with {len(results)} metrics.\n")

print("Force update complete.")
