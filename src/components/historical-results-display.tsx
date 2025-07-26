
"use client";

import { useRef, useState } from "react";
import type { CalculationResult } from "@/lib/types";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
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
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartConfig } from "@/components/ui/chart";
import { Button } from "@/components/ui/button";
import { FileDown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface HistoricalResultsDisplayProps {
  result: CalculationResult;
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

const formatNumber = (value: number) => {
    return new Intl.NumberFormat("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(value);
}

const formatDate = (dateString: string) => {
    return dateString;
}

const getBlockReward = (dateString: string): number => {
  const d = new Date(dateString);
  if (d < new Date("2012-11-28T00:00:00Z")) return 50.0;
  if (d < new Date("2016-07-09T00:00:00Z")) return 25.0;
  if (d < new Date("2020-05-11T00:00:00Z")) return 12.5;
  if (d < new Date("2024-04-20T00:00:00Z")) return 6.25;
  return 3.125; // After 4th halving
}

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

export function HistoricalResultsDisplay({ result }: HistoricalResultsDisplayProps) {
  const { totals, dailyResults } = result;
  const exportRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);
  const { toast } = useToast();

  const handleExport = async () => {
    const reportElement = exportRef.current;
    if (!reportElement) return;

    setExporting(true);
    
    try {
        const canvas = await html2canvas(reportElement, {
            scale: 1.5,
            backgroundColor: '#ffffff', // Explicitly set background to white
        });
        
        const imgData = canvas.toDataURL('image/jpeg', 0.8);
        
        // A4 page dimensions in pixels at 96 DPI: 1123 x 794 (landscape)
        const pdfWidth = 1123;
        const pdfHeight = 794;
        
        const canvasWidth = canvas.width;
        const canvasHeight = canvas.height;
        
        // Calculate the aspect ratio to fit the image onto the PDF page
        const ratio = canvasWidth / canvasHeight;
        let imgWidth = pdfWidth;
        let imgHeight = pdfWidth / ratio;
        
        if (imgHeight > pdfHeight) {
            imgHeight = pdfHeight;
            imgWidth = pdfHeight * ratio;
        }
        
        // Center the image on the PDF page
        const xOffset = (pdfWidth - imgWidth) / 2;
        const yOffset = (pdfHeight - imgHeight) / 2;

        const pdf = new jsPDF({
            orientation: 'l', // landscape
            unit: 'px',
            format: [pdfWidth, pdfHeight],
        });
        
        pdf.addImage(imgData, 'JPEG', xOffset, yOffset, imgWidth, imgHeight);
        pdf.save(`Bednarik-Historical-Report-${new Date().toISOString().slice(0,10)}.pdf`);

    } catch(e: any) {
        console.error("PDF Export error:", e);
        toast({
            variant: "destructive",
            title: "Export Failed",
            description: "An unexpected error occurred while generating the PDF.",
        });
    } finally {
        setExporting(false);
    }
  }


  return (
    <div className="space-y-8">
        <div className="flex justify-end">
            <Button onClick={handleExport} disabled={exporting}>
                <FileDown className="mr-2 h-4 w-4" />
                {exporting ? 'Exporting...' : 'Export to PDF'}
            </Button>
        </div>
        <div ref={exportRef} className="space-y-8 p-4 rounded-lg">
            <Card>
                <CardHeader>
                    <CardTitle>Profitability Chart</CardTitle>
                    <CardDescription>Daily profit over the selected period.</CardDescription>
                </CardHeader>
                <CardContent>
                    <ChartContainer config={chartConfig} className="h-64 w-full">
                        <AreaChart data={dailyResults} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                            <CartesianGrid vertical={false} />
                            <XAxis
                                dataKey="date"
                                tickLine={false}
                                axisLine={false}
                                tickMargin={8}
                                tickFormatter={(value) => {
                                    const date = new Date(value);
                                    return date.toLocaleDateString("en-US", {
                                        month: "short",
                                        day: "numeric",
                                        timeZone: 'UTC' 
                                    });
                                }}
                            />
                            <YAxis
                                tickFormatter={(value) => `$${value}`}
                                tickLine={false}
                                axisLine={false}
                                tickMargin={8}
                            />
                            <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                            <ChartLegend content={<ChartLegendContent />} />
                            <Area
                                dataKey="revenue"
                                type="natural"
                                fill="var(--color-revenue)"
                                fillOpacity={0.4}
                                stroke="var(--color-revenue)"
                                stackId="a"
                            />
                            <Area
                                dataKey="profit"
                                type="natural"
                                fill="var(--color-profit)"
                                fillOpacity={0.4}
                                stroke="var(--color-profit)"
                                stackId="a"
                            />
                        </AreaChart>
                    </ChartContainer>
                </CardContent>
            </Card>
            <Card>
                <CardHeader>
                    <CardTitle>Summary ({totals.days} days)</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-center">
                        <StatBox label="Total Revenue" value={formatCurrency(totals.totalRevenue)} />
                        <StatBox label="Total Power Cost" value={formatCurrency(totals.totalPowerCost)} className="text-destructive" />
                        <StatBox label="Total Pool Fees" value={formatCurrency(totals.totalPoolFeeCost)} className="text-yellow-500"/>
                        <StatBox label="Gross Profit" value={formatCurrency(totals.totalProfit)} />
                        <StatBox label="Hardware Cost" value={formatCurrency(totals.hardwareCost)} className="text-destructive" />
                        <StatBox label="Net Profit" value={formatCurrency(totals.netProfit)} isLarge={true} className={totals.netProfit > 0 ? "text-green-400" : "text-destructive"} />
                    </div>
                    <div className="text-center mt-6 pt-4 border-t">
                        <p className="text-3xl font-bold">{formatBtc(totals.totalBtcMined)} BTC</p>
                        <p className="text-sm text-muted-foreground">Total Bitcoin Mined</p>
                    </div>
                </CardContent>
            </Card>
            <Card>
                <CardHeader>
                    <CardTitle>Daily Breakdown ({totals.days} days)</CardTitle>
                    <CardDescription>
                        Detailed daily profit and loss data for the selected period.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="px-2 py-2 text-[11px] whitespace-nowrap">Date</TableHead>
                                <TableHead className="text-right px-2 py-2 text-[11px] whitespace-nowrap">Price</TableHead>
                                <TableHead className="text-right px-2 py-2 text-[11px] whitespace-nowrap">Difficulty</TableHead>
                                <TableHead className="text-right px-2 py-2 text-[11px] whitespace-nowrap">Block Reward</TableHead>
                                <TableHead className="text-right px-2 py-2 text-[11px] whitespace-nowrap">BTC Mined</TableHead>
                                <TableHead className="text-right px-2 py-2 text-[11px] whitespace-nowrap">Revenue</TableHead>
                                <TableHead className="text-right px-2 py-2 text-[11px] whitespace-nowrap">Costs</TableHead>
                                <TableHead className="text-right px-2 py-2 text-[11px] whitespace-nowrap">Profit</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {[...dailyResults].reverse().map((day) => (
                            <TableRow key={day.date}>
                                <TableCell className="px-2 py-2 text-[11px]">{formatDate(day.date)}</TableCell>
                                <TableCell className="text-right px-2 py-2 text-[11px]">{formatCurrency(day.price)}</TableCell>
                                <TableCell className="text-right px-2 py-2 text-[11px]">{formatNumber(day.difficulty)}</TableCell>
                                <TableCell className="text-right px-2 py-2 text-[11px]">{getBlockReward(day.date)}</TableCell>
                                <TableCell className="text-right px-2 py-2 text-[11px]">{formatBtc(day.btcMined)}</TableCell>
                                <TableCell className="text-right px-2 py-2 text-[11px]">{formatCurrency(day.revenue)}</TableCell>
                                <TableCell className="text-right text-destructive px-2 py-2 text-[11px]">{formatCurrency(day.powerCost + day.poolFeeCost)}</TableCell>
                                <TableCell className={`text-right font-medium px-2 py-2 text-[11px] ${day.profit > 0 ? 'text-green-400' : 'text-destructive'}`}>
                                    {formatCurrency(day.profit)}
                                </TableCell>
                            </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    </div>
  );
}

function StatBox({ label, value, className, isLarge = false }: { label: string; value: string; className?: string; isLarge?: boolean }) {
    return (
      <div className={`p-4 rounded-lg ${isLarge ? 'col-span-1 md:col-span-1' : ''}`}>
        <p className={`text-muted-foreground ${isLarge ? 'text-lg' : 'text-sm'}`}>{label}</p>
        <p className={`font-bold ${isLarge ? 'text-4xl' : 'text-2xl'} ${className}`}>{value}</p>
      </div>
    );
}
