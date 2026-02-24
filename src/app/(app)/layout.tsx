// App pages layout — centered column with bottom nav padding
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="max-w-lg mx-auto px-4 pt-6 pb-24">
      {children}
    </main>
  );
}
