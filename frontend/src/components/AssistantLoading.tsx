import type { AssistantId } from '../lib/assistant-profile';

export function AssistantLoading({ assistant }: { assistant: AssistantId }) {
  const jarvis = assistant === 'jarvis';
  return (
    <div className={jarvis ? 'infinity-loading infinity-loading-jarvis' : 'infinity-loading infinity-loading-ultron'} role="status" aria-live="polite">
      <style>{`
        .infinity-loading{position:fixed;inset:0;z-index:120;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#070a12;color:#f4f7ff;overflow:hidden}
        .infinity-loading::before{content:"";position:absolute;width:min(75vw,520px);aspect-ratio:1;border-radius:50%;filter:blur(70px);opacity:.2;animation:infinity-breathe 2.2s ease-in-out infinite alternate}
        .infinity-loading-jarvis::before{background:#3185ff}
        .infinity-loading-ultron::before{background:#f04438}
        .infinity-loading-core{position:relative;width:92px;height:92px;border-radius:50%;display:grid;place-items:center;border:1px solid currentColor;animation:infinity-spin 7s linear infinite}
        .infinity-loading-core::before,.infinity-loading-core::after{content:"";position:absolute;inset:9px;border:2px solid currentColor;border-radius:50%;opacity:.55}
        .infinity-loading-core::after{inset:23px;opacity:.9}
        .infinity-loading-jarvis .infinity-loading-core{color:#78b7ff;box-shadow:0 0 40px #3185ff35}
        .infinity-loading-ultron .infinity-loading-core{color:#ff766c;box-shadow:0 0 40px #f0443835}
        .infinity-loading-name{position:relative;margin-top:26px;font-size:17px;letter-spacing:.34em;font-weight:600}
        .infinity-loading-caption{position:relative;margin-top:9px;font-size:12px;color:#9aa7bd;letter-spacing:.04em}
        @keyframes infinity-spin{to{transform:rotate(360deg)}}
        @keyframes infinity-breathe{to{transform:scale(1.22);opacity:.32}}
        @media(prefers-reduced-motion:reduce){.infinity-loading-core,.infinity-loading::before{animation:none}}
      `}</style>
      <div className="infinity-loading-core" aria-hidden="true"><span style={{ fontSize: 22 }}>✦</span></div>
      <div className="infinity-loading-name">{jarvis ? 'JARVIS' : 'ULTRON'}</div>
      <div className="infinity-loading-caption">{jarvis ? 'Preparing your assistant' : 'Initializing Ultron systems'}</div>
    </div>
  );
}
