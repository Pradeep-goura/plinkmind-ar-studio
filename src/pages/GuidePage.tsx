import { STARTER_EXAMPLES } from '../features/editor/sceneTemplates'
import { TRACKING_MODE_LABELS } from '../features/projects/trackingModes'

export function GuidePage() {
  return (
    <div className="space-y-8">
      <div>
        <p className="text-eyebrow">Documentation &amp; Default Examples</p>
        <h1 className="mt-1 text-2xl font-medium text-white">Studio Guide</h1>
        <p className="mt-1 text-sm text-[#b2b0b7]">
          Quick workflows and built-in starter blueprints showing how each AR mode is created and works on smartphones.
        </p>
      </div>

      <section aria-labelledby="examples-heading" className="space-y-3">
        <h2 id="examples-heading" className="text-lg font-medium text-white">
          Default starter examples for all 6 AR modes
        </h2>
        <p className="text-sm text-[#b2b0b7]">
          Use <strong>Load 6 mode examples</strong> on the Projects dashboard or pick any mode in{' '}
          <strong>+ Create a new project</strong> to load a pre-built working example.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          {STARTER_EXAMPLES.map((item) => (
            <article key={item.mode} className="border-flash space-y-2 rounded-2xl p-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#dd8bf6]">
                {TRACKING_MODE_LABELS[item.mode]}
              </p>
              <h3 className="text-base font-medium text-white">{item.name}</h3>
              <p className="text-xs leading-relaxed text-[#b2b0b7]">
                <strong className="text-white">How created:</strong> {item.howCreated}
              </p>
              <p className="text-xs leading-relaxed text-[#b2b0b7]">
                <strong className="text-[#dd8bf6]">How it works:</strong> {item.howItWorks}
              </p>
            </article>
          ))}
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="border-flash space-y-2 rounded-2xl p-5">
          <h2 className="text-lg font-medium text-white">PRO Interactive Tools</h2>
          <ul className="space-y-1.5 text-sm text-[#b2b0b7]">
            <li><strong className="text-white">Multi-Scene Stories:</strong> Use the top <em>Scenes</em> bar to chain scenes and jump via <em>Go to sub-scene</em> tap or timed actions.</li>
            <li><strong className="text-white">Timed Actions &amp; Sparkles:</strong> Deselect objects to add delayed reveals or audio triggers, and add <em>+ Sparkles</em> particle auras.</li>
            <li><strong className="text-white">Tap Triggers:</strong> Wire objects to show/hide targets, call a phone number, send an email, play audio, or open links.</li>
          </ul>
        </section>

        <section className="border-flash space-y-2 rounded-2xl p-5">
          <h2 className="text-lg font-medium text-white">White-Label, Capture &amp; Database</h2>
          <ul className="space-y-1.5 text-sm text-[#b2b0b7]">
            <li><strong className="text-white">AR Photo Capture:</strong> Visitors can snap and share composite photos directly inside camera AR players.</li>
            <li><strong className="text-white">White-Label &amp; HTML Export:</strong> Hide Plinkmind branding in Scene settings or download a standalone HTML page from Publish.</li>
            <li><strong className="text-white">SQL Migration:</strong> Run <code>supabase/migrations/20261208000000_phase7_modes_and_media.sql</code> in Supabase SQL Editor for Geo, Sparkles, and Multi-Scene publishing.</li>
          </ul>
        </section>
      </div>
    </div>
  )
}
