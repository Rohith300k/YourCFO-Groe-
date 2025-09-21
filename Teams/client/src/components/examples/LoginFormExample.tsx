import LoginForm from '../auth/LoginForm';

export default function LoginFormExample() {
  const handleLogin = (credentials: { username: string; password: string }) => {
    console.log('Login attempt:', credentials);
  };

  return <LoginForm onLogin={handleLogin} isLoading={false} />;
}