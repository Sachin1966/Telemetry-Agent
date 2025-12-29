import os
import json
import pandas as pd
import numpy as np
import scipy.stats

def load_data(dataset_name, output_dir):
    """
    Loads metrics, synthetic data, original data, and latent vectors for a given dataset.
    """
    dataset_path = os.path.join(output_dir, dataset_name)
    metrics_file = os.path.join(dataset_path, "metrics.csv")
    synthetic_file = os.path.join(dataset_path, "latest_synthetic.json")
    original_file = os.path.join(dataset_path, "latest_original.json")
    latent_file = os.path.join(dataset_path, "latest_latent.json")
    
    # Load Metrics
    df = pd.DataFrame()
    if os.path.exists(metrics_file):
        try:
            df = pd.read_csv(metrics_file, on_bad_lines='skip', engine='python')
        except:
            pass
    
    # Load Synthetic
    synthetic_data = None
    synth_meta = {}
    if os.path.exists(synthetic_file):
        try:
            with open(synthetic_file, 'r') as f:
                data = json.load(f)
                synthetic_data = np.array(data["generated_metrics"]) 
                synth_meta = data
        except (json.JSONDecodeError, ValueError):
            pass # File might be empty or writing in progress
            
    # Load Original
    original_data = None
    if os.path.exists(original_file):
        try:
            with open(original_file, 'r') as f:
                data = json.load(f)
                original_data = np.array(data["original_data"])
        except (json.JSONDecodeError, ValueError):
            pass

    # Load Latent
    latent_vector = None
    if os.path.exists(latent_file):
        try:
            with open(latent_file, 'r') as f:
                data = json.load(f)
                latent_vector = data.get("latent_embeddings")
        except (json.JSONDecodeError, ValueError):
            pass

    # Load Logs
    logs = []
    logs_file = os.path.join(dataset_path, "logs.json")
    if os.path.exists(logs_file):
        try:
             with open(logs_file, 'r') as f:
                 logs = json.load(f)
        except:
             pass

    return df, synthetic_data, synth_meta, original_data, latent_vector, logs

def compute_quality_metrics(real, synth):
    """Computes research-grade quality metrics for dashboard/report."""
    metrics = {}
    
    # Flatten: (Batch * Time, Sensors)
    real_flat = real.reshape(-1, real.shape[-1])
    synth_flat = synth.reshape(-1, synth.shape[-1])
    
    # 1. Mean & Variance Similarity
    real_mean = np.mean(real_flat, axis=0)
    synth_mean = np.mean(synth_flat, axis=0)
    metrics['mean_mae'] = np.mean(np.abs(real_mean - synth_mean))
    
    real_var = np.var(real_flat, axis=0)
    synth_var = np.var(synth_flat, axis=0)
    metrics['var_mae'] = np.mean(np.abs(real_var - synth_var))
    
    # 2. Wasserstein Distance (averaged across sensors)
    wd_scores = []
    for i in range(real_flat.shape[1]):
        wd = scipy.stats.wasserstein_distance(real_flat[:, i], synth_flat[:, i])
        wd_scores.append(wd)
    metrics['wasserstein_dist'] = np.mean(wd_scores)
    
    # 3. Correlation Matrix Similarity
    # Handle NaN/Inf in correlation
    real_corr = np.nan_to_num(np.corrcoef(real_flat, rowvar=False))
    synth_corr = np.nan_to_num(np.corrcoef(synth_flat, rowvar=False))
    
    corr_diff = np.abs(real_corr - synth_corr)
    metrics['corr_matrix_diff'] = np.mean(corr_diff)
    
    # 4. Computed Fidelity Score (Heuristic)
    # Higher is better. Based on WD and Corr.
    # Normalize WD roughly (assuming 0-1 range for data, WD might be small)
    # This is a research heuristic, explicitly stated.
    w_wd = 0.5
    w_corr = 0.5
    
    # Transform WD to score (0 to 1 scaling attempt)
    wd_score = max(0, 1.0 - metrics['wasserstein_dist']) 
    corr_score = max(0, 1.0 - metrics['corr_matrix_diff'])
    
    metrics['fidelity_score'] = (w_wd * wd_score + w_corr * corr_score) * 100
    
    return metrics, real_corr, synth_corr

def compute_drift_metrics(current_window, reference_window):
    """
    Computes distribution drift between a reference window (baseline) and current window.
    Uses Wasserstein distance as the drift score.
    """
    if len(current_window) == 0 or len(reference_window) == 0:
        return 0.0, False

    # Simple 1D drift on loss or aggregated feature
    score = scipy.stats.wasserstein_distance(current_window, reference_window)
    threshold = np.mean(reference_window) + 2 * np.std(reference_window) # Dynamic threshold
    
    is_drifting = score > (threshold * 0.5) # Heuristic sensitivity
    return score, is_drifting

def compute_latent_projection(latent_vectors, method='pca'):
    """
    Projects high-dim latent vectors to 2D for visualization.
    Defaults to PCA for speed/robustness.
    """
    from sklearn.decomposition import PCA
    from sklearn.manifold import TSNE
    
    if len(latent_vectors) < 3:
        return []

    # Take subset if too large
    data = np.array(latent_vectors)
    if len(data) > 1000:
        indices = np.random.choice(len(data), 1000, replace=False)
        data = data[indices]
    
    if method == 'tsne' and len(data) > 30:
        # t-SNE is slow, use only if explicitly requested and enough data
        model = TSNE(n_components=2, perplexity=min(30, len(data)-1), random_state=42)
        proj = model.fit_transform(data)
    else:
        # PCA Default
        model = PCA(n_components=2)
        proj = model.fit_transform(data)
        
    # Analyze clusters (simple k-means or heuristic bounding box)
    # For now, just return points with mock 'regime' based on quadrant for coloring
    results = []
    for i, point in enumerate(proj):
        x, y = point[0], point[1]
        
        # Heuristic regime detection based on position in latent space
        if x < -1: regime = "Degrading"
        elif x > 1: regime = "Critical"
        else: regime = "Normal"
        
        results.append({
            "x": float(x),
            "y": float(y),
            "cluster": regime, # Mapping regime to cluster for UI
            "regime": regime
        })
        
    return results
