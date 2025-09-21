import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { DayPicker } from "react-day-picker"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

export type CalendarProps = React.ComponentProps<typeof DayPicker>

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  return (
    <div className="calendar-container">
      <DayPicker
        showOutsideDays={showOutsideDays}
        className={cn(
          "rounded-md border bg-card p-4 w-full",
          className
        )}
        classNames={{
          months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0 w-full",
          month: "space-y-4 w-full",
          
          caption: "flex items-center justify-between py-2 relative w-full",
          caption_label: "text-base font-semibold text-foreground",
          nav: "space-x-1 flex items-center",
          nav_button: cn(
            "h-7 w-7 bg-transparent p-0 text-muted-foreground hover:text-foreground rounded-sm hover:bg-muted transition-colors"
          ),
          nav_button_previous: "",
          nav_button_next: "",
          
          table: "w-full border-collapse space-y-1 table-fixed",
          head_row: "grid grid-cols-7 gap-1 w-full",
          head_cell: "h-8 text-xs font-medium text-muted-foreground flex items-center justify-center w-full",
          
          row: "grid grid-cols-7 gap-1 mt-1 w-full",
          cell: "p-0 w-full",
          
          day: "p-0 w-full rounded-sm text-sm font-medium bg-background hover:bg-muted border border-border text-foreground transition-colors cursor-pointer min-h-[3rem] flex items-center justify-center",
          
          day_range_end: "day-range-end",
          day_selected: "bg-primary text-primary-foreground border-primary",
          day_today: "bg-accent text-accent-foreground border-accent",
          day_outside: "text-muted-foreground/50 bg-transparent border-border",
          day_disabled: "opacity-50 cursor-not-allowed",
          day_range_middle: "bg-accent/30 text-accent-foreground border-accent/30",
          day_hidden: "invisible",
          ...classNames,
        }}
        components={{
          IconLeft: ({ className, ...props }) => (
            <ChevronLeft className={cn("h-4 w-4", className)} {...props} />
          ),
          IconRight: ({ className, ...props }) => (
            <ChevronRight className={cn("h-4 w-4", className)} {...props} />
          ),
        }}
        {...props}
      />
    </div>
  )
}
Calendar.displayName = "Calendar"

export { Calendar }
