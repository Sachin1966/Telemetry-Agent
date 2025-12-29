# --- Imports ---
import streamlit as st
import pandas as pd
import json
import os
import time
import plotly.graph_objects as go
import plotly.express as px
import numpy as np
import scipy.stats
from sklearn.decomposition import PCA
import google.generativeai as genai
from dotenv import load_dotenv

# Local Imports
from analysis_utils import load_data, compute_quality_metrics
from report_generator import ResearchReportGenerator

# --- Configuration ---
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUTPUT_DIR = os.path.join(BASE_DIR, "output")

st.set_page_config(
    page_title="Autonomous Telemetry Agent - Research Dashboard",
    layout="wide",
    initial_sidebar_state="expanded",
)

# --- CUSTOM CSS: THEME OVERHAUL ---


# --- Main App Logic ---

st.title("🤖 Autonomous System Telemetry Agent")
st.markdown("### Research & Evaluation Dashboard")

# Sidebar
st.sidebar.header("Control Panel")
page = st.sidebar.radio("Navigation", ["Dashboard", "AI Assistant"])
auto_refresh = st.sidebar.checkbox("Auto-Refresh (2s)", value=True)

# Dataset Selector
available_datasets = []
if os.path.exists(OUTPUT_DIR):
    available_datasets = [d for d in os.listdir(OUTPUT_DIR) if os.path.isdir(os.path.join(OUTPUT_DIR, d))]

if not available_datasets:
    st.sidebar.warning("No datasets found.")
    dataset_name = None
else:
    dataset_name = st.sidebar.selectbox("Select Target Dataset", available_datasets)
    st.sidebar.success(f"Active: {dataset_name}")

# Manual Trigger
st.sidebar.markdown("---")
if st.sidebar.button("⚡ Trigger Generation"):
    if dataset_name:
        flag_path = os.path.join(OUTPUT_DIR, dataset_name, "trigger_gen.flag")
        with open(flag_path, 'w') as f:
            f.write("TRUE")
        st.sidebar.success("Trigger sent!")

# Report Generation
st.sidebar.markdown("---")
st.sidebar.subheader("Reports")
st.sidebar.subheader("Reports")

# 1. Technical Research Report (Static)
# 1. Technical Research Report (Static)
if "report_content" not in st.session_state:
    st.session_state.report_content = None

if st.sidebar.button("📄 Generate Technical Report"):
    try:
        with st.spinner("Generating Research Report with Graphs..."):
            generator = ResearchReportGenerator(OUTPUT_DIR)
            content = generator.generate_report()
            
            # Save to file
            report_path = os.path.join(OUTPUT_DIR, "Detailed_Technical_Report.md")
            with open(report_path, "w") as f:
                f.write(content)
            
            st.session_state.report_content = content
            st.sidebar.success(f"Report Generated!")
    except Exception as e:
        st.sidebar.error(f"Generation Failed: {str(e)}")

if st.session_state.report_content:
    st.sidebar.download_button(
        label="📥 Download Technical Report",
        data=st.session_state.report_content,
        file_name="Autonomous_Agent_Technical_Report.md",
        mime="text/markdown"
    )

# 2. Live Agent Working Report (Dynamic)
if dataset_name:
    live_report_path = os.path.join(OUTPUT_DIR, dataset_name, "live_report.md")
    if os.path.exists(live_report_path):
        with open(live_report_path, "r") as f:
            live_report_content = f.read()
        
        # Add timestamp to force fresh download
        ts_str = int(time.time())
        
        st.sidebar.download_button(
            label="📥 Download Live Agent Ref",
            data=live_report_content,
            file_name=f"{dataset_name}_Live_Report_{ts_str}.html",
            mime="text/html",
            help="Downloads the real-time behavioral log. Opens in Browser for best viewing."
        )
    else:
        st.sidebar.info("No Live Report found. Run the agent to generate logs.")

# Use cached load_data from correct source
def get_dashboard_data(d_name):
    # Wrapper to maintain st.cache_data behavior if needed, 
    # but for now calling analysis_utils directly is fine, 
    # though we might lose caching unless we wrap it here or cache it there.
    # Let's wrap it to keep dashboard fast.
    return load_data(d_name, OUTPUT_DIR)

