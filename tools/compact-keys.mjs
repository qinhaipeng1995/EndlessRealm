import ts from 'typescript';

// 只复用包内长属性名。键值、反射、序列化和跨包协议均保持原样。
// 在 esbuild 生成的 IIFE 内声明，避开所有词法作用域使用过的标识符。
export function compactKeys(source) {
    const file = ts.createSourceFile('game.js', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
    const body = file.statements.at(-1)?.expression?.expression?.expression?.body;
    if (!body || file.statements.length > 2 || !ts.isBlock(body)) throw Error('未知小游戏入口结构');
    const used = new Set(),
        groups = new Map();
    function visit(n) {
        if (ts.isIdentifier(n)) used.add(n.text);
        if (ts.isPropertyAccessExpression(n) && ts.isIdentifier(n.name) && n.name.text.length >= 5) {
            const name = n.name.text;
            if (!groups.has(name)) groups.set(name, []);
            groups.get(name).push(n);
        }
        ts.forEachChild(n, visit);
    }
    visit(body);
    const pool = [];
    for (const a of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ$_abcdefghijklmnopqrstuvwxyz')
        for (const b of 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ$_0123456789')
            if (!used.has(a + b) && !['if', 'in', 'do', 'of', 'as'].includes(a + b)) pool.push(a + b);
    const changes = [],
        names = [];
    for (const [name, nodes] of groups) {
        if (!pool.length || nodes.length * (name.length - 4) <= name.length + 6) continue;
        const id = pool.pop();
        names.push(id + '=' + JSON.stringify(name));
        for (const node of nodes) {
            const i = node.name.getStart(file) - (node.questionDotToken ? 0 : 1);
            // 数字接属性（如 1..x）保留数字结尾的小数点。
            if (!node.questionDotToken && source[i] !== '.') throw Error(name);
            changes.push([i, node.end, '[' + id + ']']);
        }
    }
    if (!names.length) return source;
    const start = body.statements[0].getStart(file);
    if (ts.isExpressionStatement(body.statements[0]) && ts.isStringLiteral(body.statements[0].expression))
        throw Error('保留入口指令');
    changes.push([start, start, 'const ' + names.join(',') + ';']);
    let result = '',
        last = 0;
    for (const [a, b, text] of changes.sort((x, y) => x[0] - y[0])) {
        result += source.slice(last, a) + text;
        last = b;
    }
    return result + source.slice(last);
}
