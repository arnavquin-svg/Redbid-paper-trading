import AuthForm from '@/components/AuthForm';
export const metadata = { title: 'Log in — Bullpen' };
export default function Page() {
  return <AuthForm mode="login" />;
}
