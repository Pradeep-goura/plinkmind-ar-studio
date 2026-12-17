import { useState } from 'react'
import { ButtonLink } from '../components/ui/Button'
import { Reveal } from '../components/ui/Reveal'
import { capabilities, howItWorks, studioModules, useCases } from '../features/marketing/content'
import { DemoViewer } from '../features/publishing/DemoViewer'
import { HeroModel } from '../features/publishing/HeroModel'

const marqueeText = 'WE ARE XR OPTIMIZERS |'

export function HomePage() {
  const [openCap, setOpenCap] = useState(0)

  return (
    <div className="space-y-20">
      <section className="border-flash relative overflow-hidden rounded-[2rem]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#e93eea]/18 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 bottom-8 h-72 w-72 rounded-full bg-[#915cff]/20 blur-3xl"
        />

        <div className="relative grid items-center gap-10 p-8 md:grid-cols-2 md:p-14">
          <div>
            <span className="glass-edge inline-flex items-center gap-2 rounded-full px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[#dd8bf6]">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#e93eea]" />
              XR STUDIO · BROWSER WEBAR · CLOSED BETA
            </span>

            <h1 className="text-display-1 mt-6 text-white">
              Spatial scenes that{' '}
              <span className="font-accent text-gradient">track, load &amp; captivate.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-[#b2b0b7] md:text-lg">
              Build 3D configurators, QR, photo &amp; GPS geo recognition, 360° portals, and face AR directly
              in your browser — published to one fast link with no app install.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink to="/dashboard">Open Studio -&gt;</ButtonLink>
              <ButtonLink to="/features" variant="light">
                Explore capabilities
              </ButtonLink>
            </div>
          </div>

          <div className="relative">
            <HeroModel />
          </div>
        </div>

        <div aria-hidden="true" className="relative overflow-hidden border-t border-white/10 py-4 text-[#b2b0b7]">
          <div className="marquee-track font-display whitespace-nowrap text-2xl font-extralight uppercase tracking-[0.06em] md:text-4xl">
            {[0, 1].map((half) => (
              <div key={half} className="flex shrink-0">
                {Array.from({ length: 4 }, (_, index) => (
                  <span key={index} className="px-6">
                    {marqueeText}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      <Reveal>
        <DemoViewer />
      </Reveal>

      <Reveal>
        <section aria-labelledby="modules-heading" className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-eyebrow">Authoring suite</p>
              <h2 id="modules-heading" className="text-display-2 mt-2 text-white">
                One studio, <span className="font-accent text-gradient">every WebAR workflow.</span>
              </h2>
            </div>
            <ButtonLink to="/features" variant="outline">
              Full capability matrix -&gt;
            </ButtonLink>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {studioModules.map((mod, idx) => (
              <article key={mod.title} className="border-flash hover-glow rounded-2xl p-6">
                <span className="font-mono text-xs uppercase tracking-[0.14em] text-[#dd8bf6]">
                  0{idx + 1} · {mod.tag}
                </span>
                <h3 className="mt-3 text-lg font-medium text-white">{mod.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#b2b0b7]">{mod.text}</p>
              </article>
            ))}
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section aria-labelledby="how-heading" className="space-y-6">
          <div>
            <p className="text-eyebrow">Workflow</p>
            <h2 id="how-heading" className="text-display-2 mt-2 text-white">
              From asset upload to <span className="font-accent text-gradient">live scan.</span>
            </h2>
          </div>
          <ol className="grid gap-4 md:grid-cols-4">
            {howItWorks.map((step, index) => (
              <li key={step.title} className="border-flash hover-glow rounded-2xl p-6">
                <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#b2b0b7]">
                  Step 0{index + 1}
                </p>
                <h3 className="mt-2 text-lg font-medium text-white">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#b2b0b7]">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>
      </Reveal>

      <Reveal>
        <section aria-labelledby="capabilities-heading" className="space-y-6">
          <div>
            <p className="text-eyebrow">Engine &amp; Interactions</p>
            <h2 id="capabilities-heading" className="text-display-2 mt-2 text-white">
              What ships inside the studio
            </h2>
          </div>
          <div className="border-flash divide-y divide-white/10 rounded-2xl overflow-hidden">
            {capabilities.map((cap, idx) => {
              const isOpen = openCap === idx
              return (
                <div key={cap.title} className={isOpen ? 'bg-white/[0.04]' : ''}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenCap(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-white/[0.03]"
                  >
                    <div className="flex items-center gap-4">
                      <span className="font-mono text-xs text-[#dd8bf6]">0{idx + 1}</span>
                      <span className="text-base font-medium text-white md:text-lg">{cap.title}</span>
                    </div>
                    <span className="font-mono text-sm text-[#b2b0b7]">{isOpen ? '-' : '+'}</span>
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-6 pl-14 text-sm leading-relaxed text-[#b2b0b7]">
                      {cap.detail}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section aria-labelledby="use-heading" className="space-y-4">
          <div>
            <p className="text-eyebrow">Use cases</p>
            <h2 id="use-heading" className="text-display-2 mt-2 text-white">
              Industries &amp; deployments
            </h2>
            <p className="mt-1 text-sm text-[#b2b0b7]">
              Areas designed for WebAR delivery. Real-device test records live in the project matrix.
            </p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
            {useCases.map((useCase) => (
              <li
                key={useCase}
                className="glass-edge hover-glow rounded-xl px-4 py-3.5 text-sm font-medium text-[#f5f4f7]"
              >
                {useCase}
              </li>
            ))}
          </ul>
        </section>
      </Reveal>

      <Reveal>
        <section
          aria-labelledby="contact-heading"
          className="border-flash relative overflow-hidden rounded-[2rem] p-8 text-center md:p-14"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-48 w-96 rounded-full bg-[#915cff]/20 blur-3xl"
          />
          <p className="text-eyebrow relative">Plinkmind</p>
          <h2 id="contact-heading" className="text-display-2 relative mx-auto mt-3 max-w-2xl text-white">
            Ready to build your next{' '}
            <span className="font-accent text-gradient">spatial experience?</span>
          </h2>
          <p className="relative mx-auto mt-3 max-w-lg text-sm text-[#b2b0b7]">
            Explore our full engineering showcase on plinkmind.tech or sign in to the studio.
          </p>
          <div className="relative mt-7 flex flex-wrap justify-center gap-3">
            <ButtonLink to="/dashboard">Open AR Studio</ButtonLink>
            <a
              href="https://plinkmind.tech/"
              target="_blank"
              rel="noreferrer"
              className="btn-ice inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium"
            >
              Visit plinkmind.tech -&gt;
            </a>
          </div>
        </section>
      </Reveal>
    </div>
  )
}
