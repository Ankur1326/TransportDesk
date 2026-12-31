export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[url('/media/minimal-geometric-corporate-wallpaper.png')] bg-cover bg-center md:left-64 print:hidden"
      />
      <div className="relative z-10">{children}</div>
    </>
  );
}
