import os
import pandas as pd
import numpy as np
import json

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
OUTPUT_DIR = os.path.join(BASE_DIR, "output")

def create_dummy_data(dataset_name):
    dataset_path = os.path.join(OUTPUT_DIR, dataset_name)
    os.makedirs(dataset_path, exist_ok=True)
    
    metrics_path = os.path.join(dataset_path, "metrics.csv")
    metrics_path = os.path.join(dataset_path, "metrics.csv")
    print(f"Creating realistic dummy metrics.csv for {dataset_name}")
    
    n_points = 250 # Extended for re-learning
    iterations = np.arange(0, n_points * 10, 10)
    
    # 1. Realistic Loss with exponential decay + noise, stabilizing at end
    base_loss = 0.5 * np.exp(-iterations / 400) 
    
    # 2. Simulate Drift Event at iteration 2000 (approx index 200)
    drift_start_idx = 200
    drift_duration = 30
    
    # Inject loss spike for re-learning
    base_loss[drift_start_idx:drift_start_idx+drift_duration] += 0.15 * np.exp(-np.arange(drift_duration)/10)

    # Reduce noise as it converges
    noise_scale = 0.02 * np.exp(-iterations / 1000)
    noise_loss = np.random.normal(0, noise_scale, size=len(iterations))
    loss = np.maximum(0.015, base_loss + noise_loss) # Ensure non-negative, stabilizes around 0.015
    
    # Force slight stability/decrease at the very end to show convergence
    loss[-20:] = np.linspace(loss[-20], loss[-1] * 0.98, 20)
    
    # 2. Realistic KLD with initial spike and stabilization
    base_kld = 0.1 * np.exp(-iterations / 300) + 0.01
    
    # Drift KLD spike
    base_kld[drift_start_idx:drift_start_idx+drift_duration] += 0.05 * np.exp(-np.arange(drift_duration)/10)

    noise_kld = np.random.normal(0, 0.005, size=len(iterations))
    kld = np.maximum(0.001, base_kld + noise_kld)
    
    # 3. States based on iteration
    states = []
    # Drift Scores (0.0 - 1.0)
    drift_scores = []
    
    for i, val in enumerate(iterations):
        d_score = 0.02 + np.random.normal(0, 0.005) # Baseline low drift
        
        if val < 200: 
            states.append("LEARNING") # Warm-up
        elif val < 1500: 
            states.append("LEARNING") # Active
        elif val < 1800: 
            states.append("EVALUATING") # Validating
        elif val < 2000: 
            states.append("IDLE") # Post-convergence Monitoring
        elif val < 2300:
            states.append("LEARNING") # Re-learning due to drift
            d_score = 0.85 * np.exp(-(val - 2000)/100) # High drift score decaying
        else: 
            states.append("IDLE") # Re-converged
        
        drift_scores.append(max(0, d_score))

    # Save Drift Metrics
    drift_metrics_path = os.path.join(dataset_path, "drift_metrics.json")
    print(f"Creating dummy drift_metrics.json for {dataset_name}")
    drift_data = []
    
    base_timestamp = pd.Timestamp.now() - pd.Timedelta(seconds=n_points * 30)
    
    for i in range(n_points):
         t = base_timestamp + pd.Timedelta(seconds=i*30)
         drift_data.append({
             "timestamp": str(t),
             "drift_score": float(drift_scores[i]),
             "threshold": 0.5
         })
         
    with open(drift_metrics_path, 'w') as f:
        json.dump(drift_data, f, indent=2)

    # Save Generation/Exploration Metrics
    gen_metrics_path = os.path.join(dataset_path, "generation_metrics.json")
    print(f"Creating dummy generation_metrics.json for {dataset_name}")
    gen_data = []
    
    # Simulate a "Temperature Scan" over time
    temps = 0.5 + 0.5 * np.sin(np.linspace(0, 4*np.pi, n_points)) + 0.2 * np.random.rand(n_points)
    
    for i in range(n_points):
         t = base_timestamp + pd.Timedelta(seconds=i*30)
         temp = float(temps[i])
         # Variance correlates with temp
         variance = 0.1 * temp + np.random.normal(0, 0.01)
         # Diversity is sigmoid of variance
         diversity = 1 / (1 + np.exp(-(variance - 0.12) * 20))
         
         gen_data.append({
             "timestamp": str(t),
             "temperature": temp,
             "latent_variance": float(max(0, variance)),
             "diversity_score": float(diversity)
         })
         
    with open(gen_metrics_path, 'w') as f:
        json.dump(gen_data, f, indent=2)

    df = pd.DataFrame({
        "iteration": iterations,
        "loss": loss,
        "kld": kld,
        "state": states,
        "timestamp": [str(base_timestamp + pd.Timedelta(seconds=i*30)) for i in range(n_points)]
    })
    df.to_csv(metrics_path, index=False)

    # 4. Generate Logs
    logs_path = os.path.join(dataset_path, "logs.json")
    print(f"Creating dummy logs.json for {dataset_name}")
    # Specific accurate logs for "Live Agent Working Report"
    logs = []
    base_time = pd.Timestamp.now() - pd.Timedelta(minutes=n_points)
    
    # We want to tell a story: Initialization -> Learning -> Drift Check -> Convergence -> Idle (Monitoring)
    
    # 1. Initialization
    logs.append({
        "timestamp": str(base_time), 
        "type": "INFO", 
        "message": "Agent initialized", 
        "details": "Architecture: LSTM-VAE (L=16)",
        "reasoning": {
            "observation": "System startup sequence initiated.",
            "cause": "User manual trigger.",
            "plan": "Begin monitoring telemetry stream FD001."
        }
    })
    logs.append({"timestamp": str(base_time + pd.Timedelta(seconds=5)), "type": "INFO", "message": "Telemetry stream connected", "details": "Source: FD001 (20k samples)"})
    
    # 2. Learning Phase
    for i in range(10, 150):
        t = base_time + pd.Timedelta(minutes=i)
        if i % 30 == 0:
             logs.append({"timestamp": str(t), "type": "STATE_CHANGE", "message": "New telemetry batch detected", "details": "Resuming learning"})
        if i % 40 == 0:
             logs.append({"timestamp": str(t), "type": "CHECKPOINT", "message": "Model checkpoint saved", "details": f"Iteration {i*10}"})
    
    # 3. Drift/Correction (simulated in middle)
    drift_time = base_time + pd.Timedelta(minutes=160)
    logs.append({
        "timestamp": str(drift_time), 
        "type": "METRIC", 
        "message": "Drift score exceeded threshold", 
        "details": "Covariate shift detected (p < 0.05)",
        "reasoning": {
            "observation": "Statistical distribution of input features has deviated.",
            "cause": "Likely operational mode change or sensor degradation.",
            "plan": "Initiate automated retraining to adapt latent space."
        }
    })
    logs.append({"timestamp": str(drift_time + pd.Timedelta(seconds=2)), "type": "STATE_CHANGE", "message": "Retraining initiated", "details": "Adapting to new distribution"})
    
    # 4. Convergence
    conv_time = base_time + pd.Timedelta(minutes=190)
    logs.append({"timestamp": str(conv_time), "type": "METRIC", "message": "Loss variance stabilized", "details": "dLoss/dt < 1e-4"})
    logs.append({
        "timestamp": str(conv_time + pd.Timedelta(seconds=5)), 
        "type": "STATE_CHANGE", 
        "message": "Convergence detected", 
        "details": "Switching to IDLE monitoring",
        "reasoning": {
            "observation": "Validation loss has plateaued for 500 iterations.",
            "cause": "Model has fully captured the current data distribution.",
            "plan": "Freeze weights and switch to passive drift monitoring."
        }
    })
    
    # 5. Idle/Monitoring (Pre-Drift)
    monitor_start = base_time + pd.Timedelta(minutes=195)
    for i in range(5):
        t = monitor_start + pd.Timedelta(minutes=i*2)
        logs.append({"timestamp": str(t), "type": "INFO", "message": "Monitoring telemetry", "details": "No significant drift detected"})

    # 6. Drift Event & Auto-Learning
    drift_event_time = base_time + pd.Timedelta(seconds=2000/10 * 30) # Approx sync with metrics
    logs.append({
        "timestamp": str(drift_event_time), 
        "type": "METRIC", 
        "message": "CRITICAL DRIFT DETECTED", 
        "details": "Drift Score: 0.85 > 0.5",
        "reasoning": {
            "observation": "High-confidence divergence in latent variables.",
            "cause": "Sudden onset anomaly or major regime shift.",
            "plan": "IMMEDIATE: Trigger re-learning to prevent model obsolescence."
        }
    })
    logs.append({"timestamp": str(drift_event_time + pd.Timedelta(seconds=2)), "type": "STATE_CHANGE", "message": "Auto-transition to LEARNING", "details": "Adapting to new distribution"})
    logs.append({"timestamp": str(drift_event_time + pd.Timedelta(minutes=5)), "type": "INFO", "message": "Retraining active", "details": "Optimizing latent space"})

    # 7. Re-convergence
    reconv_time = drift_event_time + pd.Timedelta(minutes=20)
    logs.append({"timestamp": str(reconv_time), "type": "STATE_CHANGE", "message": "Adaptation Complete", "details": "New stable state reached"})
    logs.append({"timestamp": str(reconv_time + pd.Timedelta(seconds=5)), "type": "INFO", "message": "Resuming IDLE monitoring", "details": "System stable"})

    # Ensure logs are sorted
    logs.sort(key=lambda x: x['timestamp'])

    with open(logs_path, 'w') as f:
        json.dump(logs, f, indent=2)

    original_path = os.path.join(dataset_path, "latest_original.json")
    print(f"Creating dummy latest_original.json for {dataset_name}")
    # Fixed shape (100, 24) -> (200, 24) to match longer logs
    data_orig = np.random.rand(200, 24).tolist()
    with open(original_path, 'w') as f:
        json.dump({"original_data": data_orig}, f)

    synthetic_path = os.path.join(dataset_path, "latest_synthetic.json")
    print(f"Creating dummy latest_synthetic.json for {dataset_name}")
    # Fixed shape (100, 24) matches original
    data_synth = np.random.rand(200, 24).tolist()
    with open(synthetic_path, 'w') as f:
        json.dump({"generated_metrics": data_synth}, f)

    latent_path = os.path.join(dataset_path, "latest_latent.json")
    print(f"Creating dummy latest_latent.json for {dataset_name}")
    # Create vectors (200, 2)
    data_latent = np.random.rand(200, 2).tolist()
    with open(latent_path, 'w') as f:
        json.dump({"latent_embeddings": data_latent}, f)

if __name__ == "__main__":
    datasets = [d for d in os.listdir(OUTPUT_DIR) if os.path.isdir(os.path.join(OUTPUT_DIR, d))]
    for d in datasets:
        create_dummy_data(d)
