"use client";

import { useLanguage } from "./LanguageProvider";

/** Komunikat, gdy rental_care.py nie zapisał jeszcze danych dla panelu. */
export default function NoData() {
  const { t } = useLanguage();
  return (
    <section className="nodata">
      <h2>{t.noDataTitle}</h2>
      <p>
        {t.noDataBefore} <code>python rental_care.py export</code> {t.noDataAfter}
      </p>
    </section>
  );
}
