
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
    return new Date(dateString).toISOString().slice(0, 10);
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
  const reportRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);
  const { toast } = useToast();

  const handleExport = async () => {
    const reportElement = reportRef.current;
    if (!reportElement) return;

    setExporting(true);

    // Clone the report element to create a print-friendly version
    const clonedReport = reportElement.cloneNode(true) as HTMLElement;

    // Apply styles for light mode PDF
    clonedReport.style.position = 'absolute';
    clonedReport.style.left = '-9999px';
    clonedReport.style.top = 'auto';
    clonedReport.style.width = '1024px'; // A reasonable width for rendering
    clonedReport.style.backgroundColor = 'white';
    clonedReport.style.color = 'black';
    
    // Force child card elements to have a visible background and foreground for export
    clonedReport.querySelectorAll('.bg-card').forEach((el) => {
      const element = el as HTMLElement;
      element.style.backgroundColor = '#ffffff';
      element.style.color = '#000000';
      element.style.boxShadow = 'none';
      element.style.border = '1px solid #e5e7eb';
    });

    clonedReport.querySelectorAll('.text-muted-foreground').forEach((el) => {
       (el as HTMLElement).style.color = '#6b7280';
    });
     clonedReport.querySelectorAll('.text-destructive').forEach((el) => {
       (el as HTMLElement).style.color = '#ef4444';
    });
    clonedReport.querySelectorAll('.text-green-400').forEach((el) => {
       (el as HTMLElement).style.color = '#4ade80';
    });
     clonedReport.querySelectorAll('.text-yellow-500').forEach((el) => {
       (el as HTMLElement).style.color = '#eab308';
    });
     clonedReport.querySelectorAll('.border-t').forEach((el) => {
       (el as HTMLElement).style.borderColor = '#e5e7eb';
    });

    document.body.appendChild(clonedReport);


    const chartElement = clonedReport.querySelector<HTMLElement>('#pdf-chart-summary');
    const tableElement = clonedReport.querySelector<HTMLElement>('#pdf-table');

    if (!chartElement || !tableElement) {
        toast({
            variant: "destructive",
            title: "Export Failed",
            description: "Could not find the required elements to generate the PDF.",
        });
        document.body.removeChild(clonedReport);
        setExporting(false);
        return;
    }
    
    try {
        const pdf = new jsPDF({
            orientation: 'p',
            unit: 'px',
            format: 'a4',
        });

        const canvas = await html2canvas(chartElement, {
            scale: 2, 
            backgroundColor: '#ffffff', // Ensure canvas background is white
        });
        
        const imgData = canvas.toDataURL('image/png');
        const imgWidth = pdf.internal.pageSize.getWidth() - 20;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        
        pdf.addImage(imgData, 'PNG', 10, 10, imgWidth, imgHeight);

        // A4 page height is roughly 632px in the 'px' unit of jsPDF
        let tableY = imgHeight + 20; 
        if (tableY > pdf.internal.pageSize.getHeight() - 20) { // Check with margin
            pdf.addPage();
            tableY = 10;
        }

        await pdf.html(tableElement, {
            x: 10,
            y: tableY,
            width: pdf.internal.pageSize.getWidth() - 20,
            windowWidth: tableElement.scrollWidth,
            autoPaging: 'text',
        });

        pdf.save(`Bednarik-Historical-Report-${new Date().toISOString().slice(0,10)}.pdf`);

    } catch(e: any) {
        console.error("PDF Export error:", e);
        toast({
            variant: "destructive",
            title: "Export Failed",
            description: e.message || "An unexpected error occurred while generating the PDF.",
        });
    } finally {
        document.body.removeChild(clonedReport);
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
        {/* Wrapper for PDF export content */}
        <div ref={reportRef} className="space-y-8 rounded-lg">
            {/* Section for Chart and Summary */}
            <div id="pdf-chart-summary" className="p-4 space-y-8 bg-card">
                 <Card className="bg-card">
                    <CardHeader>
                        <CardTitle>Profitability Chart</CardTitle>
                        <CardDescription className="text-muted-foreground">Daily profit over the selected period.</CardDescription>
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
                <Card className="bg-card">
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
            </div>
           
            {/* Section for Table */}
            <Card id="pdf-table-card" className="bg-card">
                <CardHeader>
                    <CardTitle>Daily Breakdown ({totals.days} days)</CardTitle>
                    <CardDescription className="text-muted-foreground">
                        Detailed daily profit and loss data for the selected period.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Table id="pdf-table">
                        <TableHeader>
                            <TableRow>
                                <TableHead className="px-2 py-2 text-[10px] whitespace-nowrap">Date</TableHead>
                                <TableHead className="text-right px-2 py-2 text-[10px] whitespace-nowrap">Price</TableHead>
                                <TableHead className="text-right px-2 py-2 text-[10px] whitespace-nowrap">Difficulty</TableHead>
                                <TableHead className="text-right px-2 py-2 text-[10px] whitespace-nowrap">Block Reward</TableHead>
                                <TableHead className="text-right px-2 py-2 text-[10px] whitespace-nowrap">BTC Mined</TableHead>
                                <TableHead className="text-right px-2 py-2 text-[10px] whitespace-nowrap">Revenue</TableHead>
                                <TableHead className="text-right px-2 py-2 text-[10px] whitespace-nowrap">Costs</TableHead>
                                <TableHead className="text-right px-2 py-2 text-[10px] whitespace-nowrap">Profit</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {[...dailyResults].reverse().map((day) => (
                            <TableRow key={day.date}>
                                <TableCell className="px-2 py-2 text-[10px]">{formatDate(day.date)}</TableCell>
                                <TableCell className="text-right px-2 py-2 text-[10px]">{formatCurrency(day.price)}</TableCell>
                                <TableCell className="text-right px-2 py-2 text-[10px]">{formatNumber(day.difficulty)}</TableCell>
                                <TableCell className="text-right px-2 py-2 text-[10px]">{getBlockReward(day.date)}</TableCell>
                                <TableCell className="text-right px-2 py-2 text-[10px]">{formatBtc(day.btcMined)}</TableCell>
                                <TableCell className="text-right px-2 py-2 text-[10px]">{formatCurrency(day.revenue)}</TableCell>
                                <TableCell className="text-right text-destructive px-2 py-2 text-[10px]">{formatCurrency(day.powerCost + day.poolFeeCost)}</TableCell>
                                <TableCell className={`text-right font-medium px-2 py-2 text-[10px] ${day.profit > 0 ? 'text-green-400' : 'text-destructive'}`}>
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

    

    