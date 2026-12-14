export function GuidePage() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-eyebrow">Documentation</p>
        <h1 className="mt-1 text-2xl font-medium text-white">Studio Guide</h1>
        <p className="mt-1 text-sm text-[#b2b0b7]">
          Quick workflows for authoring, optimizing, triggering interactions, and publishing WebAR scenes.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="border-flash rounded-2xl p-5 space-y-2">
          <h2 className="text-lg font-medium text-white">1. Choosing a Tracking Mode</h2>
          <ul className="space-y-1.5 text-sm text-[#b2b0b7]">
            <li><strong className="text-white">SLAM:</strong> Surface placement on floors/tables via Android WebXR or iPhone Quick Look.</li>
            <li><strong className="text-white">QR code recognition:</strong> Download the printable AR QR Card from your published project panel.</li>
            <li><strong className="text-white">Photo recognition:</strong> Select a high-contrast target image inside the editor banner before publishing.</li>
            <li><strong className="text-white">AR 360° &amp; Face Tracking:</strong> Spatial 360° scenes and selfie face anchoring.</li>
          </ul>
        </section>

        <section className="border-flash rounded-2xl p-5 space-y-2">
          <h2 className="text-lg font-medium text-white">2. Configurator Variants &amp; Triggers</h2>
          <p className="text-sm text-[#b2b0b7]">
            Give multiple objects the same <strong>Variant group</strong> name (e.g. <em>Finish</em>) and distinct{' '}
            <strong>Option names</strong> (e.g. <em>Obsidian</em>, <em>Gold</em>) in Properties. The public viewer
            automatically builds a swatch switcher bar.
          </p>
          <p className="text-sm text-[#b2b0b7]">
            Use <strong>On tap</strong> triggers to toggle spin, hide objects, play uploaded MP3 audio, or open links.
          </p>
        </section>

        <section className="border-flash rounded-2xl p-5 space-y-2">
          <h2 className="text-lg font-medium text-white">3. Phone Performance Tips</h2>
          <ul className="space-y-1.5 text-sm text-[#b2b0b7]">
            <li>Keep GLB textures &le; 2048 px — use the built-in <strong>Optimize</strong> button in Asset library before uploading.</li>
            <li>Use <strong>MP3</strong> audio rather than OGG so sound plays reliably on iOS Safari.</li>
            <li>Use the <strong>Embed code</strong> button in Publish to drop any live scene onto your website via <code>?embed=1</code>.</li>
          </ul>
        </section>

        <section className="border-flash rounded-2xl p-5 space-y-2">
          <h2 className="text-lg font-medium text-white">4. Database &amp; Testing</h2>
          <p className="text-sm text-[#b2b0b7]">
            Make sure you have run <code>supabase/migrations/20261208000000_phase7_modes_and_media.sql</code> in
            your Supabase SQL Editor before testing Team invites, videos, analytics counters, or new tracking modes.
          </p>
        </section>
      </div>
    </div>
  )
}
