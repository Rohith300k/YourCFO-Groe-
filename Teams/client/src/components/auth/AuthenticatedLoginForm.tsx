import { useAuth } from '@/lib/auth';
import { useToast } from '@/hooks/use-toast';
import LoginForm from './LoginForm';

export default function AuthenticatedLoginForm() {
  const { login, isLoading } = useAuth();
  const { toast } = useToast();

  const handleLogin = async (credentials: { username: string; password: string }) => {
    try {
      await login(credentials);
      toast({
        title: "Login successful", 
        description: "Welcome back!",
      });
    } catch (error) {
      console.error('Login error:', error);
      toast({
        title: "Login failed",
        description: error instanceof Error ? error.message : "Invalid credentials",
        variant: "destructive",
      });
    }
  };

  return <LoginForm onLogin={handleLogin} isLoading={isLoading} />;
}