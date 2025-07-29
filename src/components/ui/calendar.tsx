
"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { DayPicker, DropdownProps, useNavigation, CaptionProps } from "react-day-picker"

import { cn } from "@/lib/utils"
import { buttonVariants, Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select"
import { ScrollArea } from "./scroll-area"

export type CalendarProps = React.ComponentProps<typeof DayPicker>

function CustomCaption(props: CaptionProps) {
    const { goToMonth, nextMonth, previousMonth } = useNavigation();
    
    return (
        <div className="flex flex-col items-center space-y-4">
             <div className="p-0">
                 <DayPicker
                    {...props}
                    showOutsideDays={false}
                    className="p-0"
                    classNames={{
                        caption_label: "hidden",
                        nav: 'hidden',
                        nav_button: "hidden",
                        month: "p-0",
                        table: "border-0",
                        head_row: "hidden",
                        row: "hidden",
                        caption_dropdowns: "flex justify-center gap-2",
                    }}
                     components={{
                        Dropdown: ({ value, onChange, children, ...props }: DropdownProps) => {
                          const options = React.Children.toArray(
                            children
                          ) as React.ReactElement<React.HTMLProps<HTMLOptionElement>>[]
                          const selected = options.find((child) => child.props.value === value)
                          const handleChange = (value: string) => {
                            const changeEvent = {
                              target: { value },
                            } as React.ChangeEvent<HTMLSelectElement>
                            onChange?.(changeEvent)
                          }
                          return (
                            <Select
                              value={value?.toString()}
                              onValueChange={(value) => {
                                handleChange(value)
                              }}
                            >
                              <SelectTrigger className="w-[120px] text-sm focus:ring-0">
                                <SelectValue>{selected?.props?.children}</SelectValue>
                              </SelectTrigger>
                              <SelectContent>
                                <ScrollArea className="h-72">
                                    {options.map((option, id: number) => (
                                    <SelectItem
                                        key={`${option.props.value}-${id}`}
                                        value={option.props.value?.toString() ?? ""}
                                    >
                                        {option.props.children}
                                    </SelectItem>
                                    ))}
                                </ScrollArea>
                              </SelectContent>
                            </Select>
                          )
                        },
                    }}
                />
            </div>
            <div className="flex justify-center gap-2">
                <Button
                    variant="outline"
                    size="sm"
                    disabled={!previousMonth}
                    onClick={() => previousMonth && goToMonth(previousMonth)}
                >
                    <ChevronLeft className="h-4 w-4 mr-1" /> Previous Month
                </Button>
                <Button
                    variant="outline"
                    size="sm"
                    disabled={!nextMonth}
                    onClick={() => nextMonth && goToMonth(nextMonth)}
                >
                    Next Month <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
            </div>
        </div>
    )
}


function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      captionLayout="dropdown-buttons"
      fromYear={2009}
      toYear={new Date().getFullYear()}
      showOutsideDays={showOutsideDays}
      className={cn("p-3", className)}
      classNames={{
        months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
        month: "space-y-4",
        caption: "hidden", // Hide default caption to use custom
        caption_label: "hidden",
        nav: "hidden",
        nav_button: "hidden",
        table: "w-full border-collapse space-y-1 mt-4",
        head_row: "flex",
        head_cell:
          "text-muted-foreground rounded-md w-9 font-normal text-[0.8rem]",
        row: "flex w-full mt-2",
        cell: "h-9 w-9 text-center text-sm p-0 relative [&:has([aria-selected].day-range-end)]:rounded-r-md [&:has([aria-selected].day-outside)]:bg-accent/50 [&:has([aria-selected])]:bg-accent first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
        day: cn(
          buttonVariants({ variant: "ghost" }),
          "h-9 w-9 p-0 font-normal aria-selected:opacity-100"
        ),
        day_range_end: "day-range-end",
        day_selected:
          "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
        day_today: "bg-accent text-accent-foreground",
        day_outside:
          "day-outside text-muted-foreground opacity-50 aria-selected:bg-accent/50 aria-selected:text-muted-foreground",
        day_disabled: "text-muted-foreground opacity-50",
        day_range_middle:
          "aria-selected:bg-accent aria-selected:text-accent-foreground",
        day_hidden: "invisible",
        ...classNames,
      }}
      components={{
        Caption: CustomCaption,
        IconLeft: () => <ChevronLeft className="h-4 w-4" />,
        IconRight: () => <ChevronRight className="h-4 w-4" />,
      }}
      {...props}
    />
  )
}
Calendar.displayName = "Calendar"

export { Calendar }
