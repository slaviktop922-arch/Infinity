import { useState } from 'react';
import { Loader2, ChevronDown } from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '../../lib/store';
import { getActiveAssistant, getAssistantModelEffort, setAssistantModelEffort, type ModelEffort } from '../../lib/assistant-profile';
import { preloadModel } from '../../lib/api';

const EFFORTS: { value: ModelEffort; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'xhigh', label: 'Extra high' },
  { value: 'max', label: 'Max' },
];

export function ModelSelector() {
  const models = useAppStore((s) => s.models);
  const selectedModel = useAppStore((s) => s.selectedModel);
  const setSelectedModel = useAppStore((s) => s.setSelectedModel);
  const modelLoading = useAppStore((s) => s.modelLoading);
  const setModelLoading = useAppStore((s) => s.setModelLoading);
  const [effort, setEffort] = useState<ModelEffort>(() => getAssistantModelEffort(getActiveAssistant()));
  const claudeSelected = /^claude-(haiku|sonnet|opus|fable)-/.test(selectedModel);

  const chooseModel = async (model: string) => {
    if (!model || model === selectedModel) return;
    setSelectedModel(model);
    setModelLoading(true);
    try {
      await preloadModel(model);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not prepare this model.');
    } finally {
      setModelLoading(false);
    }
  };

  const chooseEffort = (next: ModelEffort) => {
    setEffort(next);
    setAssistantModelEffort(getActiveAssistant(), next);
  };

  return (
    <div className="flex flex-wrap items-center gap-2 min-w-0" aria-label="Model settings">
      <label className="relative flex items-center min-w-0">
        <span className="sr-only">Model</span>
        <select
          value={selectedModel}
          onChange={(event) => void chooseModel(event.target.value)}
          className="max-w-[min(52vw,280px)] appearance-none rounded-lg pl-3 pr-8 py-2 text-xs outline-none cursor-pointer"
          style={{ background: 'var(--color-bg-secondary)', color: 'var(--color-text)', border: '1px solid var(--color-border)' }}
          aria-label="Select model"
        >
          {!selectedModel && <option value="">Select model</option>}
          {models.filter((model) => !model.id.toLowerCase().includes('embed')).map((model) => (
            <option key={model.id} value={model.id}>{model.id}</option>
          ))}
        </select>
        <ChevronDown size={13} className="absolute right-2 pointer-events-none" style={{ color: 'var(--color-text-tertiary)' }} />
      </label>
      {modelLoading && <Loader2 size={14} className="animate-spin" style={{ color: 'var(--color-accent)' }} aria-label="Loading model" />}
      {claudeSelected && (
        <label className="flex items-center gap-2 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
          <span>Effort</span>
          <select
            value={effort}
            onChange={(event) => chooseEffort(event.target.value as ModelEffort)}
            className="rounded-lg px-2 py-2 outline-none cursor-pointer"
            style={{ background: 'var(--color-bg-secondary)', color: 'var(--color-text)', border: '1px solid var(--color-border)' }}
            aria-label="Claude effort"
          >
            {EFFORTS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
      )}
    </div>
  );
}
