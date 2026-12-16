// 仅对小游戏包内的纯数据快照和自有属性检查替换，避免改写宿主全局。
function cloneSnapshot<T>(value: T): T {
    return value === undefined ? value : JSON.parse(JSON.stringify(value));
}
function owns(value: object, key: PropertyKey) {
    return Object.prototype.hasOwnProperty.call(value, key);
}
export { cloneSnapshot as structuredClone, owns as 'Object.hasOwn' };
