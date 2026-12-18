"""Upgrade the local finance workbook while retaining manual settlement entries."""
import os
from pathlib import Path
import win32com.client as com

def add_inventory(book,folder):
    sheets=book.Worksheets
    orders=sheets("Orders")
    q=orders.QueryTables(1)
    if q.Refreshing:q.CancelRefresh()
    q.Delete()
    orders.UsedRange.ClearContents()
    q=orders.QueryTables.Add("TEXT;"+str(folder/"Orders feed.csv"),orders.Range("A1"))
    q.RefreshStyle=0
    q.RefreshOnFileOpen=True
    q.RefreshPeriod=1
    q.TextFilePlatform=65001
    q.TextFileParseType=1
    q.TextFileCommaDelimiter=True
    q.TextFileTabDelimiter=False
    orders.QueryTables(1).TextFileColumnDataTypes=tuple([2]*11+[1]*3+[2]*2+[1])
    q.Refresh(False)
    if "Stock" not in [s.Name for s in sheets]:
        stock=sheets.Add(After=sheets(sheets.Count))
        stock.Name="Stock"
        query=stock.QueryTables.Add("TEXT;"+str(folder/"Stock feed.csv"),stock.Range("A1"))
        query.TextFilePlatform=65001
        query.TextFileParseType=1
        query.TextFileCommaDelimiter=True
        query.TextFileTabDelimiter=False
        query.TextFileColumnDataTypes=tuple([2]*4+[1]*6+[2])
        query.Refresh(False)
        query.RefreshOnFileOpen=True
        query.RefreshPeriod=1
        stock.Range("A:K").ColumnWidth=20
        stock.Range("A1:K1").Interior.Color=0x66502C
        stock.Range("A1:K1").Font.Color=0xffffff
        stock.Range("A1:K1").Font.Bold=True
    costs=sheets("Settlements")
    table=costs.ListObjects("Settled")
    col=table.ListColumns("Applied goods cost") if "Applied goods cost" in [c.Name for c in table.ListColumns] else table.ListColumns.Add()
    col.Name="Applied goods cost"
    col.DataBodyRange.FormulaR1C1='=IF(ISNUMBER(RC4),RC4,IF(AND(RC1<>"",COUNTIFS(Orders!C1,RC1,Orders!C17,"<>")=1),SUMIF(Orders!C1,RC1,Orders!C17),""))'
    table.ListColumns("Review").DataBodyRange.FormulaR1C1='=IF(RC1="","",IF(COUNTIF(Orders!C1,RC1)<>1,"Unknown order",IF(COUNTIF(Settled[Order ID],RC1)>1,"Duplicate",IF(OR(COUNT(RC2:RC3,RC5:RC7,RC11)<>6,RC2<1,RC2>TODAY(),MIN(RC3,RC5:RC7,RC11)<0),"Incomplete","Complete"))))'
    table.ListColumns("Profit").DataBodyRange.FormulaR1C1='=IF(RC8="Complete",RC3-RC11-SUM(RC5:RC7),"")'
    costs.Range("A2").Value="Goods cost pulls from stock automatically. Enter a goods cost override for older orders or returns. Enter actual cash and each fee (0 if none)."
    costs.Columns("K").ColumnWidth=22
    col.DataBodyRange.NumberFormat='#,##0.##" DA"'
    dash=sheets("Dashboard")
    for cell,label,formula in [("A","Total purchases","=SUM(Stock!I:I)"),("E","Available stock at cost","=SUM(Stock!J:J)"),("I","Settled costs",'=SUMIF(Settled[Review],"Complete",Settled[Cash collected])-SUM(Settled[Profit])')]:
        head=dash.Range(cell+"29").Resize(1,3)
        head.Merge()
        dash.Range(cell+"29").Value=label
        head.Interior.Color=0x66502C
        head.Font.Color=0xffffff
        amount=dash.Range(cell+"30").Resize(1,3)
        amount.Merge()
        dash.Range(cell+"30").Formula=formula
        amount.NumberFormat='#,##0" DA"'
    dash.Activate()

if __name__=="__main__":
    folder=Path(os.environ.get("ELL9ANT_EXCEL_FOLDER") or Path(os.environ["OneDrive"])/"ELL9ANT")
    x=com.DispatchEx("Excel.Application")
    x.DisplayAlerts=False
    book=None
    try:
        book=x.Workbooks.Open(str(folder/"ELL9ANT Studio.xlsx"),UpdateLinks=0)
        if book.ReadOnly:raise RuntimeError("Close the open workbook before upgrading.")
        add_inventory(book,folder)
        x.Calculate()
        book.Save()
        print("Inventory worksheet and dashboard available.")
    finally:
        if book:book.Close(False)
        x.Quit()


