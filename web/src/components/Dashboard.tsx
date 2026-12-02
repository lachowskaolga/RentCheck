import { loadDashboardData } from "@/lib/data";
import { formatDate, formatPeriod } from "@/lib/format";
import Nav from "./Nav";
import Apartments from "./Apartments";

export default async function Dashboard() {
  const data = await loadDashboardData();

  if (!data) {
    return (
      <>
        <Nav dateLabel="brak danych" />
        <section className="nodata">
          <h2>Brak danych</h2>
          <p>
            Uruchom w terminalu <code>python rental_care.py export</code> i odśwież stronę.
          </p>
        </section>
      </>
    );
  }

  return (
    <>
      <Nav dateLabel={formatDate(data.today)} isDemo={data.isDemo} />
      <main id="top">
        <Apartments
          apartments={data.apartments}
          currentPeriod={data.current_period}
          unmatched={data.unmatched_messages ?? []}
          subtitle={`${formatPeriod(data.current_period)} · ${data.owner.name}`}
        />
      </main>
      <footer className="footer">
        <span>RentCheck</span>
      </footer>
    </>
  );
}
