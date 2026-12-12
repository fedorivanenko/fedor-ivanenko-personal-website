import Footer from "@/components/layout/footer";
import { Header } from "@/components/layout/header";

export function WithHeaderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <div className="site-layout">
        <Header />
        {children}
      </div>
      <Footer />
    </>
  );
}
