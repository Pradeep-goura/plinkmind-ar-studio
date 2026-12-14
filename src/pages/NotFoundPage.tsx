import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <section className="border-flash mx-auto mt-10 max-w-lg rounded-[1.75rem] p-10 text-center">
      <p className="text-eyebrow">404</p>
      <h1 className="mt-2 text-3xl font-medium text-white">Page not found</h1>
      <p className="mt-3 text-sm text-[#b2b0b7]">The requested studio route could not be found.</p>
      <p className="mt-5">
        <Link to="/" className="btn-ice inline-block px-5 py-2 text-sm font-medium">
          Go back to Home
        </Link>
      </p>
    </section>
  )
}
