// 网页和试衣线程共用同一份 play.js，线程里只初始化绘制所需的模块。
if (typeof document === 'undefined') {
    void import('./fittingWorker.ts').catch(() => self.postMessage(null));
} else {
    void import('./main.ts');
}
