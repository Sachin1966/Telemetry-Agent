export interface Dataset {
    id: string;
    name: string;
    description: string;
    samples: number;
    features: number;
}

export interface DashboardData {
    status: {
        state: string;
        currentIteration: number;
        currentLoss: number;
        latentKLD: number;
        lastUpdated: string;
        phase: string;
        driftStatus?: string; // New field
        stabilityStatus?: string; // New field
        driftDetected?: boolean; // New field
    };
    learning_curve: Array<{
        iteration: number;
        loss: number;
        kld?: number;
        timestamp?: string;
    }>;
    recent_logs: Array<{
        timestamp: string;
        type: 'STATE_CHANGE' | 'ACTION' | 'METRIC' | 'INFO';
        message: string;
        details?: string;
        reasoning?: {
            observation: string;
            cause: string;
            plan: string;
        };
    }>;
    quality_metrics: {
        syntheticFidelityScore: number;
        meanAbsError: number;
        varianceAbsError: number;
        avgWassersteinDistance: number;
        avgCorrelationDifference: number;
    };
    correlations: {
        real: { labels: string[]; values: number[][] };
        synthetic: { labels: string[]; values: number[][] };
    };
    // sensor_distributions?: ...
    latent_space?: Array<{
        x: number;
        y: number;
        cluster: string;
        regime: string;
    }>;
    drift_metrics?: Array<{
        timestamp: string;
        drift_score: number;
        threshold: number;
    }>;
    generation_metrics?: Array<{
        timestamp: string;
        temperature: number;
        latent_variance: number;
        diversity_score: number;
    }>;
}

export interface GeneralizationResult {
    mode: 'self_eval' | 'cross_eval';
    trainDataset: string;
    evalDataset: string;
    fidelityScore: number;
    metrics: {
        meanAbsError: number;
        wassersteinDistance: number;
        correlationDiff: number;
    };
}

const API_BASE = "http://localhost:5000/api";

export const api = {
    fetchDatasets: async (): Promise<Dataset[]> => {
        const res = await fetch(`${API_BASE}/datasets`);
        if (!res.ok) throw new Error("Failed to fetch datasets");
        return res.json();
    },

    fetchDashboardData: async (datasetId: string): Promise<DashboardData> => {
        const res = await fetch(`${API_BASE}/dashboard-data?dataset=${datasetId}`);
        if (!res.ok) throw new Error("Failed to fetch dashboard data");
        return res.json();
    },

    triggerGeneration: async (datasetId: string) => {
        const res = await fetch(`${API_BASE}/trigger`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ dataset: datasetId }),
        });
        if (!res.ok) throw new Error("Failed to trigger generation");
        return res.json();
    },

    fetchAblation: async () => {
        const res = await fetch(`${API_BASE}/ablation`);
        if (!res.ok) return [];
        return res.json();
    },

    fetchStability: async (datasetId: string) => {
        const res = await fetch(`${API_BASE}/stability?dataset=${datasetId}`);
        if (!res.ok) return [];
        return res.json();
    },

    fetchGeneralization: async (datasetId?: string): Promise<GeneralizationResult[]> => {
        const query = datasetId ? `?dataset=${datasetId}` : '';
        const res = await fetch(`${API_BASE}/generalization${query}`);
        if (!res.ok) return [];
        return res.json();
    }
};
