"use client";

import { useState } from "react";
import { CalculatorForm } from "@/components/calculator-form";
import { ResultsDisplay } from "@/components/results-display";
import { type CalculationFormInput, type RealtimeCalculationResult } from "@/lib/types";
import { calculateRealtimeProfitability } from "@/app/actions";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function CalculatorPage() {
  const [result, setResult] = useState<RealtimeCalculationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const handleCalculate = async (data: CalculationFormInput) => {
    setLoading(true);
    setResult(null);
    setError(null);
    try {
      // We only need a subset of fields for the realtime calc
      const {hashRate, hashRateUnit, powerConsumption, powerCost, poolFee} = data;
      const response = await calculateRealtimeProfitability({hashRate, hashRateUnit, powerConsumption, powerCost, poolFee});

      if (response.error) {
        throw new Error(response.error);
      }
      setResult(response.data);
    } catch (e: any) {
      const errorMessage = e.message || "An unexpected error occurred.";
      setError(errorMessage);
      toast({
        variant: "destructive",
        title: "Calculation Failed",
        description: errorMessage,
      });
    } finally {
      setLoading(false);
    }
  };
  
  const handleReset = () => {
    setResult(null);
    setError(null);
  }

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="text-center mb-8">
        <h1 className="font-headline text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
          BTC Mining Calculator
        </h1>
        <p className="mt-4 max-w-2xl mx-auto text-lg text-muted-foreground">
          Enter your Bitcoin mining hashrate, power consumption in watts, and costs.
        </p>
      </header>
      
      <main className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        <div className="lg:col-span-2">
            <CalculatorForm onSubmit={handleCalculate} onReset={handleReset} loading={loading} />
        </div>
        <div className="lg:col-span-3">
          {loading && <LoadingSkeleton />}
          {error && !loading && (
            <Card className="border-destructive bg-destructive/10 h-full flex items-center justify-center">
              <CardContent className="p-6">
                <p className="text-center font-medium text-destructive">
                  {error}
                </p>
              </CardContent>
            </Card>
          )}
          {result && !loading && <ResultsDisplay result={result} />}
          {!loading && !result && !error && (
             <Card className="h-full flex items-center justify-center">
                <CardContent className="p-6">
                    <p className="text-center text-muted-foreground">
                        Enter your details and click "Calculate" to see your potential profit.
                    </p>
                </CardContent>
            </Card>
          )}
        </div>
      </main>

    </div>
  );
}

function LoadingSkeleton() {
    return (
        <Card className="h-full">
            <CardContent className="p-6 space-y-8">
                <div className="grid grid-cols-3 gap-4 text-center">
                    <Skeleton className="h-24 w-full" />
                    <Skeleton className="h-24 w-full" />
                    <Skeleton className="h-24 w-full" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                </div>
                <div className="flex justify-center">
                    <Skeleton className="h-16 w-1/2" />
                </div>
            </CardContent>
        </Card>
    )
}

export default function Home() {
  return <CalculatorPage />;
}
