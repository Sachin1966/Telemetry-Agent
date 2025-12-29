# Autonomous System Telemetry Learning & Generation Agent

## 1. Project Overview
This project operates as a backend machine learning agent designed to autonomously learn the latent structure of complex system telemetry data. Functioning as a continuously running service, the agent ingests streaming time-series data, learns its statistical properties using unsupervised deep generative models, and generates high-fidelity synthetic telemetry on demand. This is a pure generation and representation learning system, distinct from predictive maintenance or anomaly detection tools.

## 2. Problem Statement
In mission-critical industries such as aerospace, manufacturing, and utilities, high-quality telemetry data is often scarce, proprietary, or privacy-restricted. This scarcity hinders the robust testing of monitoring systems, the simulation of edge cases, and the training of downstream machine learning models. Generating realistic synthetic data that preserves the temporal correlations of complex sensor arrays is a significant engineering challenge that this agent addresses.

## 3. What is Telemetry Data?
Telemetry data consists of automatic measurements and transmission of data from remote sources. In the context of this project, it refers to time-series streams of numerical sensor readings—such as engine RPM, temperature, pressure, voltage levels, and vibration metrics. These data points collectively describe the physical state of a machine or system over time.

## 4. Solution Overview
The agent addresses the data scarcity problem by deploying an unsupervised autonomous learner. It connects to a continuous data stream, updates its internal mathematical understanding of "normal" system behavior, and provides an interface to generate infinite amounts of statistically similar synthetic data. Uniquely, it handles multiple datasets simultaneously, maintaining isolated learning states for each without cross-contamination.

## 5. System Architecture
The system follows a modular, backend-first architecture designed for autonomy:

`Dataset Source` → `Data Streamer` → `LSTM-VAE Model` → `Latent Space Sampling` → `Decoder` → `Synthetic Output`

- **Backend**: A python-based autonomous agent loop that handles data ingestion, training, and state management.
- **Frontend**: A Streamlit dashboard for real-time monitoring and generation control.
- **Storage**: Standardized JSON and CSV outputs for generated data and learned embeddings.

## 6. Workflow (Step-by-Step)
1. **Ingestion**: The agent scans the `dataset/` directory and automatically loads all valid time-series datasets.
2. **Streaming**: Data is streamed batch-by-batch to simulate real-time telemetry ingestion.
3. **Preprocessing**: Raw data is normalized to ensure consistent model performance.
4. **Learning Phase**: An LSTM-Variational Autoencoder (LSTM-VAE) processes each batch to minimize reconstruction loss and KL divergence.
5. **Latent Representation**: The model compresses high-dimensional sensor data into a compact latent embedding.
6. **Generation Phase**: Upon external trigger, the agent samples from the learned latent space and decodes these samples into new time-series sequences.
7. **Output**: All artifacts are saved to disk and visualized via the dashboard.

## 7. Machine Learning Approach
The core approach is **Unsupervised Learning**. The system does not rely on labels, failure targets, or operational logs. Instead, it learns the underlying probability distribution of the sensor data. By optimizing for reconstruction quality and latent space regularity, the model captures the complex, non-linear relationships between different sensors over time without human supervision.

## 8. Algorithm Used
**Long Short-Term Memory Variational Autoencoder (LSTM-VAE)**
- **Encoder**: An LSTM network that compresses a sequence of sensor readings into a mean and variance vector.
- **Latent Space**: A lower-dimensional Gaussian distribution sampled using the reparameterization trick.
- **Decoder**: An LSTM network that reconstructs the original sensor sequence from the sampled latent vector.

This architecture is specifically chosen for its ability to model temporal dependancies (via LSTM) and generative properties (via VAE).

## 9. Real-Time Data Support
The system includes a dedicated `DataStreamer` module that simulates the arrival of real-time data batches. Unlike static file processing, this design creates a loop that mimics a live production environment. The agent must process data as it arrives, ensuring the system is capable of continuous operation.

## 10. Agent Behavior
The agent operates in a continuous autonomous loop with defined states:
- **LEARNING**: The default state where the model updates its weights based on incoming data batches.
- **GENERATING**: A specific state triggered by a user request (via the dashboard) to produce synthetic artifacts.
- **IDLE**: The state when waiting for new data streams.
- **ERROR**: A fallback state for handling operational exceptions.

## 11. Outputs of the System
For each dataset, the agent produces the following discrete outputs:
- **Synthetic Telemetry**: JSON files containing generated time-series sequences that match the statistical properties of the original data.
- **Latent Embeddings**: JSON files containing the compressed vector representations.
- **Visualization**: Real-time graphs and heatmaps rendered on the monitoring dashboard.

## 12. Web Dashboard (Frontend)
A Streamlit-based interface provides observability into the backend agent.
- **Loss Curves**: Visualizes the training stability (Reconstruction Loss vs. Iteration).
- **KL Divergence**: Tracks the disentanglement of the latent space.
- **Synthetic Heatmaps**: a visual comparison of generated sensor values.
*Note: The dashboard is strictly for monitoring; the agent's logic runs independently.*

