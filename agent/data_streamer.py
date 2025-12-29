import os
import glob
import time
import pandas as pd
import numpy as np
from sklearn.preprocessing import MinMaxScaler

# Configuration
# Configuration
DATASET_ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "dataset")

class DataStreamer:
    def __init__(self, batch_size=32, sequence_length=50):
        self.batch_size = batch_size
        self.sequence_length = sequence_length
        self.datasets = {} # {name: data_array}
        self.scalers = {} # {name: scaler}
        self.cursors = {} # {name: current_index}
        self._discover_and_load()

    def _discover_and_load(self):
        """Recursively scan for train_*.txt datasets."""
        print(f"Scanning for datasets in {DATASET_ROOT}...")
        search_path = os.path.join(DATASET_ROOT, "**", "train_*.txt")
        files = glob.glob(search_path, recursive=True)
        
        if not files:
            print(f"No 'train_*.txt' files found in {DATASET_ROOT}. Please check folder structure.")
            return

        print(f"Found {len(files)} datasets: {[os.path.basename(f) for f in files]}")
        
        for filepath in files:
            name = os.path.basename(filepath).split('.')[0] # e.g., 'train_FD001'
            print(f"Loading {name}...")
            try:
                data = self._load_file(filepath)
                # Ensure enough data for at least one sequence
                if len(data) > self.sequence_length:
                     self.datasets[name] = data
                     self.cursors[name] = 0
                     print(f"  -> Loaded {name}: {data.shape}")
                else:
                    print(f"  -> Skipped {name}: Not enough data.")
            except Exception as e:
                print(f"  -> Error loading {name}: {e}")

    def _load_file(self, filepath):
        """Loads generic numerical time-series data."""
        # Try generic space/tab separation first (common for CMAPSS)
        try:
            df = pd.read_csv(filepath, sep=r"\s+", header=None)
        except:
             # Fallback to csv if needed
             df = pd.read_csv(filepath)

        # Drop columns that are fully NaN (handling trailing separators)
        df = df.dropna(axis=1, how='all')
        
        # Select only numeric columns
        df_numeric = df.select_dtypes(include=[np.number])
        
        # Normalize (0-1)
        scaler = MinMaxScaler()
        data_scaled = scaler.fit_transform(df_numeric)
        
        return data_scaled

    def stream_all(self, simulation_delay=0.1):
        """Yields (dataset_name, timestamp, batch) in round-robin."""
        if not self.datasets:
            print("No datasets available to stream.")
            while True: time.sleep(1) # Block if empty to avoid crash loop

        dataset_names = list(self.datasets.keys())
        
        while True:
            for name in dataset_names:
                data = self.datasets[name]
                idx = self.cursors[name]
                
                # Check bounds: if we can't make a full batch of sequences
                # Each sequence needs 'sequence_length' samples.
                # We want 'batch_size' sequences.
                # Simplest sliding window: 
                # Seq 0: [idx, idx+len]
                # Seq 1: [idx+1, idx+len+1] ...
                # max index needed: idx + batch_size - 1 + sequence_length
                
                max_idx_needed = idx + self.batch_size + self.sequence_length
                
                if max_idx_needed > len(data):
                    # Reset cursor to loop dataset
                    self.cursors[name] = 0
                    idx = 0
                
                # Construct Batch
                batch_sequences = []
                for i in range(self.batch_size):
                    start_pos = idx + i
                    seq = data[start_pos : start_pos + self.sequence_length]
                    batch_sequences.append(seq)
                
                batch_np = np.array(batch_sequences)
                
                # Advance cursor
                # Overlap strategy: advance by batch_size to process data faster? 
                # User wants "stream batch by batch". 
                # Overlapping windows is standard for ML training.
                self.cursors[name] += self.batch_size 
                
                # Simulate arrival
                time.sleep(simulation_delay)
                
                yield name, time.time(), batch_np

if __name__ == "__main__":
    streamer = DataStreamer(batch_size=5, sequence_length=10)
    print("Streamer Test:")
    gen = streamer.stream_all(simulation_delay=0)
    for _ in range(5):
        name, ts, batch = next(gen)
        print(f"Dataset: {name}, Shape: {batch.shape}")
