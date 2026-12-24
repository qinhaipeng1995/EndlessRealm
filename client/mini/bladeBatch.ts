// 一次读取战场变换。微信/抖音部分宿主只有 transform，没有 DOMMatrix。
type Pen = CanvasRenderingContext2D;
type Basis = Pick<DOMMatrix, 'a' | 'b' | 'c' | 'd' | 'e' | 'f'>;

export function basis(g: Pen): Basis | undefined {
    if (typeof g.getTransform !== 'function' || typeof g.setTransform !== 'function') return;
    try {
        const m = g.getTransform();
        if (m && Number.isFinite(m.a + m.b + m.c + m.d + m.e + m.f) && m.a * m.d !== m.b * m.c) return m;
    } catch { /* 部分旧宿主声明了接口但尚未实现。 */ }
}

export function place(g: Pen, m: Basis, x: number, y: number, r: number, sx = 1, sy = 1) {
    const c = r ? Math.cos(r) : 1, s = r ? Math.sin(r) : 0;
    g.setTransform(
        (m.a*c + m.c*s)*sx, (m.b*c + m.d*s)*sx,
        (m.c*c - m.a*s)*sy, (m.d*c - m.b*s)*sy,
        m.e + m.a*x + m.c*y, m.f + m.b*x + m.d*y,
    );
}

export function restoreBasis(g: Pen, m: Basis) {
    g.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
}
