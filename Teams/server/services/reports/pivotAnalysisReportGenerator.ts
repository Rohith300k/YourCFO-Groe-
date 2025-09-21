import ExcelJS from 'exceljs';
import { format } from 'date-fns';
import { type Employee, type TimeEntry, type Task } from "@shared/schema";
import { KRAReportGenerator } from './kraReportGenerator';
import { KRAMetricsCalculator } from './metrics';
import { type IStorage } from '../../storage';
import { GroupingHelpers } from '@shared/utils/groupingHelpers';

export interface PivotAnalysisData {
  date: string;
  taskActivity: string;
  taskGroup: string;
  employeeHours: Record<string, number>;
  totalHours: number;
}

export interface GroupedAnalysisData {
  group: string;
  activities: {
    activity: string;
    employeeHours: Record<string, number>;
    totalHours: number;
    percentage: number;
  }[];
  groupTotalHours: number;
  groupPercentage: number;
}

export class PivotAnalysisReportGenerator {
  private workbook: ExcelJS.Workbook;
  
  // Use exact same brand colors as KRA reports
  private static readonly BRAND_COLORS = {
    primaryBlue: 'FF1E40AF',    // yourCFO blue for "your"
    accentRed: 'FFDC2626',      // yourCFO red for "CFO" 
    accentGreen: 'FF059669',    // yourCFO green for "partnering your growth"
    lightBackground: 'FFF8FAFC', // Light blue background
    headerBackground: 'FFE2E8F0', // Soft blue-gray for headers
    textDark: 'FF1E293B'        // Professional dark text
  } as const;

  constructor() {
    this.workbook = new ExcelJS.Workbook();
  }

  async generateMultiSheetReport(
    employees: Employee[],
    timeEntries: TimeEntry[],
    tasks: Task[],
    departmentName: string,
    startDate: Date,
    endDate: Date,
    storage: IStorage
  ): Promise<Buffer> {
    // Create the main team pivot analysis sheet
    await this.createTeamPivotSheet(employees, timeEntries, tasks, departmentName, startDate, endDate, storage);
    
    // Create individual KRA sheets for each employee
    await this.createIndividualKRASheets(employees, timeEntries, tasks, startDate, endDate, storage);
    
    return await this.workbook.xlsx.writeBuffer() as Buffer;
  }

  private async createTeamPivotSheet(
    employees: Employee[],
    timeEntries: TimeEntry[],
    tasks: Task[],
    departmentName: string,
    startDate: Date,
    endDate: Date,
    storage: IStorage
  ): Promise<void> {
    const worksheet = this.workbook.addWorksheet('Team Pivot Analysis', {
      pageSetup: {
        paperSize: 9, // A4
        orientation: 'landscape', // Landscape for better team member columns visibility
        margins: {
          left: 0.5,
          right: 0.5,
          top: 0.5,
          bottom: 0.5,
          header: 0.3,
          footer: 0.3
        }
      }
    });
    
    // Hide grid lines for professional appearance
    worksheet.views = [{ showGridLines: false }];
    
    // Setup dynamic column widths based on number of employees
    const employeeNames = Array.from(new Set(employees.map(emp => emp.name))).sort();
    const baseColumns = [
      { key: 'A', width: 2 },   // Buffer
      { key: 'B', width: 25 },  // Group/Activity
      { key: 'C', width: 18 },  // Activity details
    ];
    
    // Add employee columns
    const employeeColumns = employeeNames.map((_, index) => ({
      key: String.fromCharCode(68 + index), // D, E, F, etc.
      width: 12
    }));
    
    // Add total and percentage columns
    const finalColumns = [
      { key: String.fromCharCode(68 + employeeNames.length), width: 12 }, // Total Hours
      { key: String.fromCharCode(69 + employeeNames.length), width: 12 }, // Percentage
    ];
    
    worksheet.columns = [...baseColumns, ...employeeColumns, ...finalColumns];

    let currentRow = 1;
    
    // Company header with yourCFO branding
    currentRow = await this.createCompanyHeader(worksheet, currentRow, employeeNames.length);
    
    // Report title
    currentRow = this.createReportTitle(worksheet, currentRow, departmentName, startDate, endDate, employeeNames.length);
    
    // Process and group the data using sophisticated todo-based grouping
    const groupedData = await this.processAndGroupData(timeEntries, tasks, employees, storage);
    
    // Group-wise breakdown section
    currentRow = this.createGroupWiseBreakdown(worksheet, currentRow, groupedData, employeeNames);
    
    // Team summary metrics
    currentRow = this.createTeamSummary(worksheet, currentRow, groupedData, employeeNames);
    
    // Hierarchical activity breakdown
    currentRow = this.createHierarchicalBreakdown(worksheet, currentRow, groupedData, employeeNames);
  }

