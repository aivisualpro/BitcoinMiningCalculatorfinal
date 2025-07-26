"use client";

import { useState } from "react";
import { CalculatorForm } from "@/components/calculator-form";
import { HistoricalCalculatorForm } from "@/components/historical-calculator-form";
import { YearlyCalculatorForm } from "@/components/yearly-calculator-form";
import { ResultsDisplay } from "@/components/results-display";
import { HistoricalResultsDisplay } from "@/components/historical-results-display";
import { YearlyResultsDisplay } from "@/components/yearly-results-display";
import { type CalculationFormInput, type RealtimeCalculationResult, type CalculationResult, type YearlyCalculationResult } from "@/lib/types";
import { calculateRealtimeProfitability, calculateHistoricalProfitability, calculateYearlyProfitability } from "@/app/actions";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

function CalculatorPage() {
  const [realtimeResult, setRealtimeResult] = useState<RealtimeCalculationResult | null>(null);
  const [historicalResult, setHistoricalResult] = useState<CalculationResult | null>(null);
  const [yearlyResult, setYearlyResult] = useState<YearlyCalculationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const handleRealtimeCalculate = async (data: CalculationFormInput) => {
    setLoading(true);
    setRealtimeResult(null);
    setHistoricalResult(null);
    setYearlyResult(null);
    setError(null);
    try {
      const {hashRate, hashRateUnit, powerConsumption, powerCost, poolFee} = data;
      const response = await calculateRealtimeProfitability({hashRate, hashRateUnit, powerConsumption, powerCost, poolFee});

      if (response.error) {
        throw new Error(response.error);
      }
      setRealtimeResult(response.data);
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

  const handleHistoricalCalculate = async (data: CalculationFormInput) => {
    setLoading(true);
    setRealtimeResult(null);
    setHistoricalResult(null);
    setYearlyResult(null);
    setError(null);
    try {
      const response = await calculateHistoricalProfitability(data);

      if (response.error) {
        throw new Error(response.error);
      }
      setHistoricalResult(response.data);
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
  }

  const handleYearlyCalculate = async (data: CalculationFormInput) => {
    setLoading(true);
    setRealtimeResult(null);
    setHistoricalResult(null);
    setYearlyResult(null);
    setError(null);
    try {
      const response = await calculateYearlyProfitability(data);
      if (response.error) {
        throw new Error(response.error);
      }
      setYearlyResult(response.data);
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
    setRealtimeResult(null);
    setHistoricalResult(null);
    setYearlyResult(null);
    setError(null);
  }

  return (
    <div className="container mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="text-center mb-8">
        <h1 className="font-headline text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
          TimeMine
        </h1>
        <p className="mt-4 max-w-2xl mx-auto text-lg text-muted-foreground">
          Calculate your potential Bitcoin mining profitability for right now, or over a historical date range.
        </p>
      </header>
      
      <Tabs defaultValue="realtime" className="w-full">
        <TabsList className="grid w-full grid-cols-3 max-w-lg mx-auto mb-8">
          <TabsTrigger value="realtime">Real-time</TabsTrigger>
          <TabsTrigger value="historical">Historical</TabsTrigger>
          <TabsTrigger value="yearly">Yearly</TabsTrigger>
        </TabsList>
        <TabsContent value="realtime">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
            <div className="lg:col-span-2">
                <CalculatorForm onSubmit={handleRealtimeCalculate} onReset={handleReset} loading={loading} />
            </div>
            <div className="lg:col-span-3">
              {loading && <LoadingSkeleton />}
              {error && !loading && <ErrorDisplay message={error} />}
              {realtimeResult && !loading && <ResultsDisplay result={realtimeResult} />}
              {!loading && !realtimeResult && !error && <InitialDisplay />}
            </div>
          </div>
        </TabsContent>
        <TabsContent value="historical">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
            <div className="lg:col-span-2">
              <HistoricalCalculatorForm onSubmit={handleHistoricalCalculate} onReset={handleReset} loading={loading} />
            </div>
            <div className="lg:col-span-3">
              {loading && <LoadingSkeleton />}
              {error && !loading && <ErrorDisplay message={error} />}
              {historicalResult && !loading && <HistoricalResultsDisplay result={historicalResult} />}
              {!loading && !historicalResult && !error && <InitialDisplay />}
            </div>
          </div>
        </TabsContent>
        <TabsContent value="yearly">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
            <div className="lg:col-span-2">
              <YearlyCalculatorForm onSubmit={handleYearlyCalculate} onReset={handleReset} loading={loading} />
            </div>
            <div className="lg:col-span-3">
              {loading && <LoadingSkeleton />}
              {error && !loading && <ErrorDisplay message={error} />}
              {yearlyResult && !loading && <YearlyResultsDisplay result={yearlyResult} />}
              {!loading && !yearlyResult && !error && <InitialDisplay />}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function InitialDisplay() {
  return (
    <Card className="h-full flex items-center justify-center">
       <CardContent className="p-6">
           <p className="text-center text-muted-foreground">
               Enter your details and click "Calculate" to see your potential profit.
           </p>
       </CardContent>
   </Card>
  )
}

function ErrorDisplay({message}: {message: string}) {
  return (
    <Card className="border-destructive bg-destructive/10 h-full flex items-center justify-center">
      <CardContent className="p-6">
        <p className="text-center font-medium text-destructive">
          {message}
        </p>
      </CardContent>
    </Card>
  )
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
                 <Skeleton className="h-48 w-full" />
            </CardContent>
        </Card>
    )
}

export default function Home() {
  return <CalculatorPage />;
}
