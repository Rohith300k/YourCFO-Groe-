import { Button } from "@/components/ui/button";
import { Bell, Download, ArrowLeft, Home, ChevronRight, LogOut, Settings } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import logoUrl from "@assets/image_1757773987728.png";
import headerBgUrl from "@assets/generated_images/Professional_CFO_dashboard_header_background_3f0bd22c.png";

interface HeaderProps {
  title: string;
  description: string;
  showExportButton?: boolean;
  onExportClick?: () => void;
  showBackButton?: boolean;
  backTo?: string;
}

export default function Header({ 
  title, 
  description, 
  showExportButton = false, 
  onExportClick,
  showBackButton = false,
  backTo = "/"
}: HeaderProps) {
  const [location] = useLocation();
  const { employee, user, hasAdminAccess, logout } = useAuth();
  
  const getBreadcrumbs = () => {
    const pathToName: Record<string, string> = {
      "/": "Dashboard",
      "/employees": "Employees", 
      "/tasks": "Tasks",
      "/reports": "Reports",
      "/telegram": "Telegram Bot",
      "/time-tracking": "Time Tracking",
      "/todos": "Department Todos"
    };
    
    const currentPage = pathToName[location] || "Page";
    
    return [
      { name: "Dashboard", href: "/" },
      ...(location !== "/" ? [{ name: currentPage, href: location }] : [])
    ];
  };

  const breadcrumbs = getBreadcrumbs();
  
  const displayName = employee?.name || user?.username || "User";
  const userInitials = displayName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  const userRole = hasAdminAccess ? "Admin" : "Employee";

  return (
    <header 
      className="bg-card border-b border-card-border px-6 py-4 shadow-sm relative overflow-hidden" 
      data-testid="header"
      style={{
        backgroundImage: `url(${headerBgUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }}
    >
      {/* Professional background overlay for text readability */}
      <div className="absolute inset-0 bg-white/85 dark:bg-slate-900/85 backdrop-blur-sm"></div>
      <div className="flex items-center justify-between max-w-[1400px] mx-auto relative z-10">
        {/* Left Section: Logo & Navigation */}
        <div className="flex items-center space-x-8">
          {/* yourCFO Logo */}
          <Link href="/">
            <div className="flex items-center space-x-3 hover:opacity-90 transition-opacity cursor-pointer" data-testid="logo-yourCFO">
              <img 
                src={logoUrl} 
                alt="yourCFO - partnering your growth" 
                className="h-10 w-auto"
              />
            </div>
          </Link>
          
          {/* Breadcrumbs & Page Info */}
          <div className="flex-1">
            {/* Breadcrumbs */}
            <div className="flex items-center space-x-2 mb-1">
              {showBackButton && location !== "/" && (
                <Link href={backTo}>
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0 mr-2" data-testid="button-back">
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                </Link>
              )}
              
              <div className="flex items-center space-x-1 text-sm text-muted-foreground">
                <Home className="h-4 w-4" />
                {breadcrumbs.map((crumb, index) => (
                  <div key={crumb.href} className="flex items-center">
                    {index > 0 && <ChevronRight className="h-4 w-4 mx-1" />}
                    {index === breadcrumbs.length - 1 ? (
                      <span className="text-foreground font-medium">{crumb.name}</span>
                    ) : (
                      <Link href={crumb.href}>
                        <span className="hover:text-primary transition-colors cursor-pointer">
                          {crumb.name}
                        </span>
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Page Title and Description */}
            <div>
              <h1 className="text-xl font-semibold text-foreground leading-tight" data-testid="header-title">
                {title}
              </h1>
              <p className="text-sm text-muted-foreground" data-testid="header-description">
                {description}
              </p>
            </div>
          </div>
        </div>
        
        {/* Right Section: Actions & Profile */}
        <div className="flex items-center space-x-4">
          {showExportButton && (
            <Button 
              onClick={onExportClick}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
              data-testid="button-export"
            >
              <Download className="h-4 w-4 mr-2" />
              Export Report
            </Button>
          )}
          
          <div className="relative">
            <Button 
              variant="outline" 
              size="icon" 
              className="w-9 h-9"
              data-testid="button-notifications"
            >
              <Bell className="h-4 w-4" />
            </Button>
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-destructive rounded-full"></span>
          </div>
          
          {/* User Profile Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <div className="flex items-center space-x-3 cursor-pointer hover:bg-muted/50 px-3 py-2 rounded-lg transition-colors" data-testid="user-profile-dropdown">
                <Avatar className="w-9 h-9">
                  <AvatarFallback className="bg-primary text-primary-foreground font-medium">
                    {userInitials}
                  </AvatarFallback>
                </Avatar>
                <div className="text-left">
                  <div className="text-sm font-medium text-foreground" data-testid="text-user-name">
                    {displayName}
                  </div>
                  <div className="text-xs text-muted-foreground" data-testid="text-user-role">
                    {userRole}
                  </div>
                </div>
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem asChild>
                <Link href="/my-profile">
                  <Settings className="mr-2 h-4 w-4" />
                  <span>My Profile</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={logout} className="text-destructive">
                <LogOut className="mr-2 h-4 w-4" />
                <span>Sign out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
