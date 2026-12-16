import { Link } from 'react-router-dom';
import { routes } from '@/lib/routes';
import { AuthLayout } from '../components/AuthLayout';
import { SignupForm } from '../components/SignupForm';

export function SignupPage() {
  return (
    <AuthLayout
      title="Create your account"
      description="Free while in early access. Start your first topic in a minute."
      footer={
        <>
          Already have an account?{' '}
          <Link to={routes.login()} className="font-medium text-foreground underline underline-offset-4">
            Sign in
          </Link>
        </>
      }
    >
      <SignupForm />
    </AuthLayout>
  );
}
