import Link from 'next/link';

export default function NotFound() {
  return (
    <div
      className="min-h-screen supports-[height:100dvh]:min-h-dvh w-full relative overflow-hidden bg-cover bg-center bg-no-repeat px-4"
      style={{ backgroundImage: "url('/bg-image.webp')" }}
    >
      <div className="relative z-10 flex min-h-screen supports-[height:100dvh]:min-h-dvh items-center justify-center">
        <div className="text-center">
          <h1 className="mb-4 text-4xl font-semibold text-white">404</h1>
          <p className="mb-4 text-xl text-white/70">Oops! Page not found</p>
          <Link href="/" className="text-white underline hover:text-white/80">
            Return to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
