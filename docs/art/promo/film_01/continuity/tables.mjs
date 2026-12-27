import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
const {Workbook,SpreadsheetFile}=await import(pathToFileURL(createRequire(process.execPath).resolve('@oai/artifact-tool')))
for(const [name,[widths,rows]] of Object.entries(JSON.parse(fs.readFileSync('continuity/books.json','utf8')))){
 const wb=Workbook.create(),s=wb.worksheets.add(name.split(/[\\/]/).at(-1))
 const r=s.getRangeByIndexes(0,0,rows.length,widths.length)
 r.values=rows
 r.format={font:{name:'Microsoft YaHei',size:10,color:'#183748'},wrapText:true,verticalAlignment:'center',rowHeight:90}
 for(let i=0;i<widths.length;i++)s.getRangeByIndexes(0,i,rows.length,1).format.columnWidthPx=widths[i]
 for(let i=2;i<rows.length;i+=2)s.getRangeByIndexes(i,0,1,widths.length).format.fill='#E8F5F0'
 s.getRangeByIndexes(0,0,1,widths.length).format={fill:'#07585A',font:{bold:true,color:'#FFFFFF'},rowHeight:28}
 s.freezePanes.freezeRows(1)
 await (await SpreadsheetFile.exportXlsx(wb)).save(name+'.xlsx')
 console.log(name,rows.length)
}

