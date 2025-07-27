
"use client";

import { useMemo, useRef, useState } from "react";
import type { CalculationResult, DailyResult } from "@/lib/types";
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
import { Badge } from "@/components/ui/badge";
import { FileDown, ArrowDown, ArrowUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { format as formatDateFns } from 'date-fns';

interface HistoricalResultsDisplayProps {
  result: CalculationResult;
}

type SortKey = keyof DailyResult | 'costs';
type SortDirection = 'ascending' | 'descending';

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

const formatDifficulty = (value: number): string => {
    if (value >= 1e12) {
        return `${(value / 1e12).toFixed(2)} T`;
    }
    if (value >= 1e9) {
        return `${(value / 1e9).toFixed(2)} G`;
    }
    if (value >= 1e6) {
        return `${(value / 1e6).toFixed(2)} M`;
    }
    return value.toString();
};

const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    date.setMinutes(date.getMinutes() + date.getTimezoneOffset());
    return date.toISOString().slice(0, 10);
}

const getBlockReward = (dateString: string): number => {
  const d = new Date(dateString);
  d.setMinutes(d.getMinutes() + d.getTimezoneOffset());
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

const sourceTextMap = {
    'cache': 'From our systems',
    'api': 'From API',
    'mixed': 'Mixed Source'
}

export function HistoricalResultsDisplay({ result }: HistoricalResultsDisplayProps) {
  const { totals, dailyResults, source } = result;
  const reportRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);
  const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: SortDirection } | null>({ key: 'date', direction: 'ascending'});
  const { toast } = useToast();

  const sortedDailyResults = useMemo(() => {
    let sortableItems = [...dailyResults];
    if (sortConfig !== null) {
      sortableItems.sort((a, b) => {
        let aValue: string | number;
        let bValue: string | number;

        if (sortConfig.key === 'costs') {
          aValue = a.powerCost + a.poolFeeCost;
          bValue = b.powerCost + b.poolFeeCost;
        } else {
          aValue = a[sortConfig.key];
          bValue = b[sortConfig.key];
        }
        
        if (aValue < bValue) {
          return sortConfig.direction === 'ascending' ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'ascending' ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableItems;
  }, [dailyResults, sortConfig]);

  const requestSort = (key: SortKey) => {
    if (exporting) return;
    let direction: SortDirection = 'ascending';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
  };

  const getSortIcon = (key: SortKey) => {
    if (!sortConfig || sortConfig.key !== key || exporting) {
      return null;
    }
    return sortConfig.direction === 'ascending' ? <ArrowUp className="h-3 w-3 ml-1" /> : <ArrowDown className="h-3 w-3 ml-1" />;
  };

  const handleExport = async () => {
    const reportElement = reportRef.current;
    if (!reportElement) return;

    setExporting(true);

    // Add a small delay to allow the state to update and re-render
    await new Promise(resolve => setTimeout(resolve, 50));

    const clonedReport = reportElement.cloneNode(true) as HTMLElement;

    clonedReport.style.position = 'absolute';
    clonedReport.style.left = '-9999px';
    clonedReport.style.top = 'auto';
    clonedReport.style.width = '1024px'; 
    clonedReport.style.backgroundColor = 'white';
    
    clonedReport.querySelectorAll('[class*="bg-card"]').forEach((el) => {
      const element = el as HTMLElement;
      element.style.backgroundColor = '#ffffff';
      element.style.color = '#000000';
      element.style.boxShadow = 'none';
      element.style.border = '1px solid #e5e7eb';
    });

    clonedReport.querySelectorAll('[class*="text-card-foreground"]').forEach(el => (el as HTMLElement).style.color = '#000000');
    clonedReport.querySelectorAll('[class*="text-muted-foreground"]').forEach(el => (el as HTMLElement).style.color = '#6b7280');
    clonedReport.querySelectorAll('[class*="border-t"]').forEach(el => (el as HTMLElement).style.borderColor = '#e5e7eb');
    
    clonedReport.querySelectorAll('td, th').forEach(el => {
      const cell = el as HTMLElement;
      if (!cell.classList.contains('text-green-400') && !cell.classList.contains('text-destructive')) {
         cell.style.color = '#000000';
      }
    })

    document.body.appendChild(clonedReport);

    const chartElement = clonedReport.querySelector<HTMLElement>('#pdf-chart-summary');
    const tableElement = clonedReport.querySelector<HTMLElement>('#pdf-table-card');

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
            backgroundColor: '#ffffff',
        });
        
        const imgData = canvas.toDataURL('image/png');
        const imgWidth = pdf.internal.pageSize.getWidth() - 20;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        
        pdf.addImage(imgData, 'PNG', 10, 10, imgWidth, imgHeight);

        let tableY = imgHeight + 20; 
        if (tableY > pdf.internal.pageSize.getHeight() - 20) { 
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

        pdf.save(`${new Date().toISOString()}.pdf`);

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

  const SortableHeader = ({ sortKey, children }: { sortKey: SortKey, children: React.ReactNode }) => (
    <TableHead
      className="px-2 py-2 text-left text-[10px] whitespace-nowrap cursor-pointer hover:bg-muted/50"
      onClick={() => requestSort(sortKey)}
    >
      <div className="flex items-center">
        {children}
        {getSortIcon(sortKey)}
      </div>
    </TableHead>
  );


  return (
    <div className="space-y-8">
        <div className="flex justify-end">
            <Button onClick={handleExport} disabled={exporting}>
                <FileDown className="mr-2 h-4 w-4" />
                {exporting ? 'Exporting...' : 'Export to PDF'}
            </Button>
        </div>
        <div ref={reportRef} className="space-y-8 rounded-lg">
            <div id="pdf-chart-summary" className="p-4 space-y-8 bg-card">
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
                        <div className="text-center mt-6 pt-6 border-t grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x">
                           <div className="py-4 md:py-0">
                             <p className="text-3xl font-bold">{formatBtc(totals.totalBtcMined)} BTC</p>
                             <p className="text-sm text-muted-foreground">Total Bitcoin Mined</p>
                           </div>
                           <div className="py-4 md:py-0">
                            <p className="text-3xl font-bold">{formatCurrency(totals.currentValue ?? 0)}</p>
                            <p className="text-sm text-muted-foreground">Current Value ({formatDateFns(new Date(), "MMM d, yyyy")})</p>
                           </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
           
            <Card id="pdf-table-card">
                <CardHeader>
                    <div className="flex items-center justify-between">
                         <div>
                            <CardTitle>Daily Breakdown ({totals.days} days)</CardTitle>
                            <CardDescription>
                                Detailed daily profit and loss data for the selected period.
                            </CardDescription>
                         </div>
                         {source && (
                            <Badge variant={source === 'cache' ? 'secondary' : 'default'} className="capitalize">
                                {sourceTextMap[source]}
                            </Badge>
                         )}
                    </div>
                </CardHeader>
                <CardContent>
                    <Table id="pdf-table">
                        <TableHeader>
                            <TableRow>
                                <TableHead
                                    className="px-2 py-2 text-left text-[10px] whitespace-nowrap cursor-pointer hover:bg-muted/50"
                                    onClick={() => requestSort('date')}
                                >
                                  <div className="flex items-center">
                                    Date
                                    {getSortIcon('date')}
                                  </div>
                                </TableHead>
                                <SortableHeader sortKey="price">BTC Price (high)</SortableHeader>
                                <SortableHeader sortKey="difficulty">Difficulty</SortableHeader>
                                <TableHead className="px-2 py-2 text-left text-[10px] whitespace-nowrap">Block Reward</TableHead>
                                <SortableHeader sortKey="btcMined">BTC Mined</SortableHeader>
                                <SortableHeader sortKey="revenue">Revenue</SortableHeader>
                                <SortableHeader sortKey="costs">Costs</SortableHeader>
                                <SortableHeader sortKey="profit">Profit</SortableHeader>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {sortedDailyResults.map((day) => (
                            <TableRow key={day.date}>
                                <TableCell className="px-2 py-2 text-left text-[10px]">{formatDate(day.date)}</TableCell>
                                <TableCell className="px-2 py-2 text-left text-[10px]">{formatCurrency(day.price)}</TableCell>
                                <TableCell className="px-2 py-2 text-left text-[10px]">{formatDifficulty(day.difficulty)}</TableCell>
                                <TableCell className="px-2 py-2 text-left text-[10px]">{getBlockReward(day.date)}</TableCell>
                                <TableCell className="px-2 py-2 text-left text-[10px]">{formatBtc(day.btcMined)}</TableCell>
                                <TableCell className="px-2 py-2 text-left text-[10px]">{formatCurrency(day.revenue)}</TableCell>
                                <TableCell className="text-destructive px-2 py-2 text-left text-[10px]">{formatCurrency(day.powerCost + day.poolFeeCost)}</TableCell>
                                <TableCell className={cn(`font-medium px-2 py-2 text-left text-[10px]`, day.profit > 0 ? 'text-green-400' : 'text-destructive')}>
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
