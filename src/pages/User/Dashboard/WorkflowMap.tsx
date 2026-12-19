import { Link } from 'react-router-dom';
import { CheckSquare, Square } from 'lucide-react';
import { track } from '@/lib/analytics';
import { workflowProgress, workflowSpotlight, workflowSteps, type WorkflowData } from './workflow-steps';

export function WorkflowMap({ data, headingId, showSpotlight = true }: {
  data: WorkflowData;
  headingId: string;
  showSpotlight?: boolean;
}) {
  const steps = workflowSteps(data);
  const { next, done } = workflowProgress(data);
  const spotlight = workflowSpotlight(data);

  return (
    <section aria-labelledby={headingId}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 id={headingId} className="app-section-title">Your workflow</h2>
        {showSpotlight && (
          <Link
            to={spotlight.cta.to}
            className="text-fg-muted hover:text-fg"
            onClick={() => track('cta_clicked', { location: `home_workflow_spotlight_${next}` })}
          >
            {spotlight.cta.label}
          </Link>
        )}
      </div>
      <ol className={`app-panel grid divide-y divide-line sm:divide-x sm:divide-y-0 ${steps.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-4'}`}>
        {steps.map((step) => {
          const complete = done.has(step.id);
          return (
            <li key={step.id}>
              <Link
                to={step.to}
                aria-current={step.id === next ? 'step' : undefined}
                onClick={() => track('cta_clicked', { location: `home_workflow_${step.id}` })}
                className="app-row flex h-full items-start gap-2 p-3"
              >
                {complete ? <CheckSquare className="mt-0.5 text-success" aria-hidden="true" /> : <Square className="mt-0.5 text-fg-muted" aria-hidden="true" />}
                <span>
                  <span className="font-medium">{step.name}</span>
                  <span className="sr-only">{complete ? ' completed' : ' incomplete'}</span>
                  <span className="mt-0.5 block text-xs text-fg-muted">{step.line}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