  private async createCompanyHeader(worksheet: ExcelJS.Worksheet, startRow: number, employeeCount: number): Promise<number> {
    let currentRow = startRow;
    
    // Calculate column span based on number of employees: B to last data column
    // Columns: A(buffer), B(group), C(details), D->(employees), Total, Percentage
    // Last column = String.fromCharCode(65 + 3 + employeeCount + 2 - 1) = String.fromCharCode(69 + employeeCount)
    const lastCol = String.fromCharCode(69 + employeeCount);
    
    // Main company name with rich text - "your" in blue, "CFO" in red
    worksheet.mergeCells(`B${currentRow}:${lastCol}${currentRow}`);
    const companyCell = worksheet.getCell(`B${currentRow}`);
    
    companyCell.value = {
      richText: [
        {
          text: 'your',
          font: { size: 26, bold: true, color: { argb: PivotAnalysisReportGenerator.BRAND_COLORS.primaryBlue } }
        },
        {
          text: 'CFO',
          font: { size: 26, bold: true, color: { argb: PivotAnalysisReportGenerator.BRAND_COLORS.accentRed } }
        }
      ]
    };
    
    companyCell.style = {
      alignment: { horizontal: 'center', vertical: 'middle' },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: PivotAnalysisReportGenerator.BRAND_COLORS.lightBackground } }
    };
    
    this.applyBordersToMergedRange(worksheet, `B${currentRow}:${lastCol}${currentRow}`, this.getThickBorders());
    worksheet.getRow(currentRow).height = 45;
    currentRow++;
    
    // Tagline with yourCFO green color
    worksheet.mergeCells(`B${currentRow}:${lastCol}${currentRow}`);
    const taglineCell = worksheet.getCell(`B${currentRow}`);
    taglineCell.value = 'partnering your growth';
    taglineCell.style = {
      font: { size: 14, italic: true, color: { argb: PivotAnalysisReportGenerator.BRAND_COLORS.accentGreen } },
      alignment: { horizontal: 'center', vertical: 'middle' },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: PivotAnalysisReportGenerator.BRAND_COLORS.lightBackground } }
    };
    
    this.applyBordersToMergedRange(worksheet, `B${currentRow}:${lastCol}${currentRow}`, this.getMediumBorders());
    worksheet.getRow(currentRow).height = 30;
    currentRow++;
    
    return currentRow;
  }

  private createReportTitle(worksheet: ExcelJS.Worksheet, startRow: number, departmentName: string, startDate: Date, endDate: Date, employeeCount: number): number {
    let currentRow = startRow + 1;
    
    // Calculate last column based on employee count
    const lastCol = String.fromCharCode(69 + employeeCount);
    const dateRange = `${format(startDate, 'MMM dd, yyyy')} - ${format(endDate, 'MMM dd, yyyy')}`;
    
    // Report title
    worksheet.mergeCells(`B${currentRow}:${lastCol}${currentRow}`);
    const titleCell = worksheet.getCell(`B${currentRow}`);
    titleCell.value = `TEAM PIVOT ANALYSIS - ${departmentName}`;
    titleCell.style = {
      font: { name: 'Calibri', size: 18, bold: true, color: { argb: PivotAnalysisReportGenerator.BRAND_COLORS.textDark } },
      alignment: { horizontal: 'center', vertical: 'middle' }
    };
    worksheet.getRow(currentRow).height = 35;
    currentRow++;
    
    // Date range
    worksheet.mergeCells(`B${currentRow}:${lastCol}${currentRow}`);
    const dateCell = worksheet.getCell(`B${currentRow}`);
    dateCell.value = `Period: ${dateRange}`;
    dateCell.style = {
      font: { name: 'Calibri', size: 14, bold: true, color: { argb: PivotAnalysisReportGenerator.BRAND_COLORS.primaryBlue } },
      alignment: { horizontal: 'center', vertical: 'middle' }
    };
    worksheet.getRow(currentRow).height = 30;
    currentRow += 2;
    
    return currentRow;
  }

  private createGroupWiseBreakdown(worksheet: ExcelJS.Worksheet, startRow: number, groupedData: GroupedAnalysisData[], employeeNames: string[]): number {
    let currentRow = startRow;
    
    // Calculate last column based on employee count
    const employeeCount = employeeNames.length;
    const lastCol = String.fromCharCode(69 + employeeCount);
    
    // Section header with green theme
    worksheet.mergeCells(`B${currentRow}:${lastCol}${currentRow}`);
    const sectionHeader = worksheet.getCell(`B${currentRow}`);
    sectionHeader.value = 'GROUP-WISE BREAKDOWN';
    sectionHeader.style = {
      font: { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: PivotAnalysisReportGenerator.BRAND_COLORS.accentGreen } },
      alignment: { horizontal: 'center', vertical: 'middle' }
    };
    
    this.applyBordersToMergedRange(worksheet, `B${currentRow}:${lastCol}${currentRow}`, this.getThickBorders());
    worksheet.getRow(currentRow).height = 30;
    currentRow++;
    
    // Create table headers including employee names
    const headers = ['Group', 'Hours', 'Activities', 'Percentage', ...employeeNames];
    
    headers.forEach((header, index) => {
      const colLetter = String.fromCharCode(66 + index); // B, C, D, E, F, G, etc.
      const headerCell = worksheet.getCell(`${colLetter}${currentRow}`);
      headerCell.value = header;
      headerCell.style = {
        font: { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: PivotAnalysisReportGenerator.BRAND_COLORS.primaryBlue } },
        alignment: { horizontal: 'center', vertical: 'middle' }
      };
      this.applyCellBorders(headerCell, this.getAllBorders());
    });
    
    worksheet.getRow(currentRow).height = 25;
    currentRow++;
    
    // Add group data rows
    groupedData.forEach((group, groupIndex) => {
      const isEvenGroup = groupIndex % 2 === 0;
      const groupFillColor = isEvenGroup ? 'FFECF3FF' : 'FFF0F8FF';
      
      // Group name
      const groupCell = worksheet.getCell(`B${currentRow}`);
      groupCell.value = group.group;
      groupCell.style = {
        font: { name: 'Calibri', size: 11, bold: true, color: { argb: PivotAnalysisReportGenerator.BRAND_COLORS.primaryBlue } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: groupFillColor } },
        alignment: { horizontal: 'left', vertical: 'middle' }
      };
      this.applyCellBorders(groupCell, this.getAllBorders());
      
      // Group total hours
      const hoursCell = worksheet.getCell(`C${currentRow}`);
      hoursCell.value = `${group.groupTotalHours.toFixed(1)}`;
      hoursCell.style = {
        font: { name: 'Calibri', size: 11, bold: true, color: { argb: PivotAnalysisReportGenerator.BRAND_COLORS.accentGreen } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: groupFillColor } },
        alignment: { horizontal: 'right', vertical: 'middle' }
      };
      this.applyCellBorders(hoursCell, this.getAllBorders());
      
      // Activities count
      const activitiesCell = worksheet.getCell(`D${currentRow}`);
      activitiesCell.value = group.activities.length;
      activitiesCell.style = {
        font: { name: 'Calibri', size: 11, bold: true },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: groupFillColor } },
        alignment: { horizontal: 'center', vertical: 'middle' }
      };
      this.applyCellBorders(activitiesCell, this.getAllBorders());
      
      // Group percentage
      const percentCell = worksheet.getCell(`E${currentRow}`);
      percentCell.value = `${group.groupPercentage.toFixed(1)}%`;
      percentCell.style = {
        font: { name: 'Calibri', size: 11, bold: true, color: { argb: PivotAnalysisReportGenerator.BRAND_COLORS.accentRed } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: groupFillColor } },
        alignment: { horizontal: 'right', vertical: 'middle' }
      };
      this.applyCellBorders(percentCell, this.getAllBorders());
      
      // Employee hours for this group
      employeeNames.forEach((employeeName, empIndex) => {
        const empCol = String.fromCharCode(70 + empIndex); // F, G, H, etc.
        const empCell = worksheet.getCell(`${empCol}${currentRow}`);
        
        // Calculate total hours for this employee in this group
        const employeeGroupHours = group.activities.reduce((total, activity) => {
          return total + (activity.employeeHours[employeeName] || 0);
        }, 0);
        
        empCell.value = employeeGroupHours > 0 ? `${employeeGroupHours.toFixed(1)}` : '';
        empCell.style = {
          font: { name: 'Calibri', size: 11, bold: true, color: { argb: PivotAnalysisReportGenerator.BRAND_COLORS.primaryBlue } },
          fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: groupFillColor } },
          alignment: { horizontal: 'center', vertical: 'middle' }
        };
        this.applyCellBorders(empCell, this.getAllBorders());
      });
      
      worksheet.getRow(currentRow).height = 25;
      currentRow++;
    });
    
    return currentRow + 1; // Add extra spacing
  }

  private async processAndGroupData(
    timeEntries: TimeEntry[], 
    tasks: Task[], 
    employees: Employee[], 
    storage: IStorage
  ): Promise<GroupedAnalysisData[]> {
    const employeeMap = new Map(employees.map(emp => [emp.id, emp]));
    
    // Use sophisticated grouping logic from shared helper
    const { groupedData } = await GroupingHelpers.groupTimeEntriesForPivotAnalysis(
      timeEntries, 
      employees, 
      storage
    );
    
    // Calculate totals and percentages
    const totalHours = timeEntries.reduce((sum, entry) => sum + entry.hours, 0);
    
    const result: GroupedAnalysisData[] = [];
    
    // Convert the grouped data structure to our expected format
    groupedData.forEach((activityMap, groupName) => {
      const activities: {
        activity: string;
        employeeHours: Record<string, number>;
        totalHours: number;
        percentage: number;
      }[] = [];
      
      let groupTotalHours = 0;
      
      activityMap.forEach((activityData, activityName) => {
        activities.push({
          activity: activityName,
          employeeHours: activityData.employeeHours,
          totalHours: activityData.totalHours,
          percentage: totalHours > 0 ? (activityData.totalHours / totalHours) * 100 : 0
        });
        
        groupTotalHours += activityData.totalHours;
      });
      
      // Sort activities by total hours descending
      activities.sort((a, b) => b.totalHours - a.totalHours);
      
      result.push({
        group: groupName,
        activities,
        groupTotalHours,
        groupPercentage: totalHours > 0 ? (groupTotalHours / totalHours) * 100 : 0
      });
    });
    
    // Sort groups by total hours descending
    result.sort((a, b) => b.groupTotalHours - a.groupTotalHours);
    
    return result;
  }

  private createTeamSummary(worksheet: ExcelJS.Worksheet, startRow: number, groupedData: GroupedAnalysisData[], employeeNames: string[]): number {
    let currentRow = startRow;
    
    // Calculate last column based on employee count
    const lastCol = String.fromCharCode(69 + employeeNames.length);
    
    // Section header
    worksheet.mergeCells(`B${currentRow}:${lastCol}${currentRow}`);
    const summaryHeader = worksheet.getCell(`B${currentRow}`);
    summaryHeader.value = 'TEAM PERFORMANCE SUMMARY';
    summaryHeader.style = {
      font: { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: PivotAnalysisReportGenerator.BRAND_COLORS.primaryBlue } },
      alignment: { horizontal: 'center', vertical: 'middle' }
    };
    
    this.applyBordersToMergedRange(worksheet, `B${currentRow}:${lastCol}${currentRow}`, this.getThickBorders());
    worksheet.getRow(currentRow).height = 30;
    currentRow++;
    
    // Calculate summary metrics
    const totalHours = groupedData.reduce((sum, group) => sum + group.groupTotalHours, 0);
    const totalGroups = groupedData.length;
    const totalActivities = groupedData.reduce((sum, group) => sum + group.activities.length, 0);
    const activeEmployees = employeeNames.length;
    
    // Create metrics grid
    const summaryMetrics = [
      { label: 'Total Hours', value: `${totalHours.toFixed(1)}`, color: 'FF0EA5E9' },
      { label: 'Active Team Members', value: activeEmployees.toString(), color: 'FF10B981' },
      { label: 'Groups Involved', value: totalGroups.toString(), color: 'FF8B5CF6' },
      { label: 'Total Activities', value: totalActivities.toString(), color: 'FFF59E0B' }
    ];
    
    // Display metrics in 2x2 grid
    for (let i = 0; i < summaryMetrics.length; i += 2) {
      const leftMetric = summaryMetrics[i];
      const rightMetric = summaryMetrics[i + 1];
      
      const midCol = String.fromCharCode(68 + Math.floor(employeeNames.length / 2));
      
      // Left metric
      worksheet.mergeCells(`B${currentRow}:${midCol}${currentRow}`);
      const leftCell = worksheet.getCell(`B${currentRow}`);
      leftCell.value = `${leftMetric.label}: ${leftMetric.value}`;
      leftCell.style = {
        font: { name: 'Calibri', size: 12, bold: true, color: { argb: leftMetric.color } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8F9FA' } },
        alignment: { horizontal: 'center', vertical: 'middle' }
      };
      this.applyBordersToMergedRange(worksheet, `B${currentRow}:${midCol}${currentRow}`, this.getAllBorders());
      
      // Right metric
      if (rightMetric) {
        const nextCol = String.fromCharCode(68 + Math.floor(employeeNames.length / 2) + 1);
        worksheet.mergeCells(`${nextCol}${currentRow}:${lastCol}${currentRow}`);
        const rightCell = worksheet.getCell(`${nextCol}${currentRow}`);
        rightCell.value = `${rightMetric.label}: ${rightMetric.value}`;
        rightCell.style = {
          font: { name: 'Calibri', size: 12, bold: true, color: { argb: rightMetric.color } },
          fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8F9FA' } },
          alignment: { horizontal: 'center', vertical: 'middle' }
        };
        this.applyBordersToMergedRange(worksheet, `${nextCol}${currentRow}:${lastCol}${currentRow}`, this.getAllBorders());
      }
      
      worksheet.getRow(currentRow).height = 28;
      currentRow++;
    }
    
    return currentRow + 1;
  }

  private createHierarchicalBreakdown(worksheet: ExcelJS.Worksheet, startRow: number, groupedData: GroupedAnalysisData[], employeeNames: string[]): number {
    let currentRow = startRow;
    
    // Calculate last column based on employee count
    const lastCol = String.fromCharCode(69 + employeeNames.length);
    
    // Section header with green theme
    worksheet.mergeCells(`B${currentRow}:${lastCol}${currentRow}`);
    const sectionHeader = worksheet.getCell(`B${currentRow}`);
    sectionHeader.value = 'HIERARCHICAL ACTIVITY BREAKDOWN';
    sectionHeader.style = {
      font: { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: PivotAnalysisReportGenerator.BRAND_COLORS.accentGreen } },
      alignment: { horizontal: 'center', vertical: 'middle' }
    };
    
    this.applyBordersToMergedRange(worksheet, `B${currentRow}:${lastCol}${currentRow}`, this.getThickBorders());
    worksheet.getRow(currentRow).height = 30;
    currentRow++;
    
    // Create table headers
    const headers = ['Group/Activity', 'Details', ...employeeNames, 'Total Hours', 'Percentage'];
    headers.forEach((header, index) => {
      const colLetter = String.fromCharCode(66 + index); // B, C, D, E...
      const headerCell = worksheet.getCell(`${colLetter}${currentRow}`);
      headerCell.value = header;
      headerCell.style = {
        font: { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: PivotAnalysisReportGenerator.BRAND_COLORS.primaryBlue } },
        alignment: { horizontal: 'center', vertical: 'middle' }
      };
      this.applyCellBorders(headerCell, this.getAllBorders());
    });
    
    worksheet.getRow(currentRow).height = 25;
    currentRow++;
    
    // Add group and activity data
    groupedData.forEach((group, groupIndex) => {
      const isEvenGroup = groupIndex % 2 === 0;
      const groupFillColor = isEvenGroup ? 'FFECF3FF' : 'FFF0F8FF';
      
      // Group header row
      const groupCell = worksheet.getCell(`B${currentRow}`);
      groupCell.value = group.group;
      groupCell.style = {
        font: { name: 'Calibri', size: 12, bold: true, color: { argb: PivotAnalysisReportGenerator.BRAND_COLORS.primaryBlue } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: groupFillColor } },
        alignment: { horizontal: 'left', vertical: 'middle' }
      };
      this.applyCellBorders(groupCell, this.getAllBorders());
      
      // Group summary in Details column
      const detailsCell = worksheet.getCell(`C${currentRow}`);
      detailsCell.value = `${group.activities.length} activities`;
      detailsCell.style = {
        font: { name: 'Calibri', size: 11, italic: true },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: groupFillColor } },
        alignment: { horizontal: 'left', vertical: 'middle' }
      };
      this.applyCellBorders(detailsCell, this.getAllBorders());
      
      // Group totals for each employee
      employeeNames.forEach((empName, empIndex) => {
        const empCol = String.fromCharCode(68 + empIndex);
        const empCell = worksheet.getCell(`${empCol}${currentRow}`);
        const empTotal = group.activities.reduce((sum, activity) => sum + (activity.employeeHours[empName] || 0), 0);
        empCell.value = empTotal > 0 ? empTotal.toFixed(1) : '';
        empCell.style = {
          font: { name: 'Calibri', size: 11, bold: true },
          fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: groupFillColor } },
          alignment: { horizontal: 'right', vertical: 'middle' }
        };
        this.applyCellBorders(empCell, this.getAllBorders());
      });
      
      // Group total hours
      const totalCol = String.fromCharCode(68 + employeeNames.length);
      const totalCell = worksheet.getCell(`${totalCol}${currentRow}`);
      totalCell.value = group.groupTotalHours.toFixed(1);
      totalCell.style = {
        font: { name: 'Calibri', size: 11, bold: true, color: { argb: PivotAnalysisReportGenerator.BRAND_COLORS.primaryBlue } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: groupFillColor } },
        alignment: { horizontal: 'right', vertical: 'middle' }
      };
      this.applyCellBorders(totalCell, this.getAllBorders());
      
      // Group percentage
      const percentCol = String.fromCharCode(69 + employeeNames.length);
      const percentCell = worksheet.getCell(`${percentCol}${currentRow}`);
      percentCell.value = `${group.groupPercentage.toFixed(1)}%`;
      percentCell.style = {
        font: { name: 'Calibri', size: 11, bold: true, color: { argb: PivotAnalysisReportGenerator.BRAND_COLORS.accentGreen } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: groupFillColor } },
        alignment: { horizontal: 'right', vertical: 'middle' }
      };
      this.applyCellBorders(percentCell, this.getAllBorders());
      
      worksheet.getRow(currentRow).height = 25;
      currentRow++;
      
      // Activity rows
      group.activities.forEach((activity, actIndex) => {
        const isEvenActivity = actIndex % 2 === 0;
        const activityFillColor = isEvenActivity ? 'FFFFFFFF' : 'FFF8F9FA';
        
        // Activity name (indented)
        const activityCell = worksheet.getCell(`B${currentRow}`);
        activityCell.value = `  • ${activity.activity}`;
        activityCell.style = {
          font: { name: 'Calibri', size: 10 },
          fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: activityFillColor } },
          alignment: { horizontal: 'left', vertical: 'middle' }
        };
        this.applyCellBorders(activityCell, this.getAllBorders());
        
        // Activity hours summary
        const actDetailsCell = worksheet.getCell(`C${currentRow}`);
        actDetailsCell.value = `${activity.totalHours.toFixed(1)} total`;
        actDetailsCell.style = {
          font: { name: 'Calibri', size: 10 },
          fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: activityFillColor } },
          alignment: { horizontal: 'left', vertical: 'middle' }
        };
        this.applyCellBorders(actDetailsCell, this.getAllBorders());
        
        // Employee hours for this activity
        employeeNames.forEach((empName, empIndex) => {
          const empCol = String.fromCharCode(68 + empIndex);
          const empCell = worksheet.getCell(`${empCol}${currentRow}`);
          const empHours = activity.employeeHours[empName] || 0;
          empCell.value = empHours > 0 ? empHours.toFixed(1) : '';
          empCell.style = {
            font: { name: 'Calibri', size: 10 },
            fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: activityFillColor } },
            alignment: { horizontal: 'right', vertical: 'middle' }
          };
          this.applyCellBorders(empCell, this.getAllBorders());
        });
        
        // Activity total
        const actTotalCol = String.fromCharCode(68 + employeeNames.length);
        const actTotalCell = worksheet.getCell(`${actTotalCol}${currentRow}`);
        actTotalCell.value = activity.totalHours.toFixed(1);
        actTotalCell.style = {
          font: { name: 'Calibri', size: 10 },
          fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: activityFillColor } },
          alignment: { horizontal: 'right', vertical: 'middle' }
        };
        this.applyCellBorders(actTotalCell, this.getAllBorders());
        
        // Activity percentage
        const actPercentCol = String.fromCharCode(69 + employeeNames.length);
        const actPercentCell = worksheet.getCell(`${actPercentCol}${currentRow}`);
        actPercentCell.value = `${activity.percentage.toFixed(1)}%`;
        actPercentCell.style = {
          font: { name: 'Calibri', size: 10 },
          fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: activityFillColor } },
          alignment: { horizontal: 'right', vertical: 'middle' }
        };
        this.applyCellBorders(actPercentCell, this.getAllBorders());
        
        worksheet.getRow(currentRow).height = 22;
        currentRow++;
      });
      
      currentRow++; // Extra spacing between groups
    });
    
    return currentRow;
  }

  private async createIndividualKRASheets(
    employees: Employee[],
    timeEntries: TimeEntry[],
    tasks: Task[],
    startDate: Date,
    endDate: Date,
    storage: IStorage
  ): Promise<void> {
    const year = startDate.getFullYear();
    const month = startDate.getMonth() + 1;
    
    for (const employee of employees) {
      // Filter data for this specific employee
      const employeeTimeEntries = timeEntries.filter(entry => entry.employeeId === employee.id);
      const employeeTasks = tasks.filter(task => task.employeeId === employee.id);
      
      // Skip if employee has no activity data
      if (employeeTimeEntries.length === 0 && employeeTasks.length === 0) {
        continue;
      }
      
      // Calculate KRA metrics for this employee
      const kraMetrics = await KRAMetricsCalculator.calculateMonthlyMetrics(
        employeeTimeEntries,
        employeeTasks,
        employee,
        year,
        month,
        storage
      );
      
      // Create KRA report generator for this employee
      const kraGenerator = new KRAReportGenerator();
      const kraBuffer = await kraGenerator.generateReport(employee, kraMetrics, year, month);
      
      // Create a new worksheet from the KRA report
      const kraWorkbook = new ExcelJS.Workbook();
      await kraWorkbook.xlsx.load(kraBuffer);
      
      // Copy the first worksheet from KRA report to our main workbook
      const kraWorksheet = kraWorkbook.worksheets[0];
      const newWorksheet = this.workbook.addWorksheet(`KRA - ${employee.name}`, {
        pageSetup: kraWorksheet.pageSetup
      });
      
      // Copy all data, styling, and formatting
      kraWorksheet.eachRow((row, rowNumber) => {
        const newRow = newWorksheet.getRow(rowNumber);
        newRow.height = row.height;
        
        row.eachCell((cell, colNumber) => {
          const newCell = newRow.getCell(colNumber);
          
          // Copy value (handling rich text)
          if (cell.value && typeof cell.value === 'object' && 'richText' in cell.value) {
            newCell.value = cell.value;
          } else {
            newCell.value = cell.value;
          }
          
          // Copy styles
          if (cell.style) {
            newCell.style = {
              ...cell.style
            };
          }
        });
      });
      
      // Copy merged cells
      if (kraWorksheet.model.merges) {
        kraWorksheet.model.merges.forEach(merge => {
          newWorksheet.mergeCells(merge);
        });
      }
      
      // Copy column widths
      kraWorksheet.columns.forEach((col, index) => {
        if (col.width) {
          newWorksheet.getColumn(index + 1).width = col.width;
        }
      });
      
      // Copy worksheet views (including grid lines setting)
      if (kraWorksheet.views) {
        newWorksheet.views = kraWorksheet.views;
      }
    }
  }

  // Utility methods for borders and styling (copied from KRAReportGenerator patterns)
  private applyBordersToMergedRange(worksheet: ExcelJS.Worksheet, range: string, borders: any): void {
    const [startCell, endCell] = range.split(':');
    const startCol = startCell.match(/[A-Z]+/)?.[0] || 'A';
    const startRow = parseInt(startCell.match(/\d+/)?.[0] || '1');
    const endCol = endCell.match(/[A-Z]+/)?.[0] || startCol;
    const endRow = parseInt(endCell.match(/\d+/)?.[0] || startRow.toString());
    
    const startColIndex = this.columnToIndex(startCol);
    const endColIndex = this.columnToIndex(endCol);
    
    for (let row = startRow; row <= endRow; row++) {
      for (let col = startColIndex; col <= endColIndex; col++) {
        const colLetter = this.indexToColumn(col);
        const cell = worksheet.getCell(`${colLetter}${row}`);
        this.applyCellBorders(cell, borders);
      }
    }
  }
  
  private applyCellBorders(cell: ExcelJS.Cell, borders: any): void {
    if (!cell.style) {
      cell.style = {};
    }
    cell.style.border = borders;
  }
  
  private getThickBorders() {
    return {
      top: { style: 'thick', color: { argb: 'FF000000' } },
      bottom: { style: 'thick', color: { argb: 'FF000000' } },
      left: { style: 'thick', color: { argb: 'FF000000' } },
      right: { style: 'thick', color: { argb: 'FF000000' } }
    };
  }
  
  private getMediumBorders() {
    return {
      top: { style: 'medium', color: { argb: 'FF000000' } },
      bottom: { style: 'medium', color: { argb: 'FF000000' } },
      left: { style: 'medium', color: { argb: 'FF000000' } },
      right: { style: 'medium', color: { argb: 'FF000000' } }
    };
  }
  
  private getAllBorders() {
    return {
      top: { style: 'thin', color: { argb: 'FF000000' } },
      bottom: { style: 'thin', color: { argb: 'FF000000' } },
      left: { style: 'thin', color: { argb: 'FF000000' } },
      right: { style: 'thin', color: { argb: 'FF000000' } }
    };
  }
  
  private columnToIndex(column: string): number {
    let result = 0;
    for (let i = 0; i < column.length; i++) {
      result = result * 26 + (column.charCodeAt(i) - 64);
    }
    return result;
  }
  
  private indexToColumn(index: number): string {
    let result = '';
    while (index > 0) {
      index--;
      result = String.fromCharCode(65 + (index % 26)) + result;
      index = Math.floor(index / 26);
    }
    return result;
  }
}