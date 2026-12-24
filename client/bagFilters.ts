import { GEAR } from '../configs/equipment.ts';
import type { Piece } from '../shared/equipment.ts';
export const facets = ['品质', '部位', '套装'];
export const options = [GEAR.qualities, GEAR.slots, GEAR.sets];
export class BagFilters {
    values = [-1, -1, -1];
    get active() {
        return this.values.some((n) => n >= 0);
    }
    matches(p: Piece) {
        const [q, i, s] = this.values;
        return (q < 0 || q === p.quality) && (i < 0 || i === p.slot) && (s < 0 || s === p.set);
    }
    title(i: number) {
        return options[i][this.values[i]] ?? facets[i];
    }
    clear() {
        this.values.fill(-1);
    }
}
