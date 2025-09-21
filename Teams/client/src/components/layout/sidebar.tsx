import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  BarChart3, 
  Users, 
  CheckSquare, 
  FileText, 
  MessageSquare,
  ListTodo
} from "lucide-react";

const navigationItems = [
  {
    title: "Main",
    items: [
      { name: "Dashboard", href: "/", icon: BarChart3 },
      { name: "Employees", href: "/employees", icon: Users },
      { name: "Tasks", href: "/tasks", icon: CheckSquare },
      { name: "Todos", href: "/todos", icon: ListTodo },
      { name: "Reports", href: "/reports", icon: FileText },
      { name: "Telegram Bot", href: "/telegram", icon: MessageSquare },
    ]
  }
];

export default function Sidebar() {
  const [location] = useLocation();

  return (
    <div className="w-64 bg-surface shadow-lg h-screen" data-testid="sidebar">
      {/* Logo */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
            <MessageSquare className="text-primary-foreground text-xl" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-foreground">TodoBot</h1>
            <p className="text-sm text-muted-foreground">Admin Dashboard</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="mt-6">
        {navigationItems.map((section, sectionIndex) => (
          <div key={section.title} className={sectionIndex > 0 ? "mt-6" : ""}>
            <div className="px-6 py-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {section.title}
              </p>
            </div>
            <div className="space-y-1 px-3">
              {section.items.map((item) => (
                <Link key={item.href} href={item.href}>
                  <div
                    className={cn(
                      "flex items-center px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer",
                      location === item.href
                        ? "bg-blue-50 text-primary dark:bg-primary/10"
                        : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                    )}
                    data-testid={`nav-${item.name.toLowerCase().replace(' ', '-')}`}
                  >
                    <item.icon className="mr-3 h-4 w-4" />
                    {item.name}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </nav>
    </div>
  );
}
