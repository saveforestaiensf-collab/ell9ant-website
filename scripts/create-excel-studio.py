"""Create the desktop Excel dashboard once, leaving existing financial records intact."""
import os
from pathlib import Path
import win32com.client as com

folder = Path(os.environ["OneDrive"]) / "ELL9ANT"
target = folder / "ELL9ANT Studio.xlsx"
if target.exists():
    raise SystemExit("Workbook already exists")
excel = com.DispatchEx("Excel.Application")
excel.DisplayAlerts = False
green, dark, pale, ink = 0x66502C, 0x312B19, 0xE6EFE4, 0x332A20
money = '#,##0" DA";[Red](#,##0" DA");0" DA"'

def write_row(sheet, row, values):
    for index,value in enumerate(values,1):
        sheet.Cells(row,index).Value = value

def band(cells, colour=green):
    cells.Interior.Color = colour
    cells.Font.Color = 0xffffff
    cells.Font.Bold = True
    cells.VerticalAlignment = -4108

def tile(sheet, label, formula, col, fmt):
    head = sheet.Cells(5,col).Resize(1,3)
    body = sheet.Cells(6,col).Resize(2,3)
    for cell in (head,body):
        cell.Merge()
        band(cell)
        cell.HorizontalAlignment = -4108
    head.Cells(1,1).Value = label
    sheet.Cells(6,col).Formula = formula
    body.NumberFormat = fmt
    body.Font.Size = 18

