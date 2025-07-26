
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Info, RefreshCw } from "lucide-react";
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
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

interface YearlyCalculatorFormProps {
  onSubmit: (data: CalculationFormInput) => void;
  onReset: () => void;
  loading: boolean;
}

export function YearlyCalculatorForm({ onSubmit, onReset, loading }: YearlyCalculatorFormProps) {
  const lastCompletedYear = new Date().getFullYear() - 1;
  const years = Array.from({ length: lastCompletedYear - 2010 + 1 }, (_, i) => 2010 + i);

  const form = useForm<CalculationFormInput>({
    resolver: zodResolver(calculationSchema),
    defaultValues: {
      hashRate: 110,
      hashRateUnit: 'TH/s',
      powerConsumption: 3250,
      powerCost: 0.05,
      poolFee: 0,
      hardwareCost: 1500,
      yearlyDateRange: {
        from: lastCompletedYear - 1,
        to: lastCompletedYear,
      }
    },
  });
  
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
              <FormLabel className="flex items-center gap-1.5">
                  Bitcoin Mining Hashrate <Info className="h-3 w-3 text-muted-foreground" />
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
            <div className="flex gap-2 w-full">
                <FormField
                    control={form.control}
                    name="yearlyDateRange.from"
                    render={({ field }) => (
                        <FormItem className="flex-1">
                            <FormLabel>From</FormLabel>
                            <Select onValueChange={(val) => field.onChange(Number(val))} defaultValue={String(field.value)}>
                                <FormControl>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Start Year" />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    {years.map(year => <SelectItem key={year} value={String(year)}>{year}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="yearlyDateRange.to"
                    render={({ field }) => (
                        <FormItem className="flex-1">
                            <FormLabel>To</FormLabel>
                            <Select onValueChange={(val) => field.onChange(Number(val))} defaultValue={String(field.value)}>
                                <FormControl>
                                    <SelectTrigger>
                                        <SelectValue placeholder="End Year" />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    {years.map(year => <SelectItem key={year} value={String(year)}>{year}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </FormItem>
                    )}
                />
            </div>
            <FormMessage>{form.formState.errors.yearlyDateRange?.from?.message || form.formState.errors.yearlyDateRange?.to?.message}</FormMessage>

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
