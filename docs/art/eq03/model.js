// EQ03 R1 审稿计算器。数字是提案，仅在文档中使用。
(() => {
    const armor = ['布甲', '皮甲', '轻甲', '重甲'];
    const slots = ['头盔', '上衣', '下装', '鞋子'];
    const weights = [[2, 3, 4, 6], [4, 6, 8, 12], [3, 4, 5, 9], [1, 2, 3, 5]];
    const fixed = [5, 0, 0, 0, 0, 1, 1, 1];
    const total = parts => parts.reduce((sum, type, i) => sum + weights[i][type], 8);
    function measure(weight, job, steps = 0, threshold = 32, cap = 8) {
        const limit = job === '血怒战士' ? 35 : threshold;
        const drag = Math.min(cap, Math.max(0, weight - limit));
        const speed = 158 * (100 + 5 * steps - drag) / 100;
        return { weight, limit, drag, speed };
    }
    globalThis.EQ03 = { armor, slots, weights, fixed, total, measure };
})();
