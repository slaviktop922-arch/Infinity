import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useAppStore } from '../../lib/store';
import {
  getActiveAssistant,
  getAssistantModelEffort,
  getAssistantModelPreference,
  setAssistantModelEffort,
  setAssistantModelPreference,
  type ModelEffort,
} from '../../lib/assistant-profile';

type SelectorView = 'models' | 'effort' | 'other';

const PRIMARY_MODELS = [
  { id: 'claude-fable-5-2', name: 'Fable 5.2', description: 'Для самых сложных задач', badge: 'Pro · Max · Ultra' },
  { id: 'claude-opus-5-6', name: 'Opus 5.6', description: 'Для сложной работы и повседневных задач', badge: 'Pro' },
  { id: 'claude-sonnet-5-6', name: 'Sonnet 5.6', description: 'Максимальная эффективность для более простых задач', badge: '' },
  { id: 'claude-haiku-5-5', name: 'Haiku 5.5', description: 'Быстрее всего для кратких ответов', badge: '' },
] as const;

const EFFORTS: { id: ModelEffort; label: string }[] = [
  { id: 'low', label: 'Низкий' },
  { id: 'medium', label: 'Средний' },
  { id: 'high', label: 'Высокий' },
  { id: 'xhigh', label: 'Очень высокий' },
  { id: 'max', label: 'Максимальный' },
];

