import ExcelJS from 'exceljs';
import { format } from 'date-fns';
import { readFileSync } from 'fs';
import { join } from 'path';
import { type Employee } from "@shared/schema";
import { type KRAMetrics, type GroupBreakdown, type PerformanceIndicator, type ActivityBreakdown, type DetailedBreakdown } from './metrics';

export class KRAReportGenerator {
  private workbook: ExcelJS.Workbook;
  private worksheet: ExcelJS.Worksheet;
  
  constructor() {
    this.workbook = new ExcelJS.Workbook();
    this.worksheet = this.workbook.addWorksheet('KRA Performance Report', {
      pageSetup: {
        paperSize: 9, // A4
        orientation: 'portrait',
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
    
    // Hide Excel grid lines for professional appearance
    this.worksheet.views = [{ showGridLines: false }];
  }
  
  // yourCFO Brand Colors - Consistent across all Excel elements
  private static readonly BRAND_COLORS = {
    primaryBlue: 'FF1E40AF',    // yourCFO blue for "your"
    accentRed: 'FFDC2626',      // yourCFO red for "CFO" 
    accentGreen: 'FF059669',    // yourCFO green for "partnering your growth"
    lightBackground: 'FFF8FAFC', // Light blue background
    headerBackground: 'FFE2E8F0', // Soft blue-gray for headers
    textDark: 'FF1E293B'        // Professional dark text
  } as const;

  private async createCompanyHeader(startRow: number): Promise<number> {
    let currentRow = startRow;
    
    // Create styled text header with perfect alignment using yourCFO brand colors
    // "your" in blue, "CFO" in red, tagline in green
    
    // Main company name with rich text - "your" in blue, "CFO" in red
    this.worksheet.mergeCells(`B${currentRow}:G${currentRow}`);
    const companyCell = this.worksheet.getCell(`B${currentRow}`);
    
    // Use rich text to have different colors for "your" and "CFO"
    companyCell.value = {
      richText: [
        {
          text: 'your',
          font: { size: 26, bold: true, color: { argb: KRAReportGenerator.BRAND_COLORS.primaryBlue } }
        },
        {
          text: 'CFO',
          font: { size: 26, bold: true, color: { argb: KRAReportGenerator.BRAND_COLORS.accentRed } }
        }
      ]
    };
    
    companyCell.style = {
      alignment: { horizontal: 'center', vertical: 'middle' },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: KRAReportGenerator.BRAND_COLORS.lightBackground } }
    };
    
    // Apply borders to ALL merged cells using existing method
    this.applyBordersToMergedRange(`B${currentRow}:G${currentRow}`, this.getThickBorders());
    this.worksheet.getRow(currentRow).height = 45;
    currentRow++;
    
    // Tagline with yourCFO green color
    this.worksheet.mergeCells(`B${currentRow}:G${currentRow}`);
    const taglineCell = this.worksheet.getCell(`B${currentRow}`);
    taglineCell.value = 'partnering your growth';
    taglineCell.style = {
      font: { size: 14, italic: true, color: { argb: KRAReportGenerator.BRAND_COLORS.accentGreen } },
      alignment: { horizontal: 'center', vertical: 'middle' },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: KRAReportGenerator.BRAND_COLORS.lightBackground } }
    };
    
    // Apply borders to ALL merged cells using existing method
    this.applyBordersToMergedRange(`B${currentRow}:G${currentRow}`, this.getMediumBorders());
    this.worksheet.getRow(currentRow).height = 30;
    currentRow++;
    
