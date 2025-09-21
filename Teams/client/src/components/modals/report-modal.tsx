import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerate: (reportConfig: ReportConfig) => void;
}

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

export default function ReportModal({ isOpen, onClose, onGenerate }: ReportModalProps) {
  const [reportType, setReportType] = useState("daily");
  const [startDate, setStartDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [includes, setIncludes] = useState({
    taskCompletion: true,
    hoursWorked: true,
    productivity: false,
    botInteractions: false,
  });

  const handleGenerate = () => {
    onGenerate({
      type: reportType,
      startDate,
      endDate,
      includes,
    });
    onClose();
  };

  const handleIncludeChange = (key: keyof typeof includes, checked: boolean) => {
    setIncludes(prev => ({ ...prev, [key]: checked }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]" data-testid="report-modal">
        <DialogHeader>
          <DialogTitle>Generate Report</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="report-type">Report Type</Label>
            <Select value={reportType} onValueChange={setReportType}>
              <SelectTrigger data-testid="select-report-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="daily">Daily Summary</SelectItem>
                <SelectItem value="weekly">Weekly Report</SelectItem>
                <SelectItem value="monthly">Monthly Overview</SelectItem>
                <SelectItem value="custom">Custom Date Range</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Date Range</Label>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  data-testid="input-start-date"
                />
              </div>
              <div>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  data-testid="input-end-date"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Include</Label>
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="task-completion"
                  checked={includes.taskCompletion}
                  onCheckedChange={(checked) => handleIncludeChange('taskCompletion', !!checked)}
                  data-testid="checkbox-task-completion"
                />
                <Label htmlFor="task-completion" className="text-sm">
                  Task completion rates
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="hours-worked"
                  checked={includes.hoursWorked}
                  onCheckedChange={(checked) => handleIncludeChange('hoursWorked', !!checked)}
                  data-testid="checkbox-hours-worked"
                />
                <Label htmlFor="hours-worked" className="text-sm">
                  Hours worked
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="productivity"
                  checked={includes.productivity}
                  onCheckedChange={(checked) => handleIncludeChange('productivity', !!checked)}
                  data-testid="checkbox-productivity"
                />
                <Label htmlFor="productivity" className="text-sm">
                  Employee productivity scores
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="bot-interactions"
                  checked={includes.botInteractions}
                  onCheckedChange={(checked) => handleIncludeChange('botInteractions', !!checked)}
                  data-testid="checkbox-bot-interactions"
                />
                <Label htmlFor="bot-interactions" className="text-sm">
                  Bot interaction logs
                </Label>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} data-testid="button-cancel">
            Cancel
          </Button>
          <Button onClick={handleGenerate} data-testid="button-generate">
            Generate Report
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
