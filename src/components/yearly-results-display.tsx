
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
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Line } from "recharts";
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

const formatPercent = (value: number) => {
    if (value === Infinity || isNaN(value)) {
        return "N/A";
    }
    return `${value.toFixed(2)}%`;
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
    yoyGrowth: {
        label: "YoY Growth",
        color: "hsl(var(--chart-5))",
    }
} satisfies ChartConfig

export function YearlyResultsDisplay({ result }: YearlyResultsDisplayProps) {
  const { yearlyResults, totalProfit, hardwareCost, netProfit } = result;
  
  const chartData = yearlyResults.map((item, index) => {
      const prevYearProfit = index > 0 ? yearlyResults[index - 1].profit : 0;
      const yoyGrowth = prevYearProfit !== 0 ? ((item.profit - prevYearProfit) / Math.abs(prevYearProfit)) * 100 : Infinity;
      return {
          ...item, 
          year: String(item.year),
          yoyGrowth
      }
  });

  return (
    <div className="space-y-8">
        <Card>
            <CardHeader>
                <CardTitle>Profitability Chart</CardTitle>
                <CardDescription>Yearly profit and Year-over-Year growth over the selected period.</CardDescription>
            </CardHeader>
            <CardContent>
                <ChartContainer config={chartConfig} className="h-64 w-full">
                    <BarChart data={chartData} margin={{ top: 10, right: 30, left: 20, bottom: 0 }}>
                        <CartesianGrid vertical={false} />
                         <XAxis
                            dataKey="year"
                            tickLine={false}
                            axisLine={false}
                            tickMargin={8}
                        />
                        <YAxis
                            yAxisId="left"
                            tickFormatter={(value) => `$${Math.round(value / 1000)}k`}
                            tickLine={false}
                            axisLine={false}
                            tickMargin={8}
                        />
                         <YAxis
                            yAxisId="right"
                            orientation="right"
                            tickFormatter={(value) => `${value}%`}
                            tickLine={false}
                            axisLine={false}
                            tickMargin={8}
                        />
                        <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                        <ChartLegend content={<ChartLegendContent />} />
                        <Bar
                            yAxisId="left"
                            dataKey="revenue"
                            fill="var(--color-revenue)"
                            radius={4}
                            stackId="a"
                        />
                        <Bar
                            yAxisId="left"
                            dataKey="profit"
                            fill="var(--color-profit)"
                            radius={4}
                            stackId="a"
                        />
                        <Line
                            yAxisId="right"
                            type="monotone"
                            dataKey="yoyGrowth"
                            stroke="var(--color-yoyGrowth)"
                            strokeWidth={2}
                            dot={{
                                fill: "var(--color-yoyGrowth)",
                                r: 4
                            }}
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
                            <TableHead className="text-right">YoY Profit Growth</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {chartData.map((yearData) => (
                        <TableRow key={yearData.year}>
                            <TableCell>{yearData.year}</TableCell>
                            <TableCell className="text-right">{formatBtc(yearData.btcMined)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(yearData.revenue)}</TableCell>
                            <TableCell className="text-right text-destructive">{formatCurrency(yearData.powerCost + yearData.poolFeeCost)}</TableCell>
                            <TableCell className={`text-right font-medium ${yearData.profit > 0 ? 'text-green-400' : 'text-destructive'}`}>
                                {formatCurrency(yearData.profit)}
                            </TableCell>
                            <TableCell className={`text-right font-medium ${yearData.yoyGrowth > 0 ? 'text-green-400' : 'text-destructive'}`}>
                                {formatPercent(yearData.yoyGrowth)}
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

