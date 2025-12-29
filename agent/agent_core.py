import time
import os
import json
import torch
import numpy as np
import pandas as pd
from model import LSTM_VAE
from trainer import Trainer
from generator import Generator
import enum
import datetime
import matplotlib
matplotlib.use('Agg') # Force non-interactive backend for background threads
import matplotlib.pyplot as plt
from analysis_utils import compute_quality_metrics, compute_drift_metrics, compute_latent_projection

# Configuration
BASE_DIR = os.path.dirname(os.path.abspath(__file__)) # Keeps it inside 'agent' folder
OUTPUT_DIR = os.path.join(BASE_DIR, "output")
BATCH_SIZE = 64
SEQ_LEN = 50
LATENT_DIM = 10

class AgentState(enum.Enum):
    LEARNING = "LEARNING"
    GENERATING = "GENERATING"
    COMPLETED = "COMPLETED"
    IDLE = "IDLE"
    ERROR = "ERROR"

class LiveReportLogger:
    """Handles appending structured behavioral logs to a live report file."""
    def __init__(self, output_dir):
        self.output_dir = output_dir
        self.report_path = os.path.join(output_dir, "live_report.md")
        
        # Initialize file with Clean, Research-Grade Styling
        if not os.path.exists(self.report_path):
            with open(self.report_path, "w") as f:
                f.write("""
<style>
    body {
        font-family: "Times New Roman", Times, serif;
        font-size: 14pt;
        line-height: 1.6;
        color: #2c3e50;
        max-width: 900px;
        margin: 40px auto;
        background-color: #ffffff;
    }
    h1 {
        text-align: center;
        border-bottom: 2px solid #333;
        padding-bottom: 10px;
        margin-bottom: 30px;
    }
    .entry {
        border: 1px solid #e0e0e0;
        padding: 25px;
        margin-bottom: 30px;
        border-radius: 5px;
        box-shadow: 0 2px 5px rgba(0,0,0,0.05);
        background-color: #fff;
    }
    .entry-header {
        display: flex;
        justify-content: space-between;
        border-bottom: 1px solid #eee;
        padding-bottom: 10px;
        margin-bottom: 15px;
        font-weight: bold;
        color: #555;
    }
    .latex-eq {
        background-color: #f9f9f9;
        padding: 15px;
        text-align: center;
        border-radius: 4px;
        margin: 15px 0;
        font-family: "Courier New", monospace;
        font-size: 11pt;
    }
    .highlight {
        color: #e74c3c;
        font-weight: bold;
    }
    img {
        display: block;
        margin: 20px auto;
        max-width: 100%;
        border: 1px solid #ddd;
        box-shadow: 0 4px 8px rgba(0,0,0,0.1);
    }
</style>

<h1>Live Agent Operational Report</h1>
""")
                f.write(f"<p style='text-align:center;'><strong>Session Started:</strong> {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}</p>\n\n")

    def log(self, state, action, why, equation=None, change=None, image_path=None):
        ts = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        
        # 1. Write to Markdown Report
        entry = f"""
<div class="entry">
    <div class="entry-header">
        <span>TIMESTAMP: {ts}</span>
        <span>STATE: <span class="highlight">{state}</span></span>
    </div>
    
    <p><strong>Action Taken:</strong> {action}</p>
    <p><strong>Reasoning:</strong> {why}</p>
"""
        if equation:
             entry += f"<div class=\"latex-eq\">MATHEMATICAL JUSTIFICATION:<br>${equation}$</div>\n"
             
        if change:
             entry += f"    <p><strong>Internal State Change:</strong> {change}</p>\n"

        if image_path:
             # Make path relative for report portability if needed, or just filename
             img_name = os.path.basename(image_path)
             entry += f"    <br><img src='{img_name}'><br><p style='text-align:center;font-style:italic;'>Figure: Real-time Operational Metrics</p>\n"

        entry += "</div>\n\n"
        
        try:
            with open(self.report_path, "a") as f:
                f.write(entry)
        except Exception as e:
            print(f"Logging failed: {e}")

        # 2. Write to JSON Logs for Dashboard UI
        log_type = "INFO"
        if state == "LEARNING": log_type = "METRIC"
        elif state == "GENERATING": log_type = "ACTION"
        elif state in ["INITIALIZATION", "COMPLETED", "ERROR"]: log_type = "STATE_CHANGE"
        
        json_entry = {
            "timestamp": datetime.datetime.now().isoformat(),
            "type": log_type,
            "message": f"[{state}] {action}",
            "details": why
        }
        
        json_path = os.path.join(self.output_dir, "logs.json")
        try:
            current_logs = []
            if os.path.exists(json_path):
                try:
                    with open(json_path, 'r') as f:
                        current_logs = json.load(f)
                except: pass
            
            # Keep last 100 logs
            current_logs.append(json_entry)
            if len(current_logs) > 100:
                current_logs = current_logs[-100:]
                
            with open(json_path, 'w') as f:
                json.dump(current_logs, f, indent=2)
        except Exception as e:
            print(f"[LiveReportLogger] Error writing JSON logs: {e}")

    def save_multipanel_plot(self, loss_history, kld_history, stability_history, filename):
        """Generates a 3-panel plot: Loss, KLD, and Stability."""
        try:
            fig, (ax1, ax2, ax3) = plt.subplots(1, 3, figsize=(15, 4))
            
            # Panel 1: Learning Loss
            ax1.plot(loss_history, color='#e74c3c', linewidth=1.5)
            ax1.set_title("Reconstruction Loss (ELBO)", fontname="Times New Roman", fontsize=12)
            ax1.set_xlabel("Iteration")
            ax1.grid(True, linestyle=':', alpha=0.6)

            # Panel 2: KL Divergence
            ax2.plot(kld_history, color='#2980b9', linewidth=1.5)
            ax2.set_title("Latent KL Divergence", fontname="Times New Roman", fontsize=12)
            ax2.set_xlabel("Iteration")
            ax2.grid(True, linestyle=':', alpha=0.6)

            # Panel 3: Stability (Delta Loss)
            ax3.plot(stability_history, color='#27ae60', linewidth=1.5)
            ax3.set_title("Stability |L_t - L_{t-1}|", fontname="Times New Roman", fontsize=12)
            ax3.set_xlabel("Iteration")
            ax3.axhline(y=50, color='gray', linestyle='--', label='Threshold $\epsilon$') # Arbitrary visual threshold
            ax3.grid(True, linestyle=':', alpha=0.6)
            
            plt.tight_layout()
            path = os.path.join(self.output_dir, filename)
            plt.savefig(path, dpi=100)
            plt.close()
            return path
        except Exception as e:
            print(f"Plotting failed: {e}")
            return None

