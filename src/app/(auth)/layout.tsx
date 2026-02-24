// Auth pages use the same max-width/padding as app pages, just no bottom nav
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="max-w-lg mx-auto px-4 pt-6 pb-12">
      {children}
    </main>
  );
}
