import { Link, useSearchParams } from 'react-router-dom';
import { routes } from '@/lib/routes';
import { AuthLayout } from '../components/AuthLayout';
import { LoginForm } from '../components/LoginForm';

// Sign in. With `?next=` (sent here from a signed-in page) it says the learner will go back there.
export function LoginPage() {
  const [searchParams] = useSearchParams();
  const hasNext = searchParams.has('next');

  return (
    <AuthLayout
      title="Welcome back"
      description={hasNext ? 'Sign in to pick up where you left off.' : 'Sign in to continue learning.'}
      footer={
        <>
          New to Underhood?{' '}
          <Link to={routes.signup()} className="font-medium text-foreground underline underline-offset-4">
            Create a free account
          </Link>
        </>
      }
    >
      <LoginForm />
    </AuthLayout>
  );
}