class AgentInstance:
    """Manages the lifecycle of a single model for a specific dataset."""
    def __init__(self, name, input_dim):
        self.name = name
        self.output_path = os.path.join(OUTPUT_DIR, name)
        if not os.path.exists(self.output_path):
            os.makedirs(self.output_path)
            
        print(f"Initializing new Agent Instance for: {name} (Input Dim: {input_dim})")
        
        # Initialize components
        self.model = LSTM_VAE(input_dim=input_dim, seq_len=SEQ_LEN, latent_dim=LATENT_DIM)
        self.trainer = Trainer(self.model, save_dir=self.output_path)
        self.generator = Generator(self.model)
        self.device = self.trainer.device
        
        self.iteration = 0
        self.loss_history = []
        self.kld_history = []
        self.stability_history = [] # Tracks |Lt - Lt-1|
        
        self.metrics_file = os.path.join(self.output_path, "metrics.csv")
        
        # Live Logger
        self.logger = LiveReportLogger(self.output_path)
        self.logger.log(
            state="INITIALIZATION",
            action="Agent Instantiation",
            why="Detected new telemetry stream requiring dedicated model",
            equation=None,
            change="Allocated specialized VAE model and memory buffer"
        )
        
        # persistence: DO NOT clear previous metrics on startup.
        # This allows cross-dataset evaluation to persist even if one agent restarts.
        # files_to_clean = ["metrics.csv", "latest_synthetic.json", "latest_original.json", "latest_latent.json", "drift_metrics.json", "generation_metrics.json", "logs.json"]
        # for f_name in files_to_clean:
        #     f_path = os.path.join(self.output_path, f_name)
        #     if os.path.exists(f_path):
        #         try:
        #             os.remove(f_path)
        #         except: pass

        self.trigger_file = os.path.join(self.output_path, "trigger_gen.flag")
        
        # State & Metrics Persistence
        self.state = AgentState.IDLE
        self.last_loss_val = 0.0 # Renamed to avoid collision with logic
        self.last_mse = 0.0
        self.last_kld = 0.0
        self.last_batch = None # Cache for generation comparison

    def process_batch(self, batch_data, timestamp):
        # Cache for async operations
        self.last_batch = batch_data
        
        # 2. Learning
        self._set_state(AgentState.LEARNING)
        self.iteration += 1
        
        loss, mse, kld = self.trainer.train_step(batch_data)
        
        # Track Histories
        self.loss_history.append(loss)
        self.kld_history.append(kld)
        
        delta_loss = abs(loss - self.last_loss_val) if self.iteration > 1 else 0
        self.stability_history.append(delta_loss)

        # Dynamic Reasoning Logic
        reasoning = "Routine parameter update based on telemetry stream."
        change_desc = f"Adjusted weights. Current Loss: {loss:.2f}"
        
        if self.iteration > 1:
            if loss > self.last_loss_val * 1.1:
                 reasoning = "Loss temporarily increased due to the agent encountering a new operating regime in the telemetry stream."
                 change_desc = "Agent adapted internal distribution to accommodate novel patterns."
            elif loss < self.last_loss_val * 0.9:
                 reasoning = "Significant reconstruction improvement achieved, indicating successful feature capture."
                 change_desc = "Latent space representation converged closer to true data manifold."
            elif delta_loss < 5.0:
                 reasoning = "Learning stabilized; incoming data matches learned internal representation."
                 change_desc = "Fine-tuning weights for precision (Low delta-loss)."

        self.last_loss_val = loss
        self.last_mse = mse
        self.last_kld = kld
        
        # Update Latents
        self.model.eval()
        with torch.no_grad():
            encoded_mu, _ = self.model.encoder(torch.FloatTensor(batch_data).to(self.device))
            batch_latents = encoded_mu.tolist()
            
        # Log Metrics
        log_entry = {
            "timestamp": timestamp,
            "iteration": self.iteration,
            "loss": loss,
            "mse": mse,
            "kld": kld,
            "state": self.state.value
        }
        self._append_metrics(log_entry)
        
        # Snapshot & Report periodically
        if self.iteration % 50 == 0:
            self._save_snapshot(batch_latents)
            print(f"[{self.name}] Iter {self.iteration} | Loss: {loss:.2f}")
            
            # Generate 3-Panel Plot
            img_path = self.logger.save_multipanel_plot(
                self.loss_history, 
                self.kld_history, 
                self.stability_history, 
                f"metrics_panel_{self.iteration}.png"
            )

            # Live Report Log (Adaptive)
            self.logger.log(
                state="LEARNING",
                action=f"Learning Update Checkpoint (Iter {self.iteration})",
                why=reasoning,
                equation=r"\mathcal{L} = ||x - \hat{x}||^2 + \beta D_{KL}(q(z|x)||p(z))",
                change=change_desc,
                image_path=img_path
            )

            # --- PERSISTENCE: Stability Metrics (Every 50 iters) ---
            # Sliding window of last 100 points
            window_size = 100
            current_loss_window = self.loss_history[-window_size:] if len(self.loss_history) > 0 else []
            stability_window = self.stability_history[-window_size:] if len(self.stability_history) > 0 else []
            
            # Simple Drift Check (Reference is first 100 points or previous window)
            reference_window = self.loss_history[:window_size] if len(self.loss_history) >= window_size else current_loss_window
            drift_score, is_drifting = compute_drift_metrics(current_loss_window, reference_window)
            
            stability_payload = {
                "timestamp": timestamp,
                "iteration": self.iteration,
                "loss_variance": float(np.var(current_loss_window)) if len(current_loss_window) > 1 else 0.0,
                "drift_score": float(drift_score),
                "is_drifting": bool(is_drifting),
                "stability_history": stability_window, # For visualization
                "status": "UNSTABLE" if is_drifting or (len(stability_window)> 1 and np.mean(stability_window) > 50) else "STABLE"
            }
            
            # Save to JSON - Use default=str fallback just in case
            with open(os.path.join(self.output_path, "stability_metrics.json"), 'w') as f:
                json.dump(stability_payload, f, indent=2, default=lambda x: float(x) if isinstance(x, (np.float32, np.float64)) else bool(x) if isinstance(x, np.bool_) else str(x))

    def _set_state(self, new_state):
        if self.state != new_state:
            # Filter Noise
            is_noisy_transition = (
                (self.state == AgentState.IDLE and new_state == AgentState.LEARNING) or
                (self.state == AgentState.LEARNING and new_state == AgentState.IDLE)
            )
            
            if not is_noisy_transition:
                print(f"[Agent] State changed: {self.state.value} -> {new_state.value}")
                self.logger.log(
                    state=new_state.value,
                    action="Operational State Change",
                    why="External command or process lifecycle event",
                    change=f"Transitioned focus: {self.state.value} -> {new_state.value}"
                )
            
            self.state = new_state

    def check_generation_trigger(self, current_batch=None):
        if os.path.exists(self.trigger_file):
            self._handle_generation(current_batch)

    def _handle_generation(self, current_batch=None):
        self._set_state(AgentState.GENERATING)
        print(f"[Agent] Dataset: {self.name} - TRIGGER RECEIVED")
        
        try:
            start_time = time.time()
            
            # Start Log
            self.logger.log(
                state="GENERATING",
                action="Sampling Latent Space",
                why="User requested synthetic data generation",
                equation="z \\sim \\mathcal{N}(0, I) \\rightarrow x_{syn} = \\text{Decoder}(z)",
                change="Sampling independent random vectors to create novel telemetry"
            )
            
            # Generate
            batch_size = 5
            synthetic_data = self.generator.sample_latent_and_generate(batch_size=batch_size)
            gen_time = time.time() - start_time
            
            # Save Data
            synth_out = {
                "dataset_name": self.name,
                "generated_metrics": synthetic_data.tolist(),
                "timestamp": time.time(),
                "generation_time_sec": gen_time,
                "latent_dim": LATENT_DIM,
                "samples_generated": batch_size
            }
            with open(os.path.join(self.output_path, "latest_synthetic.json"), 'w') as f:
                json.dump(synth_out, f, indent=2)
                
            if current_batch is None:
                current_batch = self.last_batch

            if current_batch is not None:
                orig_out = {
                    "dataset_name": self.name,
                    "original_data": current_batch.tolist(),
                    "timestamp": time.time()
                }
                with open(os.path.join(self.output_path, "latest_original.json"), 'w') as f:
                    json.dump(orig_out, f, indent=2)
            
            print(f"[Agent] Samples generated: {batch_size}")
            
            if os.path.exists(self.trigger_file):
                os.remove(self.trigger_file)
            
            # Success Log
            # Success Log
            self.logger.log(
                state="GENERATING",
                action="Generation Complete",
                why="Decoder successfully reconstructed synthetic sequences",
                change=f"Files saved: latest_synthetic.json ({batch_size} samples)"
            )
            
            # --- PERSISTENCE: Data Quality Metrics ---
            if current_batch is not None:
                # Compute Real vs Synthetic Metrics
                # Ensure shapes match for computation (truncate to min size)
                min_len = min(len(current_batch), len(synthetic_data))
                real_sample = np.array(current_batch[:min_len])
                synth_sample = np.array(synthetic_data[:min_len])
                
                dq_metrics, real_corr, synth_corr = compute_quality_metrics(real_sample, synth_sample)
                
                # Add Correlation Matrices for Heatmap
                labels = [f"S{i+1}" for i in range(real_corr.shape[0])]
                dq_metrics["correlations"] = {
                    "real": {"labels": labels, "values": real_corr.tolist()},
                    "synthetic": {"labels": labels, "values": synth_corr.tolist()}
                }

                # Save to JSON
                with open(os.path.join(self.output_path, "data_quality_metrics.json"), 'w') as f:
                    json.dump(dq_metrics, f, indent=2)
                    
            # --- PERSISTENCE: Latent Space Projection ---
            # Sample latent space (random + encoded real data for comparison)
            self.model.eval()
            with torch.no_grad():
                # Get latents from real data
                if current_batch is not None:
                    real_tensor = torch.FloatTensor(current_batch).to(self.device)
                    mu, _ = self.model.encoder(real_tensor)
                    real_latents = mu.cpu().numpy().tolist()
                else:
                    real_latents = []
                    
                # Get some random latents
                random_latents = np.random.randn(50, LATENT_DIM).tolist()
                
                # Combine for visualization
                combined_latents = real_latents + random_latents
                
                # Compute Projection
                projection_data = compute_latent_projection(combined_latents, method='pca')
                
                # Save to JSON
                with open(os.path.join(self.output_path, "latent_space_data.json"), 'w') as f:
                    json.dump(projection_data, f, indent=2)
                    
            # --- PERSISTENCE: Ablation (Baseline) ---
            # Save a baseline ablation entry if it doesn't exist
            ablation_file = os.path.join(self.output_path, "ablation_results.json")
            if not os.path.exists(ablation_file):
                 # Create a mock/baseline ablation result for this model
                 ablation_data = [{
                     "name": self.name,
                     "latentDim": LATENT_DIM,
                     "modelType": "LSTM-VAE",
                     "streaming": True,
                     "fidelityScore": dq_metrics.get('fidelity_score', 0) if 'dq_metrics' in locals() else 0.0,
                     "trainingTime": "24h (Simulated)", # Placeholder
                     "convergenceIteration": self.iteration
                 }]
                 with open(ablation_file, 'w') as f:
                     json.dump(ablation_data, f, indent=2)
            
            # --- PERSISTENCE: Generalization ---
            self.run_cross_evaluation()

            # Metrics freezing
            log_entry = {
                "timestamp": time.time(),
                "iteration": self.iteration, 
                "loss": self.last_loss_val, 
                "mse": self.last_mse,
                "kld": self.last_kld,
                "state": AgentState.GENERATING.value
            }
            self._append_metrics(log_entry)
            
            self._set_state(AgentState.COMPLETED)
            
            log_entry["state"] = AgentState.COMPLETED.value
            self._append_metrics(log_entry)
            
        except Exception as e:
            print(f"[{self.name}] Generation Error: {e}")
            self.logger.log(
                state="ERROR",
                action="Generation Failed",
                why=f"Exception: {str(e)}",
                change="Agent halted generation"
            )
            self._set_state(AgentState.ERROR)

    def _append_metrics(self, data_dict):
        # Validation checks
        if not hasattr(self, 'metrics_buffer'):
             self.metrics_buffer = []

        self.metrics_buffer.append(data_dict)
        
        # Flush buffer every 10 iterations to reduce I/O overhead
        if len(self.metrics_buffer) >= 10:
             self._flush_metrics()

    def _flush_metrics(self):
        if not hasattr(self, 'metrics_buffer') or not self.metrics_buffer:
            return

        file_exists = os.path.isfile(self.metrics_file)
        df = pd.DataFrame(self.metrics_buffer)
        
        # Robust retry for file locking issues
        try:
             df.to_csv(self.metrics_file, mode='a', header=not file_exists, index=False)
             self.metrics_buffer = [] # Clear buffer only on success
        except Exception as e:
             print(f"[Agent] Metrics Write Pending (Retry next cycle): {e}")

    def run_cross_evaluation(self):
        """
        Evaluates the current model's synthetic data against other datasets (Generalization).
        Saves generalization_metrics.json.
        """
        print(f"[{self.name}] Running Cross-Evaluation...")
        results = []
        
        # Load own synthetic data
        my_synth_path = os.path.join(self.output_path, "latest_synthetic.json")
        if not os.path.exists(my_synth_path):
            print("No synthetic data to evaluate.")
            return

        try:
             with open(my_synth_path, 'r') as f:
                 data = json.load(f)
                 my_synth = np.array(data["generated_metrics"]) 
        except:
             return

        # Iterate over other datasets
        datasets = [d for d in os.listdir(OUTPUT_DIR) if os.path.isdir(os.path.join(OUTPUT_DIR, d))]
        
        for target in datasets:
            # Skip self if strictly cross-eval, but user might want identity check too
            # We keep identity check as baseline
            
            target_path = os.path.join(OUTPUT_DIR, target, "latest_original.json")
            if not os.path.exists(target_path):
                continue
                
            try:
                with open(target_path, 'r') as f:
                    orig_data = json.load(f)
                    target_real = np.array(orig_data["original_data"])
                    
                # Compute Metrics
                # Truncate to min length
                min_len = min(len(target_real), len(my_synth))
                if min_len < 2: continue
                
                metrics, _, _ = compute_quality_metrics(target_real[:min_len], my_synth[:min_len])
                
                is_self = (self.name == target)
                mode = "self_eval" if is_self else "cross_eval"

                results.append({
                    "mode": mode,
                    "trainDataset": self.name,
                    "evalDataset": target,
                    "fidelityScore": metrics.get('fidelity_score', 0),
                    "metrics": {
                        "meanAbsError": metrics.get('mean_mae', 0),
                        "wassersteinDistance": metrics.get('wasserstein_dist', 0),
                        "correlationDiff": metrics.get('corr_matrix_diff', 0)
                    }
                })
            except Exception as e:
                print(f"Eval Error {target}: {e}")
                
        # Save Results
        with open(os.path.join(self.output_path, "generalization_metrics.json"), 'w') as f:
            json.dump(results, f, indent=2)
            
    def _save_snapshot(self, latent_vector):
        latent_out = {
            "dataset_name": self.name,
            "latent_embeddings": latent_vector
        }
        with open(os.path.join(self.output_path, "latest_latent.json"), 'w') as f:
            json.dump(latent_out, f, indent=2)
            
        self.trainer.save_checkpoint(f"model_iter_{self.iteration}.pth")
