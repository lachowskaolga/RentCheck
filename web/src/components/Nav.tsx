export default function Nav({ dateLabel }: { dateLabel: string }) {
  return (
    <nav className="nav">
      <div className="nav__inner">
        <a className="nav__logo" href="#top">
          RENTCHECK<sup>®</sup>
        </a>
        <span className="nav__pill">Stan na {dateLabel}</span>
      </div>
    </nav>
  );
}