    return currentRow;
  }
  
  async generateReport(
    employee: Employee, 
    metrics: KRAMetrics, 
    year: number, 
    month: number
  ): Promise<Buffer> {
    // Setup column widths for better readability
    this.worksheet.columns = [
      { key: 'A', width: 2 },   // Empty space buffer  
      { key: 'B', width: 25 },  // Primary content column (wider for todo names)
      { key: 'C', width: 18 },  // Secondary content 
      { key: 'D', width: 18 },  // Extended content column
      { key: 'E', width: 12 },  // Data column
      { key: 'F', width: 12 },  // Data column
      { key: 'G', width: 15 },  // Percentage column
      { key: 'H', width: 2 }    // Empty space buffer
    ];

    let currentRow = 1;
    
    // Company header and logo
    currentRow = await this.createCompanyHeader(currentRow);
    
    // Main report title
    currentRow = this.createReportTitle(currentRow, employee, year, month);
    
    // Performance summary metrics
    currentRow = this.createPerformanceSummary(currentRow, metrics);
    
    // Group-wise breakdown
    currentRow = this.createGroupBreakdown(currentRow, metrics.groupBreakdown);
    
    // NEW: Hierarchical activity breakdown (matches UI drill-down)
    currentRow = this.createHierarchicalActivityBreakdown(currentRow, metrics.activityBreakdown, metrics.groupBreakdown);
    
    // Enhanced detailed breakdown grouped by activity
    currentRow = this.createDetailedBreakdown(currentRow, metrics.detailedBreakdown);
    
    // Return the Excel file as a buffer
    return await this.workbook.xlsx.writeBuffer() as Buffer;
  }

  private createReportTitle(startRow: number, employee: Employee, year: number, month: number): number {
    let currentRow = startRow + 1; // Add extra spacing after logo
    
    // Month Year header with better spacing
    this.worksheet.mergeCells(`B${currentRow}:G${currentRow}`);
    const monthYearCell = this.worksheet.getCell(`B${currentRow}`);
    const monthName = new Date(year, month - 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    monthYearCell.value = `KRA Performance Report - ${monthName}`;
    monthYearCell.style = {
      font: { name: 'Calibri', size: 18, bold: true, color: { argb: KRAReportGenerator.BRAND_COLORS.textDark } },
      alignment: { horizontal: 'center', vertical: 'middle' }
    };
    this.worksheet.getRow(currentRow).height = 35;
    currentRow++;
    
    // Employee name with improved styling
    this.worksheet.mergeCells(`B${currentRow}:G${currentRow}`);
    const employeeCell = this.worksheet.getCell(`B${currentRow}`);
    employeeCell.value = `Employee: ${employee.name}`;
    employeeCell.style = {
      font: { name: 'Calibri', size: 14, bold: true, color: { argb: KRAReportGenerator.BRAND_COLORS.primaryBlue } },
      alignment: { horizontal: 'center', vertical: 'middle' }
    };
    this.worksheet.getRow(currentRow).height = 30;
    currentRow += 2; // Extra spacing
    
    return currentRow;
  }

  private createPerformanceSummary(startRow: number, metrics: KRAMetrics): number {
    let currentRow = startRow;
    
    // Performance metrics summary section with improved layout
    this.worksheet.mergeCells(`B${currentRow}:G${currentRow}`);
    const summaryHeader = this.worksheet.getCell(`B${currentRow}`);
    summaryHeader.value = 'PERFORMANCE SUMMARY';
    summaryHeader.style = {
      font: { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: KRAReportGenerator.BRAND_COLORS.primaryBlue } },
      alignment: { horizontal: 'center', vertical: 'middle' }
    };
    
    // Apply borders to entire merged range
    this.applyBordersToMergedRange(`B${currentRow}:G${currentRow}`, this.getThickBorders());
    this.worksheet.getRow(currentRow).height = 30;
    currentRow++;
    
    // Create a grid of key metrics with better visual hierarchy
    const keyMetrics = [
      { label: 'Total Hours', value: `${metrics.totalHours}h`, color: 'FF0EA5E9' },
      { label: 'Activities Completed', value: metrics.totalActivities.toString(), color: 'FF10B981' },
      { label: 'Groups Involved', value: metrics.groupsInvolved.toString(), color: 'FF8B5CF6' },
      { label: 'Days Worked', value: `${metrics.daysWorked}/${metrics.workingDaysInMonth}`, color: 'FFF59E0B' },
      { label: 'Attendance Rate', value: `${metrics.attendancePercentage.toFixed(1)}%`, color: 'FFEF4444' },
      { label: 'Avg Hours/Day', value: `${metrics.averageHoursPerDay.toFixed(1)}h`, color: 'FF06B6D4' }
    ];
    
    // Display metrics in a 3x2 grid
    for (let i = 0; i < keyMetrics.length; i += 2) {
      const leftMetric = keyMetrics[i];
      const rightMetric = keyMetrics[i + 1];
      
      // Left metric (columns B:D)
      this.worksheet.mergeCells(`B${currentRow}:D${currentRow}`);
      const leftCell = this.worksheet.getCell(`B${currentRow}`);
      leftCell.value = `${leftMetric.label}: ${leftMetric.value}`;
      leftCell.style = {
        font: { name: 'Calibri', size: 12, bold: true, color: { argb: leftMetric.color } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8F9FA' } },
        alignment: { horizontal: 'center', vertical: 'middle' }
      };
      this.applyBordersToMergedRange(`B${currentRow}:D${currentRow}`, this.getAllBorders());
      
      // Right metric (columns E:G)
      if (rightMetric) {
        this.worksheet.mergeCells(`E${currentRow}:G${currentRow}`);
        const rightCell = this.worksheet.getCell(`E${currentRow}`);
        rightCell.value = `${rightMetric.label}: ${rightMetric.value}`;
        rightCell.style = {
          font: { name: 'Calibri', size: 12, bold: true, color: { argb: rightMetric.color } },
          fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8F9FA' } },
          alignment: { horizontal: 'center', vertical: 'middle' }
        };
        this.applyBordersToMergedRange(`E${currentRow}:G${currentRow}`, this.getAllBorders());
      }
      
      this.worksheet.getRow(currentRow).height = 28;
      currentRow++;
    }
    
    return currentRow + 1; // Extra spacing
  }

  private createGroupBreakdown(startRow: number, groupBreakdown: GroupBreakdown[]): number {
    let currentRow = startRow;
    
    // Sort group breakdown: hours descending, then activities descending, then group name ascending
    const sortedGroupBreakdown = [...groupBreakdown].sort((a, b) => {
      // First priority: hours descending
      if (b.hours !== a.hours) {
        return b.hours - a.hours;
      }
      // Second priority: activities descending  
      if (b.activities !== a.activities) {
        return b.activities - a.activities;
      }
      // Third priority: group name ascending (alphabetical)
      return a.group.localeCompare(b.group);
    });
    
    // Section header with enhanced styling
    this.worksheet.mergeCells(`B${currentRow}:G${currentRow}`);
    const sectionHeader = this.worksheet.getCell(`B${currentRow}`);
    sectionHeader.value = 'GROUP-WISE BREAKDOWN';
    sectionHeader.style = {
      font: { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: KRAReportGenerator.BRAND_COLORS.primaryBlue } },
      alignment: { horizontal: 'center', vertical: 'middle' }
    };
    
    // Apply borders to entire merged range
    this.applyBordersToMergedRange(`B${currentRow}:G${currentRow}`, this.getThickBorders());
    this.worksheet.getRow(currentRow).height = 30;
    currentRow++;
    
    // Table headers with better alignment
    const headers = [
      { label: 'Group', cols: 'B:D' },
      { label: 'Hours', cols: 'E:E' },
      { label: 'Activities', cols: 'F:F' },
      { label: 'Percentage', cols: 'G:G' }
    ];
    
    headers.forEach((header) => {
      const headerRange = `${header.cols.replace(':', `${currentRow}:`)}${currentRow}`;
      this.worksheet.mergeCells(headerRange);
      const cell = this.worksheet.getCell(`${header.cols.split(':')[0]}${currentRow}`);
      
      cell.value = header.label;
      cell.style = {
        font: { name: 'Calibri', size: 12, bold: true, color: { argb: KRAReportGenerator.BRAND_COLORS.textDark } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: KRAReportGenerator.BRAND_COLORS.headerBackground } },
        alignment: { horizontal: 'center', vertical: 'middle' }
      };
      
      // Apply borders to entire merged range
      this.applyBordersToMergedRange(headerRange, this.getMediumBorders());
    });
    
    this.worksheet.getRow(currentRow).height = 26;
    currentRow++;
    
    // Table data with improved styling
    sortedGroupBreakdown.forEach((group, index) => {
      const isEvenRow = index % 2 === 0;
      const rowColor = isEvenRow ? 'FFFFFFFF' : 'FFF8F9FA';
      
      // Group name (B:D)
      this.worksheet.mergeCells(`B${currentRow}:D${currentRow}`);
      const groupCell = this.worksheet.getCell(`B${currentRow}`);
      groupCell.value = group.group;
      groupCell.style = {
        font: { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF1A202C' } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: rowColor } },
        alignment: { horizontal: 'left', vertical: 'middle', indent: 1 }
      };
      
      // Apply borders to entire merged range
      this.applyBordersToMergedRange(`B${currentRow}:D${currentRow}`, this.getAllBorders());
      
      // Hours
      const hoursCell = this.worksheet.getCell(`E${currentRow}`);
      hoursCell.value = group.hours;
      hoursCell.style = {
        font: { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF0EA5E9' } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: rowColor } },
        alignment: { horizontal: 'center', vertical: 'middle' },
        border: this.getAllBorders()
      };
      
      // Activities
      const activitiesCell = this.worksheet.getCell(`F${currentRow}`);
      activitiesCell.value = group.activities;
      activitiesCell.style = {
        font: { name: 'Calibri', size: 11, color: { argb: 'FF4B5563' } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: rowColor } },
        alignment: { horizontal: 'center', vertical: 'middle' },
        border: this.getAllBorders()
      };
      
      // Percentage
      const percentageCell = this.worksheet.getCell(`G${currentRow}`);
      percentageCell.value = `${group.percentage.toFixed(1)}%`;
      percentageCell.style = {
        font: { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF10B981' } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: rowColor } },
        alignment: { horizontal: 'center', vertical: 'middle' },
        border: this.getAllBorders()
      };
      
      this.worksheet.getRow(currentRow).height = 24;
      currentRow++;
    });
    
    return currentRow + 1;
  }
  
  // NEW METHOD: Creates hierarchical activity breakdown like the UI drill-down
  private createHierarchicalActivityBreakdown(startRow: number, activityBreakdown: ActivityBreakdown[], groupBreakdown: GroupBreakdown[]): number {
    let currentRow = startRow;
    
    if (activityBreakdown.length === 0) return currentRow;
    
    // Group activities by their group to create hierarchical structure like the UI
    const activitiesByGroup = new Map<string, ActivityBreakdown[]>();
    activityBreakdown.forEach(activity => {
      const group = activity.group;
      if (!activitiesByGroup.has(group)) {
        activitiesByGroup.set(group, []);
      }
      activitiesByGroup.get(group)!.push(activity);
    });
    
    // Sort groups by hours (descending) to match the group breakdown order
    const sortedGroups = [...groupBreakdown].sort((a, b) => b.hours - a.hours);
    
    // Section header with enhanced styling
    this.worksheet.mergeCells(`B${currentRow}:G${currentRow}`);
    const sectionHeader = this.worksheet.getCell(`B${currentRow}`);
    sectionHeader.value = 'HIERARCHICAL ACTIVITY BREAKDOWN';
    sectionHeader.style = {
      font: { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: KRAReportGenerator.BRAND_COLORS.primaryBlue } },
      alignment: { horizontal: 'center', vertical: 'middle' }
    };
    
    // Apply borders to entire merged range
    this.applyBordersToMergedRange(`B${currentRow}:G${currentRow}`, this.getThickBorders());
    this.worksheet.getRow(currentRow).height = 30;
    currentRow++;
    
    // Create hierarchical structure: Group → Activities within Group (matches UI)
    for (const groupData of sortedGroups) {
      const groupName = groupData.group;
      const groupActivities = activitiesByGroup.get(groupName) || [];
      
      if (groupActivities.length === 0) continue;
      
      // GROUP HEADER (like UI drill-down level 1: "Monthly MIS Activities")
      this.worksheet.mergeCells(`B${currentRow}:G${currentRow}`);
      const groupHeaderCell = this.worksheet.getCell(`B${currentRow}`);
      groupHeaderCell.value = `${groupName} Activities (${groupData.hours}h - ${groupData.percentage.toFixed(1)}%)`;
      groupHeaderCell.style = {
        font: { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: KRAReportGenerator.BRAND_COLORS.accentGreen } },
        alignment: { horizontal: 'left', vertical: 'middle' }
      };
      this.applyBordersToMergedRange(`B${currentRow}:G${currentRow}`, this.getMediumBorders());
      this.worksheet.getRow(currentRow).height = 28;
      currentRow++;
      
      // Sort activities within this group by hours (descending)
      const sortedGroupActivities = groupActivities.sort((a, b) => b.hours - a.hours);
      
      // Activity sub-headers for this group
      const headers = [
        { label: 'Todo Name', cols: 'B:B' },
        { label: 'Sub Group', cols: 'C:D' },
        { label: 'Hours', cols: 'E:E' },
        { label: 'Percentage', cols: 'F:G' }
      ];
      
      headers.forEach((header) => {
        const headerRange = `${header.cols.replace(':', `${currentRow}:`)}${currentRow}`;
        this.worksheet.mergeCells(headerRange);
        const cell = this.worksheet.getCell(`${header.cols.split(':')[0]}${currentRow}`);
        
        cell.value = header.label;
        cell.style = {
          font: { name: 'Calibri', size: 11, bold: true, color: { argb: KRAReportGenerator.BRAND_COLORS.textDark } },
          fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE5F3FF' } },
          alignment: { horizontal: 'center', vertical: 'middle' }
        };
        
        // Apply borders to entire merged range
        this.applyBordersToMergedRange(headerRange, this.getMediumBorders());
      });
      
      this.worksheet.getRow(currentRow).height = 24;
      currentRow++;
      
      // List all activities in this group (like UI drill-down level 2)
      sortedGroupActivities.forEach((activity, index) => {
        const isEvenRow = index % 2 === 0;
        const rowColor = isEvenRow ? 'FFFFFFFF' : 'FFF8F9FA';
        
        // Todo Name (B)
        const todoNameCell = this.worksheet.getCell(`B${currentRow}`);
        todoNameCell.value = activity.todoName || activity.activity;
        todoNameCell.style = {
          font: { name: 'Calibri', size: 10, color: { argb: 'FF1A202C' } },
          fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: rowColor } },
          alignment: { horizontal: 'left', vertical: 'middle', indent: 1 },
          border: this.getAllBorders()
        };
        
        // Sub Group (C:D)
        this.worksheet.mergeCells(`C${currentRow}:D${currentRow}`);
        const subgroupCell = this.worksheet.getCell(`C${currentRow}`);
        subgroupCell.value = activity.subgroup || '-';
        subgroupCell.style = {
          font: { name: 'Calibri', size: 10, color: { argb: 'FF6B7280' } },
          fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: rowColor } },
          alignment: { horizontal: 'center', vertical: 'middle' }
        };
        this.applyBordersToMergedRange(`C${currentRow}:D${currentRow}`, this.getAllBorders());
        
        // Hours (E)
        const hoursCell = this.worksheet.getCell(`E${currentRow}`);
        hoursCell.value = activity.hours;
        hoursCell.style = {
          font: { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0EA5E9' } },
          fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: rowColor } },
          alignment: { horizontal: 'center', vertical: 'middle' },
          border: this.getAllBorders()
        };
        
        // Percentage (F:G)
        this.worksheet.mergeCells(`F${currentRow}:G${currentRow}`);
        const percentageCell = this.worksheet.getCell(`F${currentRow}`);
        percentageCell.value = `${activity.percentage.toFixed(1)}%`;
        percentageCell.style = {
          font: { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF10B981' } },
          fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: rowColor } },
          alignment: { horizontal: 'center', vertical: 'middle' }
        };
        this.applyBordersToMergedRange(`F${currentRow}:G${currentRow}`, this.getAllBorders());
        
        this.worksheet.getRow(currentRow).height = 22;
        currentRow++;
      });
      
      // Add spacing between groups
      currentRow++;
    }
    
    return currentRow;
  }

  private createDetailedBreakdown(startRow: number, detailedBreakdown: DetailedBreakdown[]): number {
    let currentRow = startRow;
    
    if (detailedBreakdown.length === 0) return currentRow;
    
    // Sort detailed breakdown: date ascending, then group ascending, then activity ascending
    const sortedDetailedBreakdown = [...detailedBreakdown].sort((a, b) => {
      // First priority: date ascending (chronological order)
      const dateA = new Date(a.date);
      const dateB = new Date(b.date);
      if (dateA.getTime() !== dateB.getTime()) {
        return dateA.getTime() - dateB.getTime();
      }
      // Second priority: group ascending (alphabetical)
      if (a.group !== b.group) {
        return a.group.localeCompare(b.group);
      }
      // Third priority: activity ascending (alphabetical)
      return a.activity.localeCompare(b.activity);
    });
    
    // Section header with enhanced styling
    this.worksheet.mergeCells(`B${currentRow}:G${currentRow}`);
    const sectionHeader = this.worksheet.getCell(`B${currentRow}`);
    sectionHeader.value = 'DETAILED BREAKDOWN';
    sectionHeader.style = {
      font: { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: KRAReportGenerator.BRAND_COLORS.primaryBlue } },
      alignment: { horizontal: 'center', vertical: 'middle' }
    };
    
    // Apply borders to entire merged range
    this.applyBordersToMergedRange(`B${currentRow}:G${currentRow}`, this.getThickBorders());
    this.worksheet.getRow(currentRow).height = 30;
    currentRow++;
    
    // Table headers with improved styling
    const headers = ['Date', 'Group', 'Subgroup', 'Activity', 'Hours', 'Employee'];
    const headerCols = ['B', 'C', 'D', 'E', 'F', 'G'];
    
    headers.forEach((header, index) => {
      const cell = this.worksheet.getCell(`${headerCols[index]}${currentRow}`);
      cell.value = header;
      cell.style = {
        font: { name: 'Calibri', size: 12, bold: true, color: { argb: KRAReportGenerator.BRAND_COLORS.textDark } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: KRAReportGenerator.BRAND_COLORS.headerBackground } },
        alignment: { horizontal: 'center', vertical: 'middle' },
        border: this.getMediumBorders()
      };
    });
    
    this.worksheet.getRow(currentRow).height = 26;
    currentRow++;
    
    // Table data with improved readability
    sortedDetailedBreakdown.forEach((detail, index) => {
      const isEvenRow = index % 2 === 0;
      const rowColor = isEvenRow ? 'FFFFFFFF' : 'FFF8F9FA';
      
      // Date
      const dateCell = this.worksheet.getCell(`B${currentRow}`);
      dateCell.value = detail.date;
      dateCell.style = {
        font: { name: 'Calibri', size: 10, color: { argb: 'FF6B7280' } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: rowColor } },
        alignment: { horizontal: 'center', vertical: 'middle' },
        border: this.getAllBorders()
      };
      
      // Group
      const groupCell = this.worksheet.getCell(`C${currentRow}`);
      groupCell.value = detail.group;
      groupCell.style = {
        font: { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF4B5563' } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: rowColor } },
        alignment: { horizontal: 'center', vertical: 'middle' },
        border: this.getAllBorders()
      };
      
      // Subgroup
      const subgroupCell = this.worksheet.getCell(`D${currentRow}`);
      subgroupCell.value = detail.subgroup;
      subgroupCell.style = {
        font: { name: 'Calibri', size: 10, color: { argb: 'FF6B7280' } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: rowColor } },
        alignment: { horizontal: 'center', vertical: 'middle' },
        border: this.getAllBorders()
      };
      
      // Activity
      const activityCell = this.worksheet.getCell(`E${currentRow}`);
      activityCell.value = detail.activity;
      activityCell.style = {
        font: { name: 'Calibri', size: 10, color: { argb: 'FF1A202C' } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: rowColor } },
        alignment: { horizontal: 'left', vertical: 'middle', indent: 1 },
        border: this.getAllBorders()
      };
      
      // Hours
      const hoursCell = this.worksheet.getCell(`F${currentRow}`);
      hoursCell.value = detail.hours;
      hoursCell.style = {
        font: { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0EA5E9' } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: rowColor } },
        alignment: { horizontal: 'center', vertical: 'middle' },
        border: this.getAllBorders()
      };
      
      // Employee
      const employeeCell = this.worksheet.getCell(`G${currentRow}`);
      employeeCell.value = detail.employee;
      employeeCell.style = {
        font: { name: 'Calibri', size: 10, color: { argb: 'FF6B7280' } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: rowColor } },
        alignment: { horizontal: 'center', vertical: 'middle' },
        border: this.getAllBorders()
      };
      
      this.worksheet.getRow(currentRow).height = 22;
      currentRow++;
    });
    
    return currentRow;
  }

  // Helper methods for consistent border styling
  private getThickBorders(): ExcelJS.Borders {
    return {
      top: { style: 'thick', color: { argb: 'FF374151' } },
      left: { style: 'thick', color: { argb: 'FF374151' } },
      bottom: { style: 'thick', color: { argb: 'FF374151' } },
      right: { style: 'thick', color: { argb: 'FF374151' } },
      diagonal: { up: false, down: false }
    };
  }

  private getMediumBorders(): ExcelJS.Borders {
    return {
      top: { style: 'medium', color: { argb: 'FF6B7280' } },
      left: { style: 'medium', color: { argb: 'FF6B7280' } },
      bottom: { style: 'medium', color: { argb: 'FF6B7280' } },
      right: { style: 'medium', color: { argb: 'FF6B7280' } },
      diagonal: { up: false, down: false }
    };
  }

  private getAllBorders(): ExcelJS.Borders {
    return {
      top: { style: 'thin', color: { argb: 'FFD1D5DB' } },
      left: { style: 'thin', color: { argb: 'FFD1D5DB' } },
      bottom: { style: 'thin', color: { argb: 'FFD1D5DB' } },
      right: { style: 'thin', color: { argb: 'FFD1D5DB' } },
      diagonal: { up: false, down: false }
    };
  }

  private applyBordersToMergedRange(range: string, borderStyle: ExcelJS.Borders): void {
    const [startCell, endCell] = range.split(':');
    const startCol = startCell.match(/[A-Z]+/)?.[0] || 'A';
    const startRow = parseInt(startCell.match(/\d+/)?.[0] || '1');
    const endCol = endCell?.match(/[A-Z]+/)?.[0] || startCol;
    const endRow = parseInt(endCell?.match(/\d+/)?.[0] || startRow.toString());
    
    // Convert column letters to numbers for iteration
    const startColNum = startCol.charCodeAt(0) - 'A'.charCodeAt(0) + 1;
    const endColNum = endCol.charCodeAt(0) - 'A'.charCodeAt(0) + 1;
    
    // Apply borders to all cells in the merged range
    for (let col = startColNum; col <= endColNum; col++) {
      for (let row = startRow; row <= endRow; row++) {
        const colLetter = String.fromCharCode('A'.charCodeAt(0) + col - 1);
        const cellRef = `${colLetter}${row}`;
        const cell = this.worksheet.getCell(cellRef);
        cell.border = borderStyle;
      }
    }
  }
}