export default function Nav({ dateLabel, isDemo = false }: { dateLabel: string; isDemo?: boolean }) {
  return (
    <nav className="nav">
      <div className="nav__inner">
        <a className="nav__logo" href="#top">
          RENTCHECK<sup>®</sup>
        </a>
        <span className="nav__pill">{isDemo ? "Demo · dane testowe" : `Stan na ${dateLabel}`}</span>
      </div>
    </nav>
  );
}
