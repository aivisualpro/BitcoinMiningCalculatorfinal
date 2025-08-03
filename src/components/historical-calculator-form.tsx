
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { RefreshCw, Calendar as CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { CalculationFormInput } from "@/lib/types";
import { calculationSchema } from "@/lib/types";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { cn } from "@/lib/utils"
import { format } from "date-fns"
import { addDays } from "date-fns";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import React from "react";


interface HistoricalCalculatorFormProps {
  onSubmit: (data: CalculationFormInput) => void;
  onReset: () => void;
  loading: boolean;
}

export function HistoricalCalculatorForm({ onSubmit, onReset, loading }: HistoricalCalculatorFormProps) {
  const form = useForm<CalculationFormInput>({
    resolver: zodResolver(calculationSchema),
    defaultValues: {
      hashRate: 110,
      hashRateUnit: 'TH/s',
      powerConsumption: 3250,
      powerCost: 0.05,
      poolFee: 0,
      hardwareCost: 0,
      dateRange: {
        from: undefined,
        to: undefined,
      }
    },
  });

  React.useEffect(() => {
    form.reset({
      ...form.getValues(),
      dateRange: {
        from: addDays(new Date(), -30),
        to: new Date()
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  
  const handleResetClick = () => {
    form.reset();
    onReset();
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <Card className="w-full">
          <CardContent className="space-y-4 pt-6">
             <FormItem>
                <FormLabel>
                    Bitcoin Mining Hashrate
                </FormLabel>
                <div className="flex gap-2">
                    <FormField
                    control={form.control}
                    name="hashRate"
                    render={({ field }) => (
                        <FormControl>
                            <Input type="number" {...field} />
                        </FormControl>
                    )}
                    />
                    <FormField
                    control={form.control}
                    name="hashRateUnit"
                    render={({ field }) => (
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                                <SelectTrigger className="w-[120px]">
                                <SelectValue placeholder="Unit" />
                                </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                <SelectItem value="GH/s">GH/s</SelectItem>
                                <SelectItem value="TH/s">TH/s</SelectItem>
                                <SelectItem value="PH/s">PH/s</SelectItem>
                                <SelectItem value="EH/s">EH/s</SelectItem>
                            </SelectContent>
                        </Select>
                    )}
                    />
                </div>
                 <FormMessage>{form.formState.errors.hashRate?.message || form.formState.errors.hashRateUnit?.message}</FormMessage>
            </FormItem>
            <FormField
              control={form.control}
              name="powerConsumption"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Power Consumption (Watts)</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                    control={form.control}
                    name="dateRange.from"
                    render={({ field }) => (
                    <FormItem className="flex flex-col">
                        <FormLabel>Date From</FormLabel>
                        <Popover>
                        <PopoverTrigger asChild>
                            <FormControl>
                            <Button
                                variant={"outline"}
                                className={cn(
                                "w-full justify-start text-left font-normal",
                                !field.value && "text-muted-foreground"
                                )}
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {field.value ? (
                                    format(field.value, "LLL dd, y")
                                ) : (
                                <span>Pick a date</span>
                                )}
                            </Button>
                            </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            disabled={(date) =>
                                date > new Date() || date < new Date("2009-01-03")
                            }
                            initialFocus
                            />
                        </PopoverContent>
                        </Popover>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                 <FormField
                    control={form.control}
                    name="dateRange.to"
                    render={({ field }) => (
                    <FormItem className="flex flex-col">
                        <FormLabel>Date To</FormLabel>
                        <Popover>
                        <PopoverTrigger asChild>
                            <FormControl>
                            <Button
                                variant={"outline"}
                                className={cn(
                                "w-full justify-start text-left font-normal",
                                !field.value && "text-muted-foreground"
                                )}
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {field.value ? (
                                    format(field.value, "LLL dd, y")
                                ) : (
                                <span>Pick a date</span>
                                )}
                            </Button>
                            </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            disabled={(date) =>
                                date > new Date() || date < new Date("2009-01-03")
                            }
                            initialFocus
                            />
                        </PopoverContent>
                        </Popover>
                        <FormMessage />
                    </FormItem>
                    )}
                />
            </div>
            <FormField
              control={form.control}
              name="powerCost"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Electricity Cost ($ / kWh)</FormLabel>
                  <FormControl>
                    <Input type="number" step="0.01" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="poolFee"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Pool Fee (%)</FormLabel>
                  <FormControl>
                    <Input type="number" min="0" max="100" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="item-1">
                    <AccordionTrigger className="text-sm">Advanced</AccordionTrigger>
                    <AccordionContent>
                        <FormField
                            control={form.control}
                            name="hardwareCost"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Hardware Cost ($) (Optional)</FormLabel>
                                <FormControl>
                                    <Input type="number" {...field} />
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
          </CardContent>
          <CardFooter className="flex justify-between gap-2 pt-4">
             <Button type="button" variant="outline" onClick={handleResetClick} disabled={loading}>
              <RefreshCw className="mr-2 h-4 w-4" /> Reset
            </Button>
            <Button type="submit" disabled={loading} className="w-full bg-primary hover:bg-primary/90 text-primary-foreground">
              {loading ? "Calculating..." : "Calculate"}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </Form>
  );
}
