import time
import os
import logging
import threading
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.interval import IntervalTrigger
from agent_core import AgentInstance, OUTPUT_DIR, BATCH_SIZE, SEQ_LEN
from data_streamer import DataStreamer

# Configure Logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger("Orchestrator")

# Suppress APScheduler verbose logs
logging.getLogger('apscheduler').setLevel(logging.WARNING)

class Orchestrator:
    def __init__(self):
        self.agents = {}  # dataset_name -> AgentInstance
        self.scheduler = BackgroundScheduler()
        self.data_streamer = DataStreamer(batch_size=BATCH_SIZE, sequence_length=SEQ_LEN)
        self.data_generator = None  # To be initialized
        self.is_running = False
        self.training_thread = None

    def start(self):
        """Starts the orchestration scheduler and continuous training thread."""
        logger.info("Starting Orchestrator...")
        
        if not os.path.exists(OUTPUT_DIR):
            os.makedirs(OUTPUT_DIR)

        # Initialize Data Stream
        self.data_generator = self.data_streamer.stream_all(simulation_delay=0.0) # Removing delay as scheduler controls timing
        
        # Schedule Trigger Check Task (Keep separate on scheduler)
        self.scheduler.add_job(
            self.check_generation_triggers,
            trigger=IntervalTrigger(seconds=1.0),
            id='trigger_check_task',
            name='Generation Trigger Check',
            replace_existing=True
        )

        self.scheduler.start()
        self.is_running = True
        
        # Start Continuous Training Thread
        self.training_thread = threading.Thread(target=self._training_loop, daemon=True)
        self.training_thread.start()
        
        logger.info("Orchestrator started. Scheduler active. Training thread running.")
        
        # Keep main thread alive
        try:
            while True:
                time.sleep(1)
        except KeyboardInterrupt:
            self.stop()

    def stop(self):
        """Stops the orchestrator."""
        logger.info("Stopping Orchestrator...")
        self.is_running = False # Signal thread to stop
        self.scheduler.shutdown()
        
        if self.training_thread and self.training_thread.is_alive():
            self.training_thread.join(timeout=2.0)
            
        logger.info("Orchestrator stopped.")

    def _training_loop(self):
        """Continuous loop for sequential batch training."""
        logger.info("Training thread started.")
        while self.is_running:
            try:
                self.run_learning_cycle()
                # Minimal yielding to ensure system responsiveness and prevent CPU starvation
                # This ensures the loop is "continuous" but "polite"
                time.sleep(0.01) 
            except Exception as e:
                logger.error(f"Critical error in training loop: {e}")
                time.sleep(1.0) # Backoff on error

    def run_learning_cycle(self):
        """Fetches data and updates agents."""
        try:
            # 1. Fetch next batch
            # Note: stream_all is a generator. We need to be careful with concurrency.
            # In this simple case, calling next() here is fine as long as we don't have multiple learning workers.
            name, ts, batch = next(self.data_generator)
            
            # 2. Get or Create Agent
            if name not in self.agents:
                input_dim = batch.shape[2]
                logger.info(f"Discovered new dataset stream: {name}")
                self.agents[name] = AgentInstance(name, input_dim)
            
            # 3. Process Batch (Learn)
            # Process sequentially. No await/async needed here as we want blocking execution for "batch-by-batch"
            self.agents[name].process_batch(batch, ts)
            
        except StopIteration:
            logger.warning("Data stream ended.")
            self.stop()
        except Exception as e:
            logger.error(f"Error in learning cycle: {e}")

    def check_generation_triggers(self):
        """Checks if any agent needs to generate data."""
        for name, agent in self.agents.items():
            try:
                # This method inside AgentInstance checks the file and runs generation synchronously if found.
                # Since this is a background job, it might block the scheduler thread if generation takes long.
                # APScheduler defaults to a thread pool, so one long job might use up a thread but others continue 
                # (provided max_instances / threadpool size is sufficient).
                agent.check_generation_trigger()
            except Exception as e:
                logger.error(f"Error checking triggers for {name}: {e}")

def main():
    orchestrator = Orchestrator()
    orchestrator.start()

if __name__ == "__main__":
    main()
