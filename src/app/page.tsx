"use client";

import { useState } from "react";
import { CalculatorForm } from "@/components/calculator-form";
import { ResultsDisplay } from "@/components/results-display";
import { type CalculationFormInput, type CalculationResult } from "@/lib/types";
import { calculateProfitability } from "@/app/actions";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function CalculatorPage() {
  const [result, setResult] = useState<CalculationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const handleCalculate = async (data: CalculationFormInput) => {
    setLoading(true);
    setResult(null);
    setError(null);
    try {
      const response = await calculateProfitability(data);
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

  return (
    <div className="container mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="text-center mb-8">
        <h1 className="font-headline text-4xl font-bold tracking-tight text-primary sm:text-5xl lg:text-6xl">
          Time Mine
        </h1>
        <p className="mt-4 max-w-2xl mx-auto text-lg text-muted-foreground">
          Calculate your historical Bitcoin mining profits for any date, with any miner.
        </p>
      </header>

      <CalculatorForm onSubmit={handleCalculate} loading={loading} />

      <div className="mt-8">
        {loading && <LoadingSkeleton />}
        {error && !loading && (
          <Card className="border-destructive bg-destructive/10">
            <CardContent className="p-6">
              <p className="text-center font-medium text-destructive">
                {error}
              </p>
            </CardContent>
          </Card>
        )}
        {result && !loading && <ResultsDisplay result={result} />}
      </div>
    </div>
  );
}

function LoadingSkeleton() {
    return (
        <div className="space-y-8">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Card><CardContent className="p-6"><Skeleton className="h-8 w-3/4 mb-2" /><Skeleton className="h-4 w-1/2" /></CardContent></Card>
                <Card><CardContent className="p-6"><Skeleton className="h-8 w-3/4 mb-2" /><Skeleton className="h-4 w-1/2" /></CardContent></Card>
                <Card><CardContent className="p-6"><Skeleton className="h-8 w-3/4 mb-2" /><Skeleton className="h-4 w-1/2" /></CardContent></Card>
                <Card><CardContent className="p-6"><Skeleton className="h-8 w-3/4 mb-2" /><Skeleton className="h-4 w-1/2" /></CardContent></Card>
            </div>
            <Card>
                <CardContent className="p-6">
                    <div className="space-y-4">
                        <Skeleton className="h-8 w-full" />
                        <Skeleton className="h-8 w-full" />
                        <Skeleton className="h-8 w-full" />
                        <Skeleton className="h-8 w-full" />
                        <Skeleton className="h-8 w-full" />
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}

export default function Home() {
  return <CalculatorPage />;
}