# --- Page: Dashboard ---
if page == "Dashboard" and dataset_name:
    
    # Load Main Data
    df, synth, meta, real, latent = get_dashboard_data(dataset_name)
    
    # Session State for Latent Space Accumulation
    if 'latent_history' not in st.session_state:
        st.session_state.latent_history = []
        
    if latent is not None:
        # Avoid huge duplicates, check last timestamp if possible, or just append and maintain set/size limit
        # Simple approach: Append and keep last 200 points
        st.session_state.latent_history.append({'dataset': dataset_name, 'vector': latent, 'ts': time.time()})
        if len(st.session_state.latent_history) > 500:
            st.session_state.latent_history.pop(0)

    # --- Helper: Check Orchestrator Health ---
    def get_orchestrator_status(d_name):
        # Check if metrics.csv is being updated
        if d_name:
            metrics_path = os.path.join(OUTPUT_DIR, d_name, "metrics.csv")
            if os.path.exists(metrics_path):
                mtime = os.path.getmtime(metrics_path)
                if time.time() - mtime < 10: # Updated in last 10 seconds
                    return "🟢 REQUIRED - ONLINE", "The Orchestrator is actively training this agent."
                else:
                    return "🟡 IDLE / STOPPED", "No recent activity detected. Agent might be paused or stopped."
        return "⚪ UNKNOWN", "Select a dataset."

    # Sidebar Status
    orch_status, orch_help = get_orchestrator_status(dataset_name)
    st.sidebar.markdown("---")
    st.sidebar.subheader("System Health")
    st.sidebar.markdown(f"**Orchestrator**: {orch_status}", help=orch_help)

    # Tabs
    tab1, tab2, tab3, tab4, tab5, tab6 = st.tabs([
        "Overview", 
        "Data Quality", 
        "Ablation", 
        "Stability", 
        "Generalization", 
        "Latent Space"
    ])
    
    # Common Plot Config for better exports
    PLOT_CONFIG = {
        'toImageButtonOptions': {
            'format': 'png', # one of png, svg, jpeg, webp
            'filename': 'custom_image',
            'height': 600,
            'width': 800,
            'scale': 2 # Multiply title/legend/axis/canvas sizes by this factor
        },
        'displaylogo': False
    }
    
    # --- Tab 1: Overview ---
    with tab1:
        st.subheader("System Status")
        col1, col2, col3, col4 = st.columns(4)
        
        state = "IDLE"
        if not df.empty and 'state' in df:
            last = df.iloc[-1]
            state = last.get('state', "UNKNOWN")
            col1.metric("State", state)
            col2.metric("Iteration", int(last.get('iteration', 0)))
            col3.metric("Current Loss", f"{last.get('loss', 0.0):.4f}")
            col4.metric("Latent KLD", f"{last.get('kld', 0.0):.4f}")
            
            st.divider()
            st.markdown("##### Real-Time Learning Curve")
            fig_lc = px.line(df, y='loss', title="Real-Time Learning Curve")
            fig_lc.update_layout(plot_bgcolor="white", paper_bgcolor="white") # Ensure white background for export
            st.plotly_chart(fig_lc, use_container_width=True, config=PLOT_CONFIG)
        else:
            st.info("Waiting for agent activity...")

    # --- Tab 2: Synthetic Data Quality ---
    with tab2:
        st.header("Synthetic Data Quality Evaluation")
        if real is not None and synth is not None:
            metrics, r_corr, s_corr = compute_quality_metrics(real, synth)
            
            # Key Score
            st.metric("Synthetic Fidelity Score", f"{metrics['fidelity_score']:.2f}%", help="Aggregated score based on Wasserstein Distance and Correlation alignment")
            
            # Detailed Metrics Table
            st.markdown("#### Quantitative Metrics")
            m_df = pd.DataFrame({
                "Metric": ["Mean ABS Error", "Variance ABS Error", "Avg Wasserstein Dist", "Avg Correlation Diff"],
                "Value": [f"{metrics['mean_mae']:.4f}", f"{metrics['var_mae']:.4f}", f"{metrics['wasserstein_dist']:.4f}", f"{metrics['corr_matrix_diff']:.4f}"]
            })
            st.table(m_df)
            
            # Visuals
            st.markdown("#### Correlation Matrix Similarity")
            c1, c2 = st.columns(2)
            with c1:
                fig_r = px.imshow(r_corr, title="Real Data Correlation", zmin=-1, zmax=1, color_continuous_scale='RdBu')
                fig_r.update_layout(plot_bgcolor="white", paper_bgcolor="white")
                st.plotly_chart(fig_r, use_container_width=True, config=PLOT_CONFIG)
            with c2:
                fig_s = px.imshow(s_corr, title="Synthetic Data Correlation", zmin=-1, zmax=1, color_continuous_scale='RdBu')
                fig_s.update_layout(plot_bgcolor="white", paper_bgcolor="white")
                st.plotly_chart(fig_s, use_container_width=True, config=PLOT_CONFIG)
                
            st.markdown("#### Distribution Distance (Per Sensor)")
            # Compute Wasserstein per sensor for chart
            real_flat = real.reshape(-1, real.shape[-1])
            synth_flat = synth.reshape(-1, synth.shape[-1])
            w_dists = [scipy.stats.wasserstein_distance(real_flat[:, i], synth_flat[:, i]) for i in range(real_flat.shape[1])]
            
            w_df = pd.DataFrame(w_dists, columns=["Wasserstein Distance"])
            fig_w = px.bar(w_df, y="Wasserstein Distance", title="Distribution Distance per Sensor")
            fig_w.update_layout(plot_bgcolor="white", paper_bgcolor="white")
            st.plotly_chart(fig_w, use_container_width=True, config=PLOT_CONFIG)
            
        else:
            st.warning("Need both Real and Synthetic snapshots for evaluation. Trigger generation update.")

    # --- Tab 3: Ablation Study ---
    with tab3:
        st.header("Ablation Analysis")
        st.caption("Comparison across different experiment configurations found in 'output/'")
        
        # Scrape all datasets
        ablation_data = []
        for d in available_datasets:
            d_df, d_synth, d_meta, d_real, _ = get_dashboard_data(d)
            if not d_df.empty and d_real is not None and d_synth is not None:
                # Compute single point metrics
                qs, _, _ = compute_quality_metrics(d_real, d_synth)
                
                entry = {
                    "Experiment": d,
                    "Latent Dim": d_meta.get("latent_dim", "Unknown"),
                    "Final Loss": d_df.iloc[-1]['loss'],
                    "Fidelity (%)": qs['fidelity_score']
                }
                ablation_data.append(entry)
        
        if ablation_data:
            ab_df = pd.DataFrame(ablation_data)
            st.dataframe(ab_df, use_container_width=True)
            
            st.markdown("#### Impact of Design Choices")
            c1, c2 = st.columns(2)
            with c1:
                fig_bar = px.bar(ab_df, x="Experiment", y="Fidelity (%)", color="Latent Dim", title="Fidelity by Experiment")
                fig_bar.update_layout(plot_bgcolor="white", paper_bgcolor="white")
                st.plotly_chart(fig_bar, use_container_width=True, config=PLOT_CONFIG)
            with c2:
                fig_scat = px.scatter(ab_df, x="Final Loss", y="Fidelity (%)", color="Experiment", size="Latent Dim", title="Loss vs Fidelity Trade-off")
                fig_scat.update_layout(plot_bgcolor="white", paper_bgcolor="white")
                st.plotly_chart(fig_scat, use_container_width=True, config=PLOT_CONFIG)
        else:
            st.info("Not enough data across datasets for ablation study yet.")

    # --- Tab 4: Stability Analysis ---
    with tab4:
        st.header("Long-Term Learning Stability")
        if not df.empty:
            # 1. Training Loss
            fig_loss = px.line(df, x="iteration", y="loss", title="Training Loss over Time")
            fig_loss.update_layout(plot_bgcolor="white", paper_bgcolor="white")
            st.plotly_chart(fig_loss, use_container_width=True, config=PLOT_CONFIG)
            
            # 2. Latent Variance (KLD proxy)
            if 'kld' in df.columns:
                fig_kld = px.line(df, x="iteration", y="kld", title="Latent Space Variance (KLD)")
                fig_kld.update_layout(plot_bgcolor="white", paper_bgcolor="white")
                st.plotly_chart(fig_kld, use_container_width=True, config=PLOT_CONFIG)
            
            # 3. Rolling Stability
            df['loss_rolling_std'] = df['loss'].rolling(window=20).std()
            fig_stab = px.area(df, x="iteration", y="loss_rolling_std", title="Loss Instability (Rolling Std Dev)")
            fig_stab.update_layout(plot_bgcolor="white", paper_bgcolor="white")
            st.plotly_chart(fig_stab, use_container_width=True, config=PLOT_CONFIG)
        else:
            st.warning("No training history available.")

    # --- Tab 5: Generalization ---
    with tab5:
        st.header("Cross-Dataset Generalization")
        
        c1, c2 = st.columns(2)
        source_ds = c1.selectbox("Source Model (Synthetic)", available_datasets, index=0)
        target_ds = c2.selectbox("Target Domain (Real)", available_datasets, index=min(1, len(available_datasets)-1))
        
        # Use session state to persist results across reruns
        if "gen_results" not in st.session_state:
            st.session_state.gen_results = None
            
        if st.button("Run Generalization Test"):
            _, s_synth, _, _, _ = get_dashboard_data(source_ds)
            _, _, _, t_real, _ = get_dashboard_data(target_ds)
            
            if s_synth is not None and t_real is not None:
                # compute_quality_metrics from analysis_utils returns (metrics, real_corr, synth_corr)
                g_metrics, _, _ = compute_quality_metrics(t_real, s_synth)
                st.session_state.gen_results = {
                    "metrics": g_metrics,
                    "source": source_ds,
                    "target": target_ds
                }
            else:
                st.error("Missing data for selected combination.")
                
        # Display results if they exist
        if st.session_state.gen_results:
            res = st.session_state.gen_results
            # specific check to clear if selection changed? 
            # Optional: Clear if user changed selection to avoid confusion, but simpler to just let them re-run.
            
            st.divider()
            st.markdown(f"**Results: {res['source']} ➡ {res['target']}**")
            
            g_metrics = res['metrics']
            st.metric("Cross-Domain Fidelity", f"{g_metrics['fidelity_score']:.2f}%")
            
            st.markdown("### Distribution Shift Analysis")
            col_a, col_b = st.columns(2)
            col_a.write(f"**Wasserstein Distance**: {g_metrics['wasserstein_dist']:.4f}")
            col_b.write(f"**Correlation Diff**: {g_metrics['corr_matrix_diff']:.4f}")
            
            if res['source'] == res['target']:
                st.success("Baseline (Same Domain): High fidelity expected.")
            else:
                st.info("Cross-Domain: Lower fidelity indicates distribution shift.")

    # --- Tab 6: Latent Space ---
    with tab6:
        st.header("Latent Representation Analysis")
        
        if st.session_state.latent_history:
            # Convert history to DF
            l_df = pd.DataFrame([{
                'dataset': item['dataset'],
                'vec': item['vector']
            } for item in st.session_state.latent_history])
            
            # Stack vectors
            X = np.stack(l_df['vec'].values)
            
            if X.shape[0] > 2:
                # PCA
                pca = PCA(n_components=2)
                X_2d = pca.fit_transform(X)
                
                l_df['pc1'] = X_2d[:, 0]
                l_df['pc2'] = X_2d[:, 1]
                
                fig_pca = px.scatter(l_df, x='pc1', y='pc2', color='dataset', title=f"PCA of Latent Space ({len(l_df)} points)")
                fig_pca.update_layout(plot_bgcolor="white", paper_bgcolor="white")
                st.plotly_chart(fig_pca, use_container_width=True, config=PLOT_CONFIG)
                
                st.caption("Points accumulate over time as agents learn. Color indicates different agents/datasets.")
            else:
                st.info("Waiting for more data points to compute PCA...")
        else:
            st.info("No latent data collected yet.")

# --- Page: AI Assistant ---
elif page == "AI Assistant":
    st.markdown("## 🤖 AI Explanation Assistant")
    
    if "messages" not in st.session_state:
        st.session_state.messages = []

    load_dotenv()
    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        st.warning("Please set GEMINI_API_KEY in .env")
    else:
        genai.configure(api_key=api_key)
        
        for msg in st.session_state.messages:
            st.chat_message(msg["role"]).write(msg["content"])

        if prompt := st.chat_input("Ask about the project..."):
            st.session_state.messages.append({"role": "user", "content": prompt})
            st.chat_message("user").write(prompt)
            
            try:
                model = genai.GenerativeModel('gemini-flash-latest')
                sys_prompt = "You are an AI Assistant for the 'Autonomous Telemetry Agent'. Explain technical details clearly. If asked about off-topic things, say 'I do not have permission to say this. I can only explain the Autonomous System Telemetry Learning & Generation Agent project.'"
                response = model.generate_content(f"{sys_prompt}\n\nUser: {prompt}")
                st.session_state.messages.append({"role": "assistant", "content": response.text})
                st.chat_message("assistant").write(response.text)
            except Exception as e:
                st.error(f"Error: {e}")

if auto_refresh:
    time.sleep(2)
    st.rerun()
