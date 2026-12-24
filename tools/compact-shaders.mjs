// Three.js ships GLSL chunks as quoted strings. Preserve newlines, directives,
// comments and operator spacing. Leave JS and all license text untouched.
export function compactShaders(source) {
    return source.replace(/^(var \w+ = )("[^"\r\n]*\\n[^"\r\n]*");$/gm, (original, prefix, literal) => {
        const shader = JSON.parse(literal);
        if (!/^(?:\s*#|\s*(?:uniform|varying|float|vec[234]|void)\b)/m.test(shader) ||
            shader.includes('/*') || shader.includes('\\\n')) return original;
        const compact = shader.split('\n').map(line => {
            if (/^\s*#/.test(line) || line.includes('//')) return line;
            return line.trim().replace(/ *([,();{}\[\]]) */g, '$1')
                .replace(/(\w) = /g, '$1=');
        }).join('\n');
        return prefix + JSON.stringify(compact) + ';';
    });
}

// 仅对 Three.js 的 GLSL 字符串做无损词典编码。加载模块时各还原一次。
// 不改变 JS 属性名、宏、注释、许可证或原始换行，不动态执行代码。
export function packShaders(source, wide=false) {
    const block = /^(var \w+ = )("[^"\r\n]*\\n[^"\r\n]*");$/gm;
    const tokens = /[A-Za-z_]\w{3,}/g;
    const counts = new Map(), texts = new Map();
    for (const [, , literal] of source.matchAll(block)) {
        const text = JSON.parse(literal);
        if (text.includes('@') || (wide && /[\u0100-\u07ff]/.test(text)) || text.length < 100 || !/^(?:\s*#|\s*(?:uniform|varying|float|vec[234]|void)\b)/m.test(text)) continue;
        texts.set(literal, text);
        for (const [word] of text.matchAll(tokens)) counts.set(word,(counts.get(word) || 0) + 1);
    }
    const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    const gain = word => (word.length - 2)*counts.get(word) - word.length - 3;
    const words = [...counts.keys()].filter(w=>gain(w)>0)
        .sort((a,b)=>gain(b)-gain(a)).slice(0,wide?1792:alphabet.length);
    if (!words.length) return source;
    const codes = new Map(words.map((word,i)=>[word,wide?String.fromCharCode(256+i):'@'+alphabet[i]]));
    // 两字节 UTF-8 码位扩大词典。构建时逐段比较还原结果，跳过含保留码位的源文本。
    const prefix = wide ? 'const wrWords='+JSON.stringify(words)+';function wrShader(s){return s.replace(/[Ā-߿]/g,c=>wrWords[c.charCodeAt(0)-256])}\n' : 'const wrWords='+JSON.stringify(words)+
        ';function wrShader(s){return s.replace(/@([a-zA-Z0-9])/g,(_,c)=>wrWords["'+alphabet+'".indexOf(c)])}\n';
    const body = source.replace(block,(raw,start,literal)=>{
        const text = texts.get(literal);
        if (!text) return raw;
        const compressed = text.replace(tokens,word=>codes.get(word) || word);
        if (Buffer.byteLength(compressed) + 15 >= Buffer.byteLength(text)) return raw;
        if ((wide?compressed.replace(/[Ā-߿]/g,c=>words[c.charCodeAt(0)-256]):compressed.replace(/@([a-zA-Z0-9])/g,(_,c)=>words[alphabet.indexOf(c)])) !== text)
            throw Error('着色器还原不一致');
        return start+'/* @__PURE__ */wrShader('+JSON.stringify(compressed)+');';
    });
    return Buffer.byteLength(prefix+body) < Buffer.byteLength(source) ? prefix + body : source;
}
