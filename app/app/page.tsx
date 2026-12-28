import { Desk } from "@/components/Desk";
import { Footer, Header } from "@/components/SiteChrome";

export const metadata = { title: "Listings desk | Debut" };

export default async function AppPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const sp = await searchParams;
  const id = typeof sp.id === "string" ? sp.id : null;
  return (
    <>
      <Header desk />
      <main>
        <Desk initialId={id} />
      </main>
      <Footer />
    </>
  );
}
