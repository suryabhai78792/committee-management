// Dependency-free OOXML package. Inline strings never become formulas.
const utf=s=>new TextEncoder().encode(s);
function words(...values){
    const bytes=new Uint8Array(values.length*2);
    values.forEach((v,i)=>new DataView(bytes.buffer).setUint16(i*2,v,true));
    return bytes;
}
const pair=n=>[n,n>>>16];
function zip(entries){
    const chunks=[],directory=[];
    let offset=0;
    for(const [path,xml] of Object.entries(entries)){
        const name=utf(path),data=utf(xml);
        let crc=-1;
        for(const byte of data){
            crc^=byte;
            for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
        }
        const fields=[20,0,0,0,33,...pair(~crc),...pair(data.length),...pair(data.length),name.length,0];
        const header=words(0x4b50,0x0403,...fields);
        chunks.push(header,name,data);
        directory.push(words(0x4b50,0x0201,20,...fields,0,0,0,0,0,...pair(offset)),name);
        offset+=header.length+name.length+data.length;
    }
    const count=directory.length/2;
    return new Blob([...chunks,...directory,words(0x4b50,0x0605,0,0,count,count,
        ...pair(directory.reduce((n,x)=>n+x.length,0)),...pair(offset),0)],
        {type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
const headings=['Month','Year','Name','Monthly','Loan','Interest','Received','Total','Fine','Repayment','Corrections'];
const hindi=['माह','वर्ष','नाम','किस्त','ऋण','ब्याज','प्राप्त','कुल','जुर्माना','पुनर्भुगतान','सुधार'];
const labels=mode=>headings.map((s,i)=>(mode==='en'?s:hindi[i]+' / '+s)+(i>=3&&i<=9?' (₹)':''));
const escapeXml=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'');
export function workbook(rows,mode){
    const base='http://schemas.openxmlformats.org/',rel=base+'officeDocument/2006/relationships';
    const relations=(type,path)=>`<Relationships xmlns="${base}package/2006/relationships"><Relationship Id="rId1" Type="${rel}/${type}" Target="${path}"/></Relationships>`;
    const ns=base+'spreadsheetml/2006/main';
    const sheet=[labels(mode),...rows].map((row,n)=>'<row r="'+(n+1)+'">'+row.map((v,i)=>{
        const text=String(v??''),ref=String.fromCharCode(65+i)+(n+1);
        if(text.length>32767||n>=1048576)throw Error('Workbook limit');
        if(n&&i!==2&&i!==10&&/^-?\d+(\.\d+)?$/.test(text)&&text.replace(/\D/g,'').length<=15)
            return `<c r="${ref}"><v>${text}</v></c>`;
        return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(text)}</t></is></c>`;
    }).join('')+'</row>').join('');
    return zip({
        '[Content_Types].xml':`<Types xmlns="${base}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
        '_rels/.rels':relations('officeDocument','xl/workbook.xml'),
        'xl/workbook.xml':`<workbook xmlns="${ns}" xmlns:r="${rel}"><sheets><sheet name="Records" sheetId="1" r:id="rId1"/></sheets></workbook>`,
        'xl/_rels/workbook.xml.rels':relations('worksheet','worksheets/sheet1.xml'),
        'xl/worksheets/sheet1.xml':`<worksheet xmlns="${ns}"><cols><col min="1" max="11" width="27" customWidth="1"/></cols><sheetData>${sheet}</sheetData></worksheet>`
    });
}

// Browser shaping keeps Indic conjuncts and rupee glyphs together in raster PDF pages.
export async function pdfReport(rows,mode){
    await document.fonts.ready;
    const canvas=document.createElement('canvas');
    canvas.width=2105;canvas.height=1488;
    const g=canvas.getContext('2d'),pages=[];
    const widths=[130,130,280,175,160,155,175,170,140,230,280];
    const font='22px "Nirmala UI","Noto Sans Devanagari",sans-serif';
    const segments=new Intl.Segmenter('hi');
    function lines(value,width){
        const result=[''];
        for(const {segment} of segments.segment(String(value??''))){
            if(g.measureText(result.at(-1)+segment).width>width-16)result.push('');
            result[result.length-1]+=segment;
        }
        return result;
    }
    let y;
    function draw(cells,header){
        let x=40;
        g.fillStyle=header?'#413284':'#182033';
        cells.forEach((v,i)=>{g.fillText(v,x+6,y,widths[i]-12);x+=widths[i]});
        y+=34;
    }
    function start(){
        g.fillStyle='#fff';g.fillRect(0,0,canvas.width,canvas.height);
        g.font='bold '+font;g.fillStyle='#413284';
        g.fillText((mode==='en'?'Records':'वित्तीय रिकॉर्ड / Records')+'    ·    '+(pages.length+1),46,60);
        y=115;
        if(mode!=='en')draw(hindi,true);
        draw(labels('en'),true);
        y+=16;g.font=font;
    }
    async function finish(){
        const jpg=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.96));
        if(!jpg||jpg.type!=='image/jpeg')throw Error('Page rendering failed');
        pages.push(jpg);
    }
    start();
    for(const row of rows){
        const cells=row.map((v,i)=>lines(v,widths[i]));
        while(cells.some(c=>c.length)){
            if(y>1430){await finish();start()}
            draw(cells.map(c=>c.shift()||''),false);
        }
        g.fillStyle='#dedcea';g.fillRect(40,y-20,2025,2);y+=12;
    }
    await finish();
    const parts=['%PDF-1.4\n'],offsets=[];
    let size=parts[0].length;
    function object(...data){
        offsets.push(size);
        const blob=new Blob([offsets.length+' 0 obj\n',...data,'\nendobj\n']);
        parts.push(blob);size+=blob.size;
    }
    object('<< /Type /Catalog /Pages 2 0 R >>');
    object('<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>');
    pages.forEach((jpg,i)=>{
        const id=3+i*3,ops='q 842 0 0 595 0 0 cm /Img Do Q\n';
        object(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /XObject << /Img ${id+1} 0 R >> >> /Contents ${id+2} 0 R >>`);
        object(`<< /Type /XObject /Subtype /Image /Width 2105 /Height 1488 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.size} >>\nstream\n`,jpg,'\nendstream');
        object('<< /Length '+ops.length+' >>\nstream\n'+ops+'endstream');
    });
    const n=offsets.length+1;
    parts.push('xref\n0 '+n+'\n0000000000 65535 f \n',...offsets.map(v=>String(v).padStart(10,'0')+' 00000 n \n'),
        'trailer\n<< /Size '+n+' /Root 1 0 R >>\nstartxref\n'+size+'\n%%EOF');
    return new Blob(parts,{type:'application/pdf'});
}
