import LogoMark from '@/components/LogoMark';
import Link from 'next/link';

export const metadata = {
  title: 'Privacy & safety — Redmark',
  description: 'What Redmark stores, how your account is protected, and what Redmark is not.',
};

const H = ({ children }) => <h2 style={{ fontSize: 18, fontWeight: 600, letterSpacing: '-0.01em', margin: '32px 0 10px' }}>{children}</h2>;

export default function Privacy() {
  return (
    <div className="shell">
      <nav className="nav">
        <div className="container nav-in">
          <Link href="/" className="logo"><LogoMark /> Redmark <span className="paper">PAPER</span></Link>
          <div className="nav-right"><Link href="/signup" className="btn primary">Start free</Link></div>
        </div>
      </nav>
      <main className="container" style={{ maxWidth: 760, padding: '48px 20px 96px', lineHeight: 1.7 }}>
        <h1 className="page-title">Privacy &amp; safety</h1>
        <p className="muted">Plain-English answers to what Redmark keeps about you and how it's protected. Last updated November 2026.</p>

        <H>Redmark is a simulator</H>
        <p className="muted">All money on Redmark is virtual. We never ask for bank details, cards, UPI, PAN, Aadhaar or KYC, and you can't deposit or withdraw anything. If anyone claiming to be Redmark asks you for money or financial details, it isn't us.</p>

        <H>What we store</H>
        <ul className="rules">
          <li><b>Account:</b> your name, email address and a one-way bcrypt hash of your password. We can't see or recover your actual password.</li>
          <li><b>Paper portfolio:</b> your virtual balances, holdings, orders, watchlist, journal notes and league memberships.</li>
          <li><b>Leagues:</b> other members of a league can see your display name, your % return, your virtual portfolio value and your number of trades. Nothing else.</li>
        </ul>
        <p className="muted">We don't use advertising trackers and we don't sell data.</p>

        <H>AI coach</H>
        <p className="muted">When you click "Get AI review", your trade statistics and journal notes (no email address) are sent to an AI model through Vercel AI Gateway to write your review. Don't put personal information in your journal notes.</p>

        <H>How your account is protected</H>
        <ul className="rules">
          <li>Everything is served over HTTPS, with strict security headers.</li>
          <li>Passwords are hashed with bcrypt. After 5 wrong attempts an account is locked for 15 minutes.</li>
          <li>Login sessions use a signed, httpOnly cookie that page scripts can't read, and requests from other websites are blocked.</li>
          <li>Sign-ups, logins and API calls are rate-limited to slow down bots.</li>
        </ul>

        <H>Not advice</H>
        <p className="muted">Nothing on Redmark is investment, trading or tax advice. Charges and tax figures are educational estimates and may differ from your broker or your actual tax liability. Market data may be delayed.</p>

        <H>Deleting your data</H>
        <p className="muted">You can reset your paper account any time from the profile menu, or delete your account permanently with "Delete account" in the same menu. Deleting removes your login and all your paper-trading data.</p>

        <p style={{ marginTop: 40 }}><Link href="/" className="link">← Back to Redmark</Link></p>
      </main>
    </div>
  );
}
