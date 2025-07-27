
"use client";

import type { RealtimeCalculationResult } from "@/lib/types";
import {
  Card,
  CardContent,
} from "@/components/ui/card";

interface ResultsDisplayProps {
  result: RealtimeCalculationResult;
}

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
};

const formatBtc = (value: number) => {
    return value.toFixed(8);
};

function GaugeIcon({ className }: { className?: string }) {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
        >
            <path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" />
            <path d="M12 12l0 6" />
            <path d="M16 16l-1.5 -1.5" />
            <path d="M8 16l1.5 -1.5" />
        </svg>
    )
}
  
function GaugeDisplay({ title, value, colorClass }: { title: string; value: string; colorClass?: string }) {
    return (
        <div className="flex flex-col items-center text-center">
            <div className="relative h-24 w-24">
                <GaugeIcon className={`h-24 w-24 text-muted-foreground/20 ${colorClass}`} />
            </div>
            <p className="font-semibold mt-2">{title}</p>
            <p className="text-lg font-bold">{value}</p>
        </div>
    )
}

export function ResultsDisplay({ result }: ResultsDisplayProps) {
  const { profitPerDay, revenuePerDay, electricityCostPerDay, poolFeePerDay, btcPerHour, btcPerDay } = result;

  const profitIsNegative = profitPerDay < 0;

  return (
    <Card className="h-full">
        <CardContent className="p-6 flex flex-col justify-center h-full">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
                <GaugeDisplay title="Mining Revenue" value={formatCurrency(revenuePerDay)} colorClass="text-green-500" />
                <GaugeDisplay title="Mining Fees" value={formatCurrency(poolFeePerDay)} colorClass="text-yellow-500" />
                <GaugeDisplay title="Electricity Costs" value={formatCurrency(electricityCostPerDay)} colorClass="text-red-500" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-8 text-center border-t border-b border-border py-6">
                <div>
                    <p className="text-2xl font-bold">{formatBtc(btcPerHour)} BTC</p>
                    <p className="text-sm text-muted-foreground">Bitcoin mined per hour</p>
                </div>
                 <div>
                    <p className="text-2xl font-bold">{formatBtc(btcPerDay)} BTC</p>
                    <p className="text-sm text-muted-foreground">Bitcoin mined per day</p>
                </div>
            </div>

            <div className="text-center">
                <p className={`text-4xl lg:text-5xl font-bold ${profitIsNegative ? 'text-destructive' : 'text-green-400'}`}>
                    {profitIsNegative ? `(${formatCurrency(Math.abs(profitPerDay))})` : formatCurrency(profitPerDay)}
                </p>
                <p className="text-muted-foreground mt-1">Bitcoin mining profit per day</p>
            </div>
        </CardContent>
    </Card>
  );
}
