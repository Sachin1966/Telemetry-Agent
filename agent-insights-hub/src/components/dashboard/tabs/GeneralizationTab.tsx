import { GeneralizationTable } from '../GeneralizationTable';
import { FidelityScore } from '../FidelityScore';
import { useQuery } from '@tanstack/react-query';
import { api, GeneralizationResult } from '@/services/api';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

interface GeneralizationTabProps {
  currentDataset: string;
}

export function GeneralizationTab({ currentDataset }: GeneralizationTabProps) {
  const { data: generalizationResults = [] } = useQuery({
    queryKey: ['generalization', currentDataset],
    queryFn: () => api.fetchGeneralization(currentDataset),
  });

  // Segregate Results
  const selfEval = generalizationResults.find(r => r.mode === 'self_eval' || (r.trainDataset === r.evalDataset));
  const crossEval = generalizationResults.filter(r => r.mode === 'cross_eval' || (r.trainDataset !== r.evalDataset));

  const hasCrossEval = crossEval.length > 0;

  // Calculate Average Fidelity for Cross-Eval only
  const avgCrossFidelity = hasCrossEval
    ? crossEval.reduce((sum, r) => sum + r.fidelityScore, 0) / crossEval.length
    : 0;

  return (
    <div className="space-y-6">
      <div className="metric-card">
        <div className="mb-4">
          <h3 className="text-sm font-medium text-foreground">
            {hasCrossEval ? "Cross-Dataset Generalization Analysis" : "Self-Generalization Analysis"}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {hasCrossEval
              ? "Evaluating model robustness across different operational regimes"
              : "Evaluating model reconstruction consistency on source training data"}
          </p>
        </div>

        {/* Case A: Warning Banner if no cross-eval */}
        {!hasCrossEval && (
          <Alert className="mb-4 border-amber-200 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-800">
            <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <AlertTitle className="text-amber-800 dark:text-amber-400">Limited Evaluation Scope</AlertTitle>
            <AlertDescription className="text-amber-700 dark:text-amber-500 text-xs mt-1">
              No external evaluation datasets are currently loaded. Displaying self-evaluation metrics only.
              This measures reconstruction quality, not generalization.
            </AlertDescription>
          </Alert>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-muted/50 rounded-lg">
            <p className="text-xs text-muted-foreground">Training Source</p>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-2xl font-bold font-mono text-foreground">{currentDataset || 'N/A'}</span>
            </div>
          </div>

          {hasCrossEval ? (
            <>
              <div className="p-4 bg-muted/50 rounded-lg">
                <p className="text-xs text-muted-foreground">External Datasets Evaluated</p>
                <p className="text-2xl font-bold font-mono text-foreground mt-1">{crossEval.length}</p>
              </div>
              <div className="p-4 bg-muted/50 rounded-lg">
                <p className="text-xs text-muted-foreground">Avg Cross-Dataset Fidelity</p>
                <p className={`text-2xl font-bold font-mono mt-1 ${avgCrossFidelity > 80 ? 'text-green-600' : avgCrossFidelity > 60 ? 'text-amber-600' : 'text-red-600'}`}>
                  {avgCrossFidelity.toFixed(1)}%
                </p>
              </div>
            </>
          ) : (
            <div className="p-4 bg-muted/50 rounded-lg col-span-2">
              <p className="text-xs text-muted-foreground">Evaluation Status</p>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="outline" className="text-amber-600 border-amber-200">Self-Check Only</Badge>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Render Self-Eval First (if exists) */}
        {selfEval && (
          <FidelityScore
            key="self"
            score={selfEval.fidelityScore}
            label="Reconstruction Fidelity"
            description={`Self-Check (${selfEval.trainDataset})`}
            highlight
          />
        )}

        {/* Render Cross-Evals */}
        {crossEval.map((result, idx) => (
          <FidelityScore
            key={idx}
            score={result.fidelityScore}
            label="Cross-Dataset Fidelity"
            description={`${result.trainDataset} → ${result.evalDataset}`}
          />
        ))}
      </div>

      {hasCrossEval && <GeneralizationTable results={generalizationResults} />}

      <div className="metric-card">
        <h3 className="text-sm font-medium text-foreground mb-3">Interpretation</h3>
        <div className="space-y-4">
          <div className="space-y-2">
            <ul className="space-y-3 text-sm text-muted-foreground">
              {selfEval && (
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0" />
                  <span className="bg-muted/30 p-2 rounded w-full">
                    <strong className="text-foreground block mb-1">Reconstruction Consistency</strong>
                    High fidelity ({selfEval.fidelityScore.toFixed(1)}%) indicates strong reconstruction within the same operational distribution.
                    This <span className="underline decoration-amber-500/50 decoration-2">does not</span> measure generalization to unseen regimes.
                  </span>
                </li>
              )}

              {hasCrossEval ? (
                crossEval.map((r, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className={`w-1.5 h-1.5 rounded-full mt-2 shrink-0 ${r.fidelityScore > 80 ? 'bg-green-500' : 'bg-amber-500'}`} />
                    <span>
                      <strong className="text-foreground">{r.evalDataset}:</strong> Fidelity degradation to {r.fidelityScore.toFixed(1)}% reflects the model's capacity to handle domain shift.
                      {r.fidelityScore < 70 ? " Significant drift detected." : " Robust transfer capability."}
                    </span>
                  </li>
                ))
              ) : (
                <li className="flex items-start gap-2">
                  <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
                  <span className="text-amber-700 dark:text-amber-500">
                    <strong>Cross-dataset analysis unavailable.</strong> To enable, ensure multiple datasets (e.g., FD002, FD003) are generated and available in the output directory.
                  </span>
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
