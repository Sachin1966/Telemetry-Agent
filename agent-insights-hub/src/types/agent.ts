export type AgentState = 'IDLE' | 'LEARNING' | 'GENERATING' | 'EVALUATING' | 'COMPLETED' | 'ERROR';

export interface AgentStatus {
  state: AgentState;
  currentIteration: number;
  totalIterations: number;
  currentLoss: number;
  latentKLD: number;
  lastUpdated: Date;
}

export interface LearningDataPoint {
  iteration: number;
  loss: number;
  kld: number;
  timestamp: Date;
}

export interface DataQualityMetrics {
  syntheticFidelityScore: number;
  meanAbsError: number;
  varianceAbsError: number;
  avgWassersteinDistance: number;
  avgCorrelationDifference: number;
}

export interface CorrelationMatrix {
  labels: string[];
  values: number[][];
}

export interface SensorDistribution {
  sensorIndex: number;
  distance: number;
}

export interface AblationExperiment {
  name: string;
  latentDim: number;
  modelType: string;
  streaming: boolean;
  fidelityScore: number;
  trainingTime: string;
  convergenceIteration: number;
}

export interface StabilityDataPoint {
  timestamp: Date;
  loss: number;
  kld: number;
}

export interface GeneralizationResult {
  trainDataset: string;
  evalDataset: string;
  fidelityScore: number;
  metrics: {
    meanAbsError: number;
    correlationDiff: number;
  };
}

export interface LatentPoint {
  x: number;
  y: number;
  cluster: string;
  regime: string;
}

export interface AgentLogEntry {
  timestamp: Date;
  type: 'STATE_CHANGE' | 'ACTION' | 'METRIC' | 'INFO';
  message: string;
  details?: string;
}

export interface Dataset {
  id: string;
  name: string;
  description: string;
  samples: number;
  features: number;
}