function modelName(id: string): string {
  const known: Record<string, string> = {
    'claude-opus-5-5': 'Opus 5.5',
    'claude-opus-5': 'Opus 5',
    'claude-opus-4-8': 'Opus 4.8',
    'claude-opus-4-7': 'Opus 4.7',
    'claude-opus-4-6': 'Opus 4.6',
    'claude-opus-3': 'Opus 3',
    'claude-sonnet-5-5': 'Sonnet 5.5',
    'claude-sonnet-5': 'Sonnet 5',
    'claude-sonnet-4-6': 'Sonnet 4.6',
    'claude-sonnet-4-20250514': 'Sonnet 4',
    'claude-haiku-4-5': 'Haiku 4.5',
  };
  if (known[id]) return known[id];
  return id.replace(/^claude-/, '').replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function ModelSelector() {
  const models = useAppStore((s) => s.models);
  const selectedModel = useAppStore((s) => s.selectedModel);
  const setSelectedModel = useAppStore((s) => s.setSelectedModel);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<SelectorView>('models');
  const [effort, setEffort] = useState<ModelEffort>(() => getAssistantModelEffort(getActiveAssistant()));
  const assistant = getActiveAssistant();

  useEffect(() => {
    const saved = getAssistantModelPreference(assistant);
    if (saved && saved !== selectedModel) setSelectedModel(saved);
    setEffort(getAssistantModelEffort(assistant));
  }, [assistant, selectedModel, setSelectedModel]);

  const otherModels = useMemo(
    () => models
      .filter((model) => model.id.startsWith('claude-') && !PRIMARY_MODELS.some((primary) => primary.id === model.id))
      .sort((a, b) => {
        const familyRank = (id: string) => id.includes('fable') ? 0 : id.includes('opus') ? 1 : id.includes('sonnet') ? 2 : id.includes('haiku') ? 3 : 4;
        const family = familyRank(a.id) - familyRank(b.id);
        return family || modelName(b.id).localeCompare(modelName(a.id), undefined, { numeric: true });
      }),
    [models],
  );

  const currentName = PRIMARY_MODELS.find((model) => model.id === selectedModel)?.name
    ?? (selectedModel ? modelName(selectedModel) : 'Выбрать модель');
  const currentEffort = EFFORTS.find((item) => item.id === effort)?.label ?? 'Средний';

  const chooseModel = (id: string) => {
    setAssistantModelPreference(assistant, id);
    setSelectedModel(id);
    setOpen(false);
    setView('models');
  };

  const chooseEffort = (value: ModelEffort) => {
    setEffort(value);
    setAssistantModelEffort(assistant, value);
    setView('models');
  };

  return (
    <>
      <button
        type="button"
        onClick={() => { setView('models'); setOpen(true); }}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="inline-flex max-w-full items-center gap-2 rounded-full px-3 py-1.5 text-xs transition-colors"
        style={{ background: 'var(--color-bg-secondary)', border: '1px solid var(--color-border)', color: 'var(--color-text-secondary)' }}
      >
        <span className="truncate max-w-[150px]">{currentName}</span>
        <span style={{ color: 'var(--color-text-tertiary)' }}>·</span>
        <span>{currentEffort}</span>
        <ChevronRight size={13} />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 sm:items-center sm:p-4"
          onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label={view === 'models' ? 'Модель' : view === 'effort' ? 'Уровень усилий' : 'Другие модели'}
            className="w-full max-w-md overflow-hidden rounded-t-[30px] sm:rounded-2xl"
            style={{ background: '#191919', color: '#f2f2f2', boxShadow: '0 18px 60px rgba(0,0,0,.45)' }}
          >
            <header className="flex h-14 items-center justify-between px-4">
              {view === 'models' ? (
                <button type="button" onClick={() => setOpen(false)} aria-label="Закрыть" className="rounded-full p-1.5 text-white/70 hover:bg-white/10">
                  <X size={18} />
                </button>
              ) : (
                <button type="button" onClick={() => setView('models')} aria-label="Назад" className="rounded-full p-1.5 text-white/70 hover:bg-white/10">
                  <ChevronLeft size={19} />
                </button>
              )}
              <h2 className="text-sm font-semibold">
                {view === 'models' ? 'Модель' : view === 'effort' ? 'Уровень усилий' : 'Другие модели'}
              </h2>
              <span className="w-8" />
            </header>

            {view === 'models' && (
              <div className="mx-3 mb-3 overflow-hidden rounded-2xl" style={{ background: '#222222' }}>
                {PRIMARY_MODELS.map((model, index) => {
                  const available = models.length === 0 || models.some((item) => item.id === model.id);
                  const active = selectedModel === model.id;
                  return (
                    <button
                      key={model.id}
                      type="button"
                      disabled={!available}
                      onClick={() => chooseModel(model.id)}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-40"
                      style={{ borderBottom: index === PRIMARY_MODELS.length - 1 ? 'none' : '1px solid rgba(255,255,255,.055)' }}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-1.5 text-[15px] font-medium" style={{ color: active ? "#83baff" : "#f2f2f2" }}>
                          {model.name}
                          {model.badge && <span className="rounded px-1.5 py-0.5 text-[9px] font-medium" style={{ background: 'rgba(65,140,255,.18)', color: '#7db4ff' }}>{model.badge}</span>}
                        </span>
                        <span className="mt-0.5 block text-[13px] leading-snug" style={{ color: active ? '#83baff' : '#a1a1aa' }}>{model.description}</span>
                      </span>
                      {active && <Check size={17} style={{ color: '#78b7ff', flexShrink: 0 }} />}
                    </button>
                  );
                })}
                <div className="px-4 py-3 text-[12px] leading-relaxed" style={{ color: '#a1a1aa' }}>
                  Доступность Fable зависит от подключённого провайдера и условий API. <a href="https://platform.claude.com/docs/en/models/overview" target="_blank" rel="noreferrer" className="underline" style={{ color: '#78b7ff' }}>Подробнее</a>
                </div>
              </div>
            )}

            {view === 'effort' && (
              <div className="mx-3 mb-3 overflow-hidden rounded-2xl" style={{ background: '#222222' }}>
                {EFFORTS.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => chooseEffort(item.id)}
                    className="flex w-full items-center justify-between px-4 py-3.5 text-left text-[14px]"
                    style={{ borderBottom: index === EFFORTS.length - 1 ? 'none' : '1px solid rgba(255,255,255,.055)' }}
                  >
                    <span>{item.label}</span>
                    {effort === item.id && <Check size={17} style={{ color: '#78b7ff' }} />}
                  </button>
                ))}
              </div>
            )}

            {view === 'other' && (
              <div className="mx-3 mb-3 max-h-[55vh] overflow-y-auto rounded-2xl" style={{ background: '#222222' }}>
                {otherModels.length > 0 ? otherModels.map((model, index) => {
                  const active = selectedModel === model.id;
                  return (
                    <button
                      key={model.id}
                      type="button"
                      onClick={() => chooseModel(model.id)}
                      className="flex w-full items-center justify-between px-4 py-3.5 text-left text-[14px]"
                      style={{ borderBottom: index === otherModels.length - 1 ? 'none' : '1px solid rgba(255,255,255,.055)' }}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span>{modelName(model.id)}</span>
                        {model.id.includes('opus') && <span className="rounded px-1.5 py-0.5 text-[9px]" style={{ background: 'rgba(65,140,255,.18)', color: '#7db4ff' }}>Pro</span>}
                      </span>
                      {active && <Check size={17} style={{ color: '#78b7ff' }} />}
                    </button>
                  );
                }) : (
                  <p className="px-4 py-4 text-xs" style={{ color: '#a1a1aa' }}>Другие модели Claude пока не доступны через подключённый сервер.</p>
                )}
              </div>
            )}

            {view === 'models' && (
              <div className="mx-3 mb-3 space-y-2">
                <button
                  type="button"
                  onClick={() => setView('effort')}
                  className="flex w-full items-center justify-between rounded-2xl px-4 py-4 text-left text-[14px]"
                  style={{ background: '#222222' }}
                >
                  <span>Уровень усилий</span>
                  <span className="flex items-center gap-2" style={{ color: '#a1a1aa' }}>{currentEffort}<ChevronRight size={15} /></span>
                </button>
                <button
                  type="button"
                  onClick={() => setView('other')}
                  className="flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-[12px]"
                  style={{ background: '#222222' }}
                >
                  <span>Другие модели</span>
                  <ChevronRight size={15} style={{ color: '#a1a1aa' }} />
                </button>
              </div>
            )}
            <div className="h-[max(env(safe-area-inset-bottom),10px)]" />
          </section>
        </div>
      )}
    </>
  );
}
