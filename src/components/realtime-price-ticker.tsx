
"use client";

import type { CurrentData } from "@/lib/types";
import { Skeleton } from "./ui/skeleton";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import Image from "next/image";

interface RealtimePriceTickerProps {
  data: CurrentData | null;
  loading: boolean;
}

const formatCurrency = (value: number, precision: number = 2) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: precision,
      maximumFractionDigits: precision,
    }).format(value);
};


export function RealtimePriceTicker({ data, loading }: RealtimePriceTickerProps) {
    if (loading) {
        return <TickerSkeleton />
    }
    
    if (!data) {
        return null;
    }

    const { price, price24hChange, price24hChangePercent, lastUpdated } = data;
    const isPositive = price24hChange >= 0;

    const lastUpdatedDate = new Date(lastUpdated);
    const formattedTime = format(lastUpdatedDate, "h:mm:ss a 'UTC'");
    const percentageChange = (price24hChange / (price - price24hChange)) * 100;

    return (
        <div className="p-4 rounded-lg bg-card text-card-foreground">
            <div className="flex items-center gap-4">
                <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
                    {formatCurrency(price)}
                </h2>
                <div className={cn("text-xl font-semibold", isPositive ? "text-green-500" : "text-destructive")}>
                    {isPositive ? '+' : ''}{formatCurrency(price24hChange)} ({isPositive ? '+' : ''}{percentageChange.toFixed(2)}%)
                </div>
            </div>
            <div className="text-sm text-muted-foreground mt-2">
                As of {formattedTime}. Market Open.
            </div>
             <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                <span>Data provided by</span>
                <a href="https://www.coingecko.com/" target="_blank" rel="noopener noreferrer">
                    <Image src="/coingecko.svg" alt="CoinGecko" width={90} height={24} className="opacity-80 hover:opacity-100" />
                </a>
            </div>
        </div>
    );
}

function TickerSkeleton() {
    return (
        <div className="p-4 rounded-lg bg-card text-card-foreground">
            <div className="flex items-center gap-4">
                <Skeleton className="h-10 w-48" />
                <Skeleton className="h-8 w-36" />
            </div>
            <Skeleton className="h-4 w-64 mt-3" />
            <Skeleton className="h-4 w-48 mt-2" />
        </div>
    )
}