## 13. Production-Grade Features (New)
To demonstrate real-world readiness, the agent has been enhanced with:

1.  **Data Export**:
    - Users can now **download synthetic data** as CSV or JSON directly from the dashboard.
    - Exported data is the *actual* output from the generative model, ensuring transparency.

2.  **Generation Summary Panel**:
    - Post-generation metrics are displayed instantly:
        - **Samples Generated**: Count of new sequences.
        - **Latent Dimensions**: Size of the compressed feature space.
        - **Generation Time**: Precise latency (e.g., `0.03s`).

3.  **Fidelity Score**:
    - A "Synthetic Quality Score" (e.g., `92.5%`) is computed by comparing statistical properties (mean, std dev) of the generated batch against the original data snapshot.

4.  **Side-by-Side Verification**:
    - **Interactive Heatmaps** allow direct visual comparison of Original vs. Synthetic sensor patterns (Pattern Preservation).

5.  **Agent Activity Log**:
    - A real-time timeline tracks all state transitions (`LEARNING` → `GENERATING` → `COMPLETED`), proving the autonomous nature of the system.

6.  **Multi-Dataset Scalability**:
    - The "Control Plane" has been decoupled from the "Data Plane", allowing the agent to service generation triggers for **any dataset** (e.g., FD001, FD003, FD004) instantly, regardless of data stream status.

## 14. Technologies Used
- **Language**: Python 3.9+
- **Deep Learning**: PyTorch (LSTM, VAE)
- **Data Manipulation**: Pandas, NumPy
- **Visualization**: Streamlit, Plotly
- **Architecture**: Asynchronous Agent Pattern

## 15. Real-World Use Cases
- **System Stress Testing**: Generating extreme volumes of plausible sensor data to test data pipelines.
- **Simulation**: Creating "digital twins" of machinery for operator training scenarios.
- **Privacy-Safe Data Sharing**: Sharing synthetic datasets that maintain statistical fidelity without exposing proprietary raw data.
- **ML Pipeline Validation**: validating ingestion pipelines using infinite streams of generated data.

## 16. What This Project Is NOT
- **Not Prediction**: It does not forecast future sensor values or RUL (Remaining Useful Life).
- **Not Anomaly Detection**: It does not classify states as "healthy" or "faulty".
- **Not Rule-Based**: It relies entirely on learned representations, not hardcoded thresholds.
- **Not a Chatbot**: It uses generative AI for signals, not language (RAG/LLM).

## 17. How to Run the Project
1. **Setup Environment**:
   ```bash
   python -m venv .venv
   source .venv/bin/activate  # or .venv\Scripts\activate on Windows
   pip install -r requirements.txt
   ```
2. **Prepare Data**:
   Place numeric time-series files (space-separated or CSV) in the `agent/dataset/` directory.
   
3. **Run the Agent (Backend)**:
   ```bash
   python agent/main_agent_loop.py
   ```
   
4. **Run the Dashboard (Frontend)**:
   ```bash
   streamlit run agent/dashboard.py
   ```

## 18. New Research & Reporting Capabilities (Latest)
To support rigorous reliability engineering and interpretability, the following advanced modules have been integrated:

### A. Live Operational Reporting
- **Real-Time Agent Log**: A dynamic HTML/Markdown report (`live_report.md`) generated autonomously by the agent.
- **Adaptive Reasoning**: The agent explains *why* it made a learning decision (e.g., "Loss spike detected due to distribution shift").
- **Visual Evidence**: 3-Panel plots (Loss, KL Divergence, Stability) are embedded directly into the report every 50 iterations.
- **Stability Logic**: Explicit "Stability Evaluation" entries triggered by convergence thresholds ($\epsilon$).

### B. Research-Grade Dashboard Modules
1. **Synthetic Data Quality**: Automates calculation of Fidelity Scores, Wasserstein Distance, and Correlation Matrix differences.
2. **Ablation Study**: Allows side-by-side comparison of model configurations (e.g., Latent Dim 2 vs 10).
3. **Latent Space Interpretability**: PCA-based 2D scatter plots to visualize the manifold structure of the learned embeddings.
4. **Generalization Analysis**: Computes distribution shifts between Source and Target datasets to assess transfer learning potential.

### C. Automated Technical Report
- **"One-Click" Report Generation**: Instantly compiles a comprehensive 20-section "Detailed Technical Report" covering all active datasets.
- **Content**: Includes abstract, methodology, results, and metric tables, formatted for immediate stakeholder review.

## 19. Project Status
**COMPLETE & ENHANCED**. The system now includes industrial-grade interpretability, automated reporting, and robust autonomous decision-making logic.

## 20. Conclusion
The "Autonomous System Telemetry Learning & Generation Agent" represents a mature application of generative AI to industrial time-series problems. By focusing on unsupervised representation learning, it solves the fundamental challenge of data scarcity and simulation, demonstrating advanced ML engineering capabilities suitable for real-world deployment.
