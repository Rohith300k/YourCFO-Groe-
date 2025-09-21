import { useState } from "react";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import QuickActions from "@/components/dashboard/quick-actions";
import TeamOverview from "@/components/dashboard/team-overview";
import BotChatPreview from "@/components/dashboard/bot-chat-preview";
import ReportModal from "@/components/modals/report-modal";
import { useToast } from "@/hooks/use-toast";

interface ReportConfig {
  type: string;
  startDate: string;
  endDate: string;
  includes: {
    taskCompletion: boolean;
    hoursWorked: boolean;
    productivity: boolean;
    botInteractions: boolean;
  };
}

export default function Dashboard() {
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const { toast } = useToast();

  const handleExportReport = () => {
    setIsReportModalOpen(true);
  };

  const handleGenerateReport = (config: ReportConfig) => {
    // In a real app, this would call the API to generate the report
    console.log("Generating report with config:", config);
    toast({
      title: "Report Generated",
      description: `${config.type} report has been generated successfully.`,
    });
  };

  const handleSendMessage = () => {
    toast({
      title: "Custom Message",
      description: "Send custom message feature would open here.",
    });
  };

  const handleAddEmployee = () => {
    toast({
      title: "Add Employee",
      description: "Add employee form would open here.",
    });
  };

  const handleBotSettings = () => {
    toast({
      title: "Bot Settings",
      description: "Bot configuration panel would open here.",
    });
  };

  return (
    <div className="min-h-screen flex bg-app-background" data-testid="dashboard-page">
      <Sidebar />
      
      <div className="flex-1 flex flex-col">
        <Header
          title="Dashboard Overview"
          description="Monitor your team's productivity and bot performance"
          showExportButton
          onExportClick={handleExportReport}
        />
        
        <main className="flex-1 p-6 overflow-y-auto">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            <div className="space-y-6">
              <QuickActions
                onSendMessage={handleSendMessage}
                onGenerateReport={handleExportReport}
                onAddEmployee={handleAddEmployee}
                onBotSettings={handleBotSettings}
              />
              <TeamOverview />
            </div>
          </div>
          
          <div className="mt-8">
            <BotChatPreview />
          </div>
        </main>
      </div>

      <ReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        onGenerate={handleGenerateReport}
      />
    </div>
  );
}
