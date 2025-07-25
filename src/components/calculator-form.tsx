"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { format, addDays } from "date-fns";
import { Calendar as CalendarIcon, Cpu, DollarSign, Percent, Zap, Info, Wrench } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { CalculationFormInput } from "@/lib/types";
import { calculationSchema } from "@/lib/types";
import { type DateRange } from "react-day-picker";

interface CalculatorFormProps {
  onSubmit: (data: CalculationFormInput) => void;
  loading: boolean;
}

export function CalculatorForm({ onSubmit, loading }: CalculatorFormProps) {
  const form = useForm<CalculationFormInput>({
    resolver: zodResolver(calculationSchema),
    defaultValues: {
      hashRate: 110, // Common S19 Pro hashrate
      hashRateUnit: 'TH/s',
      powerConsumption: 3250,
      powerCost: 0.1,
      poolFee: 1,
      hardwareCost: 0,
      dateRange: {
        from: addDays(new Date(), -7),
        to: new Date(),
      },
    },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <Card className="w-full">
          <CardHeader>
            <CardTitle>Calculation Parameters</CardTitle>
            <CardDescription>
              Enter your miner specs, costs, and the historical date range to calculate profitability.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <FormItem className="lg:col-span-2 xl:col-span-1">
                <FormLabel className="flex items-center gap-2">
                    <Cpu /> Hash Rate
                </FormLabel>
                <div className="flex gap-2">
                    <FormField
                    control={form.control}
                    name="hashRate"
                    render={({ field }) => (
                        <FormControl>
                            <Input type="number" placeholder="e.g., 110" {...field} className="flex-grow" />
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
                 <FormMessage>{form.formState.errors.hashRate?.message}</FormMessage>
            </FormItem>
            <FormField
              control={form.control}
              name="powerConsumption"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2">
                    <Zap /> Power Consumption (Watts)
                  </FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="e.g., 3250" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="powerCost"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2">
                    <DollarSign /> Power Cost ($/kWh)
                  </FormLabel>
                  <FormControl>
                    <Input type="number" step="0.01" placeholder="e.g., 0.10" {...field} />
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
                  <FormLabel className="flex items-center gap-2">
                    <Percent /> Pool Fee (%)
                  </FormLabel>
                  <FormControl>
                    <Input type="number" min="0" max="100" placeholder="e.g., 1" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="hardwareCost"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2">
                    <Wrench /> Hardware Cost ($)
                  </FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="e.g., 5000" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="dateRange"
              render={({ field }) => (
                <FormItem className="flex flex-col lg:col-span-2 xl:col-span-1">
                  <FormLabel>Date range</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          id="date"
                          variant={"outline"}
                          className={cn(
                            "w-full justify-start text-left font-normal",
                            !field.value.from && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {field.value.from ? (
                            field.value.to ? (
                              <>
                                {format(field.value.from, "LLL dd, y")} -{" "}
                                {format(field.value.to, "LLL dd, y")}
                              </>
                            ) : (
                              format(field.value.from, "LLL dd, y")
                            )
                          ) : (
                            <span>Pick a date range</span>
                          )}
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        initialFocus
                        mode="range"
                        defaultMonth={field.value.from}
                        selected={field.value as DateRange}
                        onSelect={field.onChange}
                        numberOfMonths={2}
                        disabled={(date) => date > new Date() || date < new Date("2009-01-03")}
                      />
                    </PopoverContent>
                  </Popover>
                  <FormDescription className="flex items-center gap-1.5 text-xs mt-2"><Info className="h-3 w-3" /> Select a single day or a range up to one year.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
          <CardFooter className="lg:col-span-3 xl:col-span-4">
            <Button type="submit" disabled={loading} className="w-full bg-accent hover:bg-accent/90 text-accent-foreground">
              {loading ? "Calculating..." : "Calculate"}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </Form>
  );
}
