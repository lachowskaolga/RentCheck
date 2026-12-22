import { loadDashboardData } from "@/lib/data";
import { LanguageProvider } from "./LanguageProvider";
import Nav from "./Nav";
import NoData from "./NoData";
import Apartments from "./Apartments";

export default async function Dashboard() {
  const data = await loadDashboardData();

  // LanguageProvider udostępnia wybrany język (PL/EN) wszystkim komponentom poniżej
  return (
    <LanguageProvider>
      {!data ? (
        <>
          <Nav />
          <NoData />
        </>
      ) : (
        <>
          <Nav today={data.today} isDemo={data.isDemo} />
          <main id="top">
            <Apartments
              apartments={data.apartments}
              currentPeriod={data.current_period}
              unmatched={data.unmatched_messages ?? []}
              ownerName={data.owner.name}
            />
          </main>
          <footer className="footer">
            <span>RentCheck</span>
          </footer>
        </>
      )}
    </LanguageProvider>
  );
}
