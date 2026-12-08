/*
 * AtroCore Software
 *
 * This source file is available under GNU General Public License version 3 (GPLv3).
 * Full copyright and license information is available in LICENSE.txt, located in the root directory.
 *
 * @copyright  Copyright (c) AtroCore GmbH (https://www.atrocore.com)
 * @license    GPLv3 (https://www.gnu.org/licenses/)
 */

import type { SubtypeGroup, SubtypeOption } from '../types/subtype-option';

/**
 * The groups follow the order of the supertype; the groups missing in it follow alphabetically, "other" is the last.
 */
export function groupSubtypeOptions(
    options: SubtypeOption[],
    groupOrder: string[],
    translateGroup: (name: string) => string
): SubtypeGroup[] {
    const sortedOptions = [...options].sort((a, b) => a.label.localeCompare(b.label));

    if (!sortedOptions.some(option => option.group)) {
        return [{ name: null, label: null, options: sortedOptions }];
    }

    const groups: SubtypeGroup[] = [];
    sortedOptions.forEach(option => {
        const name = option.group || 'other';
        let group = groups.find(g => g.name === name);
        if (!group) {
            group = { name, label: translateGroup(name), options: [] };
            groups.push(group);
        }
        group.options.push(option);
    });

    const position = (name: string): number => {
        const index = groupOrder.indexOf(name);
        if (index !== -1) {
            return index;
        }

        return name === 'other' ? groupOrder.length + 1 : groupOrder.length;
    };

    return groups.sort((a, b) => position(a.name!) - position(b.name!) || (a.label || '').localeCompare(b.label || ''));
}