try:
    book = excel.Workbooks.Add(-4167)
    dash = book.Worksheets(1)
    dash.Name = "Dashboard"
    orders = book.Worksheets.Add(After=dash)
    orders.Name = "Orders"
    costs = book.Worksheets.Add(After=orders)
    costs.Name = "Settlements"
    query = orders.QueryTables.Add("TEXT;" + str(folder / "Orders feed.csv"),orders.Range("A1"))
    query.TextFilePlatform = 65001
    query.TextFileParseType = 1
    query.TextFileCommaDelimiter = True
    query.TextFileTabDelimiter = False
    query.TextFileColumnDataTypes = tuple([2]*11+[1]*3+[2]*2)
    query.Refresh(False)
    query.RefreshOnFileOpen = True
    query.RefreshPeriod = 1
    query.AdjustColumnWidth = False
    orders.Range("A:P").ColumnWidth = 20
    orders.Range("K:K").ColumnWidth = 38
    orders.Range("L:N").NumberFormat = money
    band(orders.Range("A1:P1"))
    orders.Rows(1).RowHeight = 28
    orders.Range("A1:P1").AutoFilter()

    costs.Range("A1:J1").Merge()
    costs.Range("A1").Value = "SETTLEMENTS   /   Enter one row per order when cash and costs are final"
    band(costs.Range("A1:J1"),dark)
    costs.Rows(1).RowHeight = 34
    costs.Range("A2:J2").Merge()
    costs.Range("A2").Value = "Record gross cash collected before carrier deductions. For returns use 0 collected and actual losses or fees. Enter 0 for unused costs."
    write_row(costs,4,["Order ID","Settlement date","Cash collected","Goods cost","Carrier fees","Packaging","Other costs","Review","Profit","Margin"])
    costs.Range("A5").Value = orders.Range("A2").Value
    table = costs.ListObjects.Add(1,costs.Range("A4:J5"),None,1)
    table.Name = "Settled"
    table.TableStyle = "TableStyleMedium4"
    costs.Range("H5").Formula = '=IF(A5="","",IF(COUNTIF(Orders!A:A,A5)<>1,"Unknown order",IF(COUNTIF(Settled[Order ID],A5)>1,"Duplicate",IF(OR(COUNT(B5:G5)<>6,B5<1,B5>TODAY(),MIN(C5:G5)<0),"Incomplete","Complete"))))'
    costs.Range("I5").Formula = '=IF(H5="Complete",C5-SUM(D5:G5),"")'
    costs.Range("J5").Formula = '=IFERROR(I5/C5,"")'
    costs.Columns("A:J").ColumnWidth = 18
    costs.Columns("B").NumberFormat = "dd mmm yyyy"
    costs.Columns("C:G").NumberFormat = money
    costs.Columns("I").NumberFormat = money
    costs.Columns("J").NumberFormat = "0.0%"
    costs.Range("A5:G5").Interior.Color = 0xDCFAFF

    dash.Columns("A:O").ColumnWidth = 10
    dash.Range("A1:O2").Merge()
    dash.Range("A1").Value = "ELL9ANT    /    Sales & profit"
    band(dash.Range("A1:O2"),dark)
    dash.Range("A1").Font.Size = 24
    dash.Range("A3:O3").Merge()
    dash.Range("A3").Value = "All-time overview in Algerian dinars   |   Profit includes completed settlements only, before tax and fixed overhead."
    dash.Rows(3).RowHeight = 25
    for label,formula,col,fmt in [
        ("LIVE ORDERS",'=COUNTA(Orders!A:A)-1',1,'0'),
        ("APPROVED COD",'=SUMIF(Orders!D:D,"approved",Orders!N:N)',4,money),
        ("SETTLED CASH",'=SUMIF(Settled[Review],"Complete",Settled[Cash collected])',7,money),
        ("ORDER PROFIT",'=IF(COUNT(Settled[Profit]),SUM(Settled[Profit]),"Pending")',10,money),
        ("PROFIT MARGIN",'=IFERROR(SUM(Settled[Profit])/G6,"Pending")',13,'0.0%')]:
        tile(dash,label,formula,col,fmt)
    dash.Range("A9:O9").Merge()
    dash.Range("A9").Value = "LAST 12 MONTHS   /   Order value by month placed and profit by month settled"
    band(dash.Range("A9:O9"),dark)
    dash.Rows(9).RowHeight = 25
    for col,label in zip([1,3,5],["Month","Approved COD","Order profit"]):
        dash.Cells(11,col).Resize(1,2).Merge()
        dash.Cells(11,col).Value = label
    band(dash.Range("A11:F11"))
    for r in range(12,24):
        for col in [1,3,5]:
            dash.Cells(r,col).Resize(1,2).Merge()
        dash.Cells(r,1).Formula = f'=EDATE(DATE(YEAR(TODAY()),MONTH(TODAY()),1),{r-23})'
        dash.Cells(r,1).NumberFormat = "mmm yyyy"
        dash.Cells(r,3).Formula = f'=SUMIFS(Orders!N:N,Orders!D:D,"approved",Orders!B:B,TEXT(A{r},"yyyy-mm"))'
        dash.Cells(r,5).Formula = f'=SUMIFS(Settled[Profit],Settled[Settlement date],">="&A{r},Settled[Settlement date],"<"&EDATE(A{r},1))'
        dash.Rows(r).RowHeight = 19
        if r%2==0: dash.Range(f"A{r}:F{r}").Interior.Color = pale
    dash.Range("C12:F23").NumberFormat = money
    chart = dash.ChartObjects().Add(dash.Range("H11").Left,dash.Range("H11").Top,dash.Range("H11:O11").Width,245).Chart
    chart.ChartType = 51
    while chart.SeriesCollection().Count: chart.SeriesCollection(1).Delete()
    for col,title,color in [("C","Approved COD",green),("E","Order profit",0x448BB4)]:
        series = chart.SeriesCollection().NewSeries()
        series.Name = title
        series.Values = dash.Range(f"{col}12:{col}23")
        series.XValues = dash.Range("A12:A23")
        series.Format.Fill.ForeColor.RGB = color
    chart.Axes(1).TickLabels.NumberFormat = "mmm"
    chart.Legend.Position = -4107
    dash.Range("A26:O26").Merge()
    dash.Range("A26").Value = "Orders refresh from this PC's OneDrive folder. Enter collections and costs on Settlements. Add new rows directly below the table."
    dash.Rows(26).RowHeight = 24
    for sheet in [orders,costs,dash]:
        sheet.Activate()
        excel.ActiveWindow.DisplayGridlines = False
    excel.Calculate()
    print("Live orders:",dash.Range("A6").Value,"Approved COD:",dash.Range("D6").Value,"Profit:",dash.Range("J6").Value)
    book.SaveAs(str(target),51)
finally:
    excel.Quit()


