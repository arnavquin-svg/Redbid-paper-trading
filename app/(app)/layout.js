import { redirect } from 'next/navigation';
import { getSession } from '@/lib/session';
import AppNav from '@/components/AppNav';
import IndexStrip from '@/components/IndexStrip';

export default async function AppLayout({ children }) {
  const session = await getSession();
  if (!session) redirect('/login');
  return (
    <div className="shell">
      <AppNav name={session.name} email={session.email} />
      <IndexStrip />
      <main className="page">
        <div className="container">{children}</div>
      </main>
      <footer className="foot">
        <div className="container between wrap">
          <span>Paper trading account: all balances and trades are virtual. Not a broker. Market data may be delayed by up to 15 minutes.</span>
          <span>Redmark © {new Date().getFullYear()}</span>
        </div>
      </footer>
    </div>
  );
}
