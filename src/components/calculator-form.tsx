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
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"


interface CalculatorFormProps {
  onSubmit: (data: CalculationFormInput) => void;
  onReset: () => void;
  loading: boolean;
}

export function CalculatorForm({ onSubmit, onReset, loading }: CalculatorFormProps) {
  const form = useForm<CalculationFormInput>({
    resolver: zodResolver(calculationSchema),
    defaultValues: {
      hashRate: 390,
      hashRateUnit: 'GH/s',
      powerConsumption: 7215,
      powerCost: 0.05,
      poolFee: 0,
      hardwareCost: 0,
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
                            <Input type="number" {...field} className="flex-grow" />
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
                  <FormLabel className="flex items-center gap-1.5">
                    Power Consumption in Watts <Info className="h-3 w-3 text-muted-foreground" />
                  </FormLabel>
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
                  <FormLabel className="flex items-center gap-1.5">
                    Electricity Costs in $ / kWh <Info className="h-3 w-3 text-muted-foreground" />
                  </FormLabel>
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
                  <FormLabel className="flex items-center gap-1.5">
                    Pool / Maintenance Fees % <Info className="h-3 w-3 text-muted-foreground" />
                  </FormLabel>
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
                                <FormLabel>Hardware Cost ($)</FormLabel>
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
              {loading ? "Calculating..." : "Calculate Mining Profit"}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </Form>
  );
}
