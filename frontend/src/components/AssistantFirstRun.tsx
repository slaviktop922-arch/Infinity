import { Bot, Sparkles } from 'lucide-react';
import type { AssistantId } from '../lib/assistant-profile';

export function AssistantFirstRun({ onChoose }: { onChoose: (assistant: AssistantId) => void }) {
  return (
    <main className="min-h-screen flex items-center justify-center px-5 py-10" style={{ background: 'var(--color-bg)', color: 'var(--color-text)' }}>
      <section className="w-full max-w-3xl">
        <div className="text-center mb-8">
          <div className="text-xs tracking-[0.35em] mb-3" style={{ color: 'var(--color-accent)' }}>INFINITY</div>
          <h1 className="text-3xl font-semibold mb-2">Choose your assistant</h1>
          <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>Choose who you want to start with. You can switch assistants later in Settings.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button type="button" onClick={() => onChoose('jarvis')} className="text-left rounded-2xl p-6 transition-colors cursor-pointer" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
            <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-5" style={{ background: 'var(--color-accent-subtle)', color: 'var(--color-accent)' }}><Bot size={25} /></div>
            <h2 className="text-xl font-semibold mb-2">Jarvis</h2>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>Your everyday assistant for conversations, research, and work.</p>
            <span className="inline-block mt-6 text-sm font-medium" style={{ color: 'var(--color-accent)' }}>Start with Jarvis →</span>
          </button>
          <button type="button" onClick={() => onChoose('ultron')} className="text-left rounded-2xl p-6 transition-colors cursor-pointer" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
            <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-5" style={{ background: 'var(--color-accent-subtle)', color: 'var(--color-accent)' }}><Sparkles size={25} /></div>
            <h2 className="text-xl font-semibold mb-2">Ultron</h2>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>Your independent assistant with its own voice, tools, and settings.</p>
            <span className="inline-block mt-6 text-sm font-medium" style={{ color: 'var(--color-accent)' }}>Start with Ultron →</span>
          </button>
        </div>
      </section>
    </main>
  );
}
