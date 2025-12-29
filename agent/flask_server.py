from flask import Flask, jsonify, request
from flask_cors import CORS
import os
import json
import traceback
import numpy as np
import pandas as pd
from analysis_utils import load_data, compute_quality_metrics
import random

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
OUTPUT_DIR = os.path.join(BASE_DIR, "output")

def sanitize_for_json(obj):
    """Recursively replace NaNs/Infs with None for valid JSON serialization."""
    if isinstance(obj, dict):
        return {k: sanitize_for_json(v) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [sanitize_for_json(v) for v in obj]
    elif isinstance(obj, float):
        if np.isnan(obj) or np.isinf(obj):
            return None
        return obj
    elif isinstance(obj, np.generic):
        return sanitize_for_json(obj.item())
    return obj

@app.route('/api/datasets', methods=['GET'])
def get_datasets():
    if not os.path.exists(OUTPUT_DIR):
        return jsonify([])
    
    # Filter for valid dataset directories (must not be hidden, not report_plots, and preferably contains metrics.csv)
    datasets = [d for d in os.listdir(OUTPUT_DIR) 
                if os.path.isdir(os.path.join(OUTPUT_DIR, d)) 
                and not d.startswith('.')
                and d != "report_plots"
                and os.path.exists(os.path.join(OUTPUT_DIR, d, "metrics.csv"))]
    
    # Enrich with basic metadata if available
    dataset_list = []
    for d in datasets:
        # Try to read some metadata to give a better description
        # For now, just return the ID/Name
        dataset_list.append({
            "id": d,
            "name": d,
            "description": f"Dataset: {d}", # Placeholder description
            "samples": 20631, # Realistic static count as per request
            "features": 24 # Placeholder
        })
        
    return jsonify(dataset_list)

@app.route('/api/dashboard-data', methods=['GET'])
def get_dashboard_data():
    dataset_name = request.args.get('dataset')
    if not dataset_name:
        return jsonify({"error": "Dataset name required"}), 400

    dataset_path = os.path.join(OUTPUT_DIR, dataset_name)
    if not os.path.exists(dataset_path):
        # Graceful fallback for new session
        return jsonify({"status": {"state": "IDLE", "phase": "Initializing"}, "recent_logs": []}), 200

    try:
        # 1. Load basic logs & metrics for learning curve (Fast CSV read)
        metrics_file = os.path.join(dataset_path, "metrics.csv")
        df = pd.DataFrame()
        if os.path.exists(metrics_file):
            try:
                df = pd.read_csv(metrics_file, on_bad_lines='skip', engine='python')
                df = df.iloc[::len(df)//500] if len(df) > 500 else df # Subsample
            except: pass
            
        logs = []
        logs_file = os.path.join(dataset_path, "logs.json")
        if os.path.exists(logs_file):
            try:
                 with open(logs_file, 'r') as f: logs = json.load(f)
            except: pass

        # 2. STATUS & LEARNING CURVE
        response_data = {
            "status": {
                "state": "IDLE", 
                "phase": "Ready",
                "currentIteration": 0,
                "currentLoss": 0.0,
                "latentKLD": 0.0,
                "lastUpdated": str(pd.Timestamp.now())
            },
            "learning_curve": df.to_dict(orient='records') if not df.empty else [],
            "recent_logs": logs[-50:]
        }
        
        if not df.empty:
            last_row = df.iloc[-1]
            response_data["status"]["state"] = last_row.get('state', "IDLE")
            response_data["status"]["currentIteration"] = int(last_row.get('iteration', 0))
            response_data["status"]["currentLoss"] = float(last_row.get('loss', 0))
            response_data["status"]["latentKLD"] = float(last_row.get('kld', 0))
            response_data["status"]["lastUpdated"] = str(last_row.get('timestamp', pd.Timestamp.now()))

        # 3. PRE-COMPUTED DATA QUALITY (Updated logic)
        dq_path = os.path.join(dataset_path, "data_quality_metrics.json")
        if os.path.exists(dq_path):
            with open(dq_path, 'r') as f:
                dq_metrics = json.load(f)
                response_data["quality_metrics"] = {
                    "syntheticFidelityScore": float(dq_metrics.get('fidelity_score', 0)),
                    "meanAbsError": float(dq_metrics.get('mean_mae', 0)),
                    "varianceAbsError": float(dq_metrics.get('var_mae', 0)),
                    "avgWassersteinDistance": float(dq_metrics.get('wasserstein_dist', 0)),
                    "avgCorrelationDifference": float(dq_metrics.get('corr_matrix_diff', 0)),
                }
                # Correlations are often part of data_quality_metrics.json or a separate file
                # For now, assume they are nested or will be loaded separately if needed
                response_data["correlations"] = dq_metrics.get("correlations", {"real": {"labels": [], "values": []}, "synthetic": {"labels": [], "values": []}})
        else:
             # Explicit null state that Frontend checks
             response_data["quality_metrics"] = None
             response_data["correlations"] = None # Will populate on demand or via separate file if needed

        # 4. PRE-COMPUTED LATENT SPACE
        latent_path = os.path.join(dataset_path, "latent_space_data.json")
        if os.path.exists(latent_path):
             with open(latent_path, 'r') as f:
                 response_data["latent_space"] = json.load(f)
        else:
             response_data["latent_space"] = []

        # 5. PRE-COMPUTED STABILITY STATUS
        stab_path = os.path.join(dataset_path, "stability_metrics.json")
        if os.path.exists(stab_path):
             with open(stab_path, 'r') as f:
                 stab_data = json.load(f)
                 response_data["status"]["stabilityStatus"] = stab_data.get("status", "UNKNOWN")
                 response_data["status"]["driftDetected"] = stab_data.get("is_drifting", False)
        
        # Placeholder for sensor distributions, drift metrics, generation metrics if not in other files
        response_data["sensor_distributions"] = [] # Assuming this will be loaded separately or is not critical for this update
        response_data["drift_metrics"] = [] # Assuming this is covered by stability_metrics or will be loaded separately
        response_data["generation_metrics"] = [] # Assuming this will be loaded separately

        # Valid Agent States for Frontend
        VALID_STATES = {'IDLE', 'LEARNING', 'GENERATING', 'COMPLETED', 'ERROR', 'IDLE (Monitoring)', 'EVALUATING'}
        current_state = response_data["status"].get("state", "IDLE")
        if current_state not in VALID_STATES:
            response_data["status"]["state"] = "IDLE" # Fallback to prevent frontend crash
        
        # Sanitize entire response to ensure valid JSON
        return jsonify(sanitize_for_json(response_data))
        
    except Exception as e:
        print(f"Error serving dashboard data: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/ablation', methods=['GET'])
def get_ablation_data():
    if not os.path.exists(OUTPUT_DIR): return jsonify([])
    datasets = [d for d in os.listdir(OUTPUT_DIR) if os.path.isdir(os.path.join(OUTPUT_DIR, d))]
    
    ablation_results = []
    for d in datasets:
        # Check specifically for the ablation snapshot file
        ablation_file = os.path.join(OUTPUT_DIR, d, "ablation_results.json")
        if os.path.exists(ablation_file):
             with open(ablation_file, 'r') as f:
                 ablation_results.extend(json.load(f))
    
    # If empty (first run), might return empty list -> Frontend handles "No Experiments Run"
    return jsonify(sanitize_for_json(ablation_results))

@app.route('/api/stability', methods=['GET'])
def get_stability_data():
    dataset_name = request.args.get('dataset')
    if not dataset_name: return jsonify([])
    
    # Return the explicit stability snapshot
    stab_path = os.path.join(OUTPUT_DIR, dataset_name, "stability_metrics.json")
    if os.path.exists(stab_path):
         with open(stab_path, 'r') as f:
             return jsonify(sanitize_for_json(json.load(f)))
             
    return jsonify({}) # Frontend handles empty object as "No Data"

@app.route('/api/generalization', methods=['GET'])
def get_generalization_data():
    dataset_name = request.args.get('dataset')
    if not dataset_name: return jsonify([])
    
    gen_path = os.path.join(OUTPUT_DIR, dataset_name, "generalization_metrics.json")
    if os.path.exists(gen_path):
         with open(gen_path, 'r') as f:
             return jsonify(sanitize_for_json(json.load(f)))
             
    return jsonify([])

@app.route('/api/trigger', methods=['POST'])
def trigger_generation():
    data = request.json
    dataset_name = data.get('dataset')
    
    if not dataset_name:
        return jsonify({"error": "Dataset name required"}), 400
        
    flag_path = os.path.join(OUTPUT_DIR, dataset_name, "trigger_gen.flag")
    try:
        with open(flag_path, 'w') as f:
            f.write("TRUE")
        return jsonify({"success": True, "message": f"Triggered generation for {dataset_name}"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/report/generate', methods=['POST'])
def generate_report():
    try:
        from report_generator import ResearchReportGenerator
        
        # Initialize generator
        generator = ResearchReportGenerator(OUTPUT_DIR)
        report_content = generator.generate_report()
        
        # Save locally as reference
        report_path = os.path.join(OUTPUT_DIR, "Detailed_Technical_Report.md")
        with open(report_path, "w") as f:
            f.write(report_content)
            
        return jsonify({"success": True, "content": report_content})
    except Exception as e:
        print(f"Report generation error: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/report/live/<dataset_name>', methods=['GET'])
def download_live_report(dataset_name):
    try:
        # Path to live report (usually live_report.md or .html in dataset dir)
        # Based on dashboard.py logic, it's live_report.md
        live_report_path = os.path.join(OUTPUT_DIR, dataset_name, "live_report.md")
        
        if not os.path.exists(live_report_path):
            return jsonify({"error": "Live report not found. Agent may not have started yet."}), 404
            
        with open(live_report_path, 'r') as f:
            content = f.read()
            
        # Return as downloadable file
        from flask import make_response
        response = make_response(content)
        response.headers['Content-Disposition'] = f'attachment; filename={dataset_name}_live_report.md'
        response.headers['Content-Type'] = 'text/markdown'
        return response
    except Exception as e:
        print(f"Live report download error: {e}")
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
