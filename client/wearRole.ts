// Order in JV07-01. Keep job information local to rendering, never add it to a gear snapshot.
export function wearRole(job: string | undefined, mage: boolean) {
    return job === '血怒战士' ? 1 : job === '御剑使' ? 2 :
        job === '元素术士' ? 4 : job === '星界召唤师' ? 5 : mage ? 3 : 0;
}
