// Three.js 的 GLSL 片段在各材质间重复。在词典编码前尝试一次跨片段 LZ 引用，
// 按最终 UTF-8 字节择小。只生成字符串数据，JS 和许可保持原样。
import {packShaders} from './compact-shaders.mjs';
import assert from 'node:assert/strict';
const block=/^(var \w+ = )("[^"\r\n]*\\n[^"\r\n]*");$/gm;
// 编码中引用的是整个已解码的前缀，最长匹配 68 字符、向前最多 28671 字符。
export function restoreShaderText(s){
    let output='';
    for(let i=0;i<s.length;i++){
        const n=s.charCodeAt(i);
        if(n<256){output+=s[i];continue}
        const b=s.charCodeAt(++i)-256;
        const at=output.length-((n-256)*16+(b>>6));
        output+=output.slice(at,at+5+(b&63));
    }
    return output.split('\0');
}
export function encodeShaderText(s){
    const dict=new Map();
    let packed='';
    for(let i=0;i<s.length;){
        const key=s.slice(i,i+5);
        let best=4,dist=0;
        const matches=dict.get(key);
        if(matches)for(let k=matches.length-1;k>=Math.max(0,matches.length-64);k--){
            const d=i-matches[k];
            if(d>28671)break;
            let l=0;
            while(l<Math.min(d,68,s.length-i)&&s[i+l]===s[i+l-d])l++;
            if(l>best){best=l;dist=d}
        }
        if(!dist){packed+=s[i];best=1}
        else packed+=String.fromCharCode(256+(dist>>4),256+((dist&15)<<6)+best-5);
        for(let j=0;j<best;j++,i++){
            const token=s.slice(i,i+5);
            if(!dict.has(token))dict.set(token,[]);
            dict.get(token).push(i);
        }
    }
    assert.equal(restoreShaderText(packed).join('\0')===s,true);
    return packed;
}
export function fitShaders(raw){
    const previous=packShaders(raw,true);
    const parts=[];
    const body=raw.replace(block,(line,prefix,literal)=>{
        const value=JSON.parse(literal);
        if(/[^\x01-\x7f]/.test(value)||!/^(?:\s*#|\s*(?:uniform|varying|float|vec[234]|void)\b)/m.test(value))return line;
        return prefix+'fitGLSL['+(parts.push(value)-1)+'];';
    });
    if(!parts.length)return previous;
    const encoded=encodeShaderText(parts.join('\0'));
    assert.deepEqual(restoreShaderText(encoded),parts);
    const candidate='const fitGLSL=('+restoreShaderText.toString()+')('+JSON.stringify(encoded)+');\n'+body;
    return Buffer.byteLength(candidate)<Buffer.byteLength(previous)?candidate:previous;
}
