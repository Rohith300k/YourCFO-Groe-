import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Smartphone, LogIn } from "lucide-react";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import logoUrl from "@assets/image_1757773987728.png";

export default function SimpleLogin() {
  const [phoneNumber, setPhoneNumber] = useState("");
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const { login, isLoading } = useAuth();

  const handleLogin = async () => {
    if (!phoneNumber.trim()) {
      toast({
        title: "Phone Number Required",
        description: "Please enter your phone number to login.",
        variant: "destructive"
      });
      return;
    }

    try {
      await login(phoneNumber.trim());
      
      toast({
        title: "Login Successful",
        description: "Welcome! Redirecting to your dashboard..."
      });
      
      // Navigation will be handled by the App.tsx routing logic
      // based on the auth context state that was just updated
      
    } catch (error) {
      console.error('Login error:', error);
      toast({
        title: "Login Failed",
        description: "Invalid phone number or account inactive. Please check your number and try again.",
        variant: "destructive"
      });
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleLogin();
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <Card className="shadow-lg border border-card-border bg-card">
          <CardHeader className="text-center space-y-6 pb-8">
            {/* yourCFO Logo */}
            <div className="flex justify-center">
              <img 
                src={logoUrl} 
                alt="yourCFO - partnering your growth" 
                className="h-16 w-auto"
                data-testid="logo-yourCFO-login"
              />
            </div>
            <div>
              <CardTitle className="text-2xl font-semibold text-foreground">
                Employee Portal
              </CardTitle>
              <CardDescription className="text-muted-foreground mt-2">
                Access your time tracking and KRA dashboard
              </CardDescription>
            </div>
          </CardHeader>
          
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="phone" className="text-sm font-medium text-foreground">
                Mobile Number
              </Label>
              <Input
                id="phone"
                type="tel"
                placeholder="Enter your mobile number"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                onKeyPress={handleKeyPress}
                className="h-12 text-lg"
                data-testid="input-phone-number"
                disabled={isLoading}
              />
              <p className="text-xs text-muted-foreground">
                Admin users: Please use your registered admin number
              </p>
            </div>
            
            <Button 
              onClick={handleLogin}
              disabled={isLoading || !phoneNumber.trim()}
              className="w-full h-12 text-lg font-medium"
              data-testid="button-login"
            >
              {isLoading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Logging in...
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <LogIn className="w-5 h-5" />
                  Login
                </div>
              )}
            </Button>
            
            <div className="text-center text-sm text-gray-500 dark:text-gray-400">
              <p>Need access? Contact your administrator to register your mobile number.</p>
            </div>
          </CardContent>
        </Card>
        
        <div className="mt-6 text-center text-xs text-gray-500 dark:text-gray-400">
          <p>Secure authentication • Session-based login</p>
        </div>
      </div>
    </div>
  );
}