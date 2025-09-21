import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, FileDown, UserPlus, Settings } from "lucide-react";

interface QuickActionsProps {
  onSendMessage?: () => void;
  onGenerateReport?: () => void;
  onAddEmployee?: () => void;
  onBotSettings?: () => void;
}

export default function QuickActions({
  onSendMessage,
  onGenerateReport,
  onAddEmployee,
  onBotSettings
}: QuickActionsProps) {
  return (
    <Card className="bg-surface shadow-sm border border-border" data-testid="quick-actions">
      <CardHeader>
        <h3 className="text-lg font-semibold text-foreground">Quick Actions</h3>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <Button 
            onClick={onSendMessage}
            className="w-full bg-primary text-primary-foreground hover:bg-primary/90 justify-start"
            data-testid="button-send-message"
          >
            <Plus className="mr-3 h-4 w-4" />
            Send Custom Message
          </Button>
          
          <Button 
            onClick={onGenerateReport}
            variant="outline" 
            className="w-full justify-start"
            data-testid="button-generate-report"
          >
            <FileDown className="mr-3 h-4 w-4" />
            Generate Report
          </Button>
          
          <Button 
            onClick={onAddEmployee}
            variant="outline" 
            className="w-full justify-start"
            data-testid="button-add-employee"
          >
            <UserPlus className="mr-3 h-4 w-4" />
            Add Employee
          </Button>
          
          <Button 
            onClick={onBotSettings}
            variant="outline" 
            className="w-full justify-start"
            data-testid="button-bot-settings"
          >
            <Settings className="mr-3 h-4 w-4" />
            Bot Settings
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
