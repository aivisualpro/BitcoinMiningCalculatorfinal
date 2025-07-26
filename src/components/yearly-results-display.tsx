
"use client";

import type { YearlyCalculationResult, YearlyResult } from "@/lib/types";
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
} from "@/components/ui/table"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from "@/components/ui/chart"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartConfig } from "@/components/ui/chart";

interface YearlyResultsDisplayProps {
  result: YearlyCalculationResult;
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

const chartConfig = {
    profit: {
        label: "Profit",
        color: "hsl(var(--chart-2))",
    },
    revenue: {
        label: "Revenue",
        color: "hsl(var(--chart-1))",
    },
} satisfies ChartConfig

export function YearlyResultsDisplay({ result }: YearlyResultsDisplayProps) {
  const { yearlyResults, totalProfit, hardwareCost, netProfit } = result;
  
  const chartData = yearlyResults.map(item => ({...item, year: String(item.year)}));

  return (
    <div className="space-y-8">
        <Card>
            <CardHeader>
                <CardTitle>Profitability Chart</CardTitle>
                <CardDescription>Yearly profit over the selected period.</CardDescription>
            </CardHeader>
            <CardContent>
                <ChartContainer config={chartConfig} className="h-64 w-full">
                    <BarChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                        <CartesianGrid vertical={false} />
                         <XAxis
                            dataKey="year"
                            tickLine={false}
                            axisLine={false}
                            tickMargin={8}
                        />
                        <YAxis
                            tickFormatter={(value) => `$${Math.round(value / 1000)}k`}
                            tickLine={false}
                            axisLine={false}
                            tickMargin={8}
                        />
                        <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                        <ChartLegend content={<ChartLegendContent />} />
                        <Bar
                            dataKey="revenue"
                            fill="var(--color-revenue)"
                            radius={4}
                            stackId="a"
                        />
                        <Bar
                            dataKey="profit"
                            fill="var(--color-profit)"
                            radius={4}
                            stackId="a"
                        />
                    </BarChart>
                </ChartContainer>
            </CardContent>
        </Card>
        <Card>
            <CardHeader>
                <CardTitle>Summary</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                    <StatBox label="Gross Profit" value={formatCurrency(totalProfit)} />
                    <StatBox label="Hardware Cost" value={formatCurrency(hardwareCost)} className="text-destructive" />
                    <StatBox label="Net Profit" value={formatCurrency(netProfit)} isLarge={true} className={netProfit > 0 ? "text-green-400" : "text-destructive"} />
                </div>
            </CardContent>
        </Card>
        <Card>
            <CardHeader>
                <CardTitle>Yearly Breakdown</CardTitle>
                <CardDescription>
                    Detailed yearly profit and loss data for the selected period.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Year</TableHead>
                            <TableHead className="text-right">BTC Mined</TableHead>
                            <TableHead className="text-right">Revenue</TableHead>
                            <TableHead className="text-right">Costs</TableHead>
                            <TableHead className="text-right">Profit</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {yearlyResults.map((yearData) => (
                        <TableRow key={yearData.year}>
                            <TableCell>{yearData.year}</TableCell>
                            <TableCell className="text-right">{formatBtc(yearData.btcMined)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(yearData.revenue)}</TableCell>
                            <TableCell className="text-right text-destructive">{formatCurrency(yearData.powerCost + yearData.poolFeeCost)}</TableCell>
                            <TableCell className={`text-right font-medium ${yearData.profit > 0 ? 'text-green-400' : 'text-destructive'}`}>
                                {formatCurrency(yearData.profit)}
                            </TableCell>
                        </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    </div>
  );
}

function StatBox({ label, value, className, isLarge = false }: { label: string; value: string; className?: string; isLarge?: boolean }) {
    return (
      <div className={`p-4 rounded-lg ${isLarge ? 'col-span-1 md:col-span-3' : ''}`}>
        <p className={`text-muted-foreground ${isLarge ? 'text-lg' : 'text-sm'}`}>{label}</p>
        <p className={`font-bold ${isLarge ? 'text-4xl' : 'text-2xl'} ${className}`}>{value}</p>
      </div>
    );
}

