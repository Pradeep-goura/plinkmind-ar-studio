import { Notice } from '../components/ui/Notice'

export function PrivacyPage() {
  return (
    <div className="border-flash max-w-2xl space-y-5 rounded-[1.75rem] p-8">
      <p className="text-eyebrow">Legal</p>
      <h1 className="text-3xl font-medium text-white">Privacy Policy</h1>
      <Notice tone="warning" title="Draft">
        This is a draft and needs legal review before any commercial use.
      </Notice>
      <h2 className="text-xl font-medium text-white">Right now</h2>
      <p className="text-sm leading-relaxed text-[#b2b0b7]">
        This preview site collects account email, workspace data, and uploaded AR assets for authorized
        beta creators via Supabase. Public experience pages count anonymous views and AR tracking
        events without tracking personal identities.
      </p>
      <h2 className="text-xl font-medium text-white">Planned</h2>
      <p className="text-sm leading-relaxed text-[#b2b0b7]">
        Before commercial launch, this policy will detail retention windows, workspace deletion
        guarantees, and third-party subprocessors in full legal form.
      </p>
    </div>
  )
}
