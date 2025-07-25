"use client";

import type { CalculationResult } from "@/lib/types";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Wallet, TrendingUp, Zap, WalletCards, Wrench } from "lucide-react";

interface ResultsDisplayProps {
  result: CalculationResult;
}

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(value);
};

const formatBtc = (value: number) => {
    return value.toFixed(8);
};
  
const formatLargeNumber = (value: number) => {
    return new Intl.NumberFormat("en-US", {
        notation: "compact",
        compactDisplay: "long",
    }).format(value);
}

function SummaryCard({
    title,
    value,
    icon: Icon,
    description,
    valueClassName,
  }: {
    title: string;
    value: string;
    icon: React.ElementType;
    description?: string;
    valueClassName?: string;
  }) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">{title}</CardTitle>
          <Icon className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className={`text-2xl font-bold ${valueClassName}`}>{value}</div>
          {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </CardContent>
      </Card>
    );
}

export function ResultsDisplay({ result }: ResultsDisplayProps) {
  const { totals, dailyResults } = result;

  const netProfitPositive = totals.netProfit >= 0;

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-2xl font-headline font-semibold mb-4">Summary</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            <SummaryCard 
              title="Net Profit" 
              value={formatCurrency(totals.netProfit)} 
              icon={Wallet} 
              description={`Over ${totals.days} day(s)`}
              valueClassName={netProfitPositive ? 'text-green-400' : 'text-destructive'}
            />
            <SummaryCard title="Operating Profit" value={formatCurrency(totals.totalProfit)} icon={TrendingUp} description="Before hardware cost" />
            <SummaryCard title="Total BTC Mined" value={`${formatBtc(totals.totalBtcMined)} BTC`} icon={WalletCards} />
            <SummaryCard title="Total Power Cost" value={formatCurrency(totals.totalPowerCost)} icon={Zap} />
            <SummaryCard title="Hardware Cost" value={formatCurrency(totals.hardwareCost)} icon={Wrench} />
        </div>
      </section>

      <section>
      <Card>
        <CardHeader>
            <CardTitle>Daily Breakdown</CardTitle>
            <CardDescription>Detailed profit and loss for each day in the selected range.</CardDescription>
        </CardHeader>
        <CardContent>
        <ScrollArea className="h-[400px] w-full">
            <Table>
                <TableHeader className="sticky top-0 bg-card">
                <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Price (USD)</TableHead>
                    <TableHead className="text-right">Difficulty</TableHead>
                    <TableHead className="text-right">BTC Mined</TableHead>
                    <TableHead className="text-right">Revenue</TableHead>
                    <TableHead className="text-right">Power Cost</TableHead>
                    <TableHead className="text-right">Pool Fees</TableHead>
                    <TableHead className="text-right font-semibold text-primary">Profit</TableHead>
                </TableRow>
                </TableHeader>
                <TableBody>
                {dailyResults.map((day) => (
                    <TableRow key={day.date}>
                    <TableCell>{new Date(day.date).toLocaleDateString()}</TableCell>
                    <TableCell className="text-right">{formatCurrency(day.price)}</TableCell>
                    <TableCell className="text-right">{formatLargeNumber(day.difficulty)}</TableCell>
                    <TableCell className="text-right">{formatBtc(day.btcMined)}</TableCell>
                    <TableCell className="text-right text-green-500">{formatCurrency(day.revenue)}</TableCell>
                    <TableCell className="text-right text-red-500">{formatCurrency(day.powerCost)}</TableCell>
                    <TableCell className="text-right text-red-500">{formatCurrency(day.poolFeeCost)}</TableCell>
                    <TableCell className={`text-right font-bold ${day.profit >= 0 ? 'text-green-400' : 'text-destructive'}`}>{formatCurrency(day.profit)}</TableCell>
                    </TableRow>
                ))}
                </TableBody>
            </Table>
        </ScrollArea>
        </CardContent>
      </Card>
      </section>
    </div>
  );
}
