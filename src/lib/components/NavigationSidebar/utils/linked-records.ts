/*
 * AtroCore Software
 *
 * This source file is available under GNU General Public License version 3 (GPLv3).
 * Full copyright and license information is available in LICENSE.txt, located in the root directory.
 *
 * @copyright  Copyright (c) AtroCore GmbH (https://www.atrocore.com)
 * @license    GPLv3 (https://www.gnu.org/licenses/)
 */

import { ApiClient } from '$lib/core/api-client';
import { Metadata } from '$lib/core/metadata';

export async function loadLinkedRecordIds(scope: string, link: string, model: any): Promise<string[]> {
    const fromModel = readFromModel(scope, link, model);
    if (fromModel) {
        return fromModel;
    }

    const response = await ApiClient.get<Record<string, any>>('entityRelation', {
        entityName: scope,
        id: model.get('id'),
        link
    });

    return (response?.list || []).map((item: any) => item.id);
}

function readFromModel(scope: string, link: string, model: any): string[] | null {
    if (Metadata.get(['entityDefs', scope, 'fields', link, 'type']) === 'link') {
        const id = model.get(`${link}Id`);
        return id ? [id] : [];
    }

    const ids = model.get(`${link}Ids`);
    if (ids === undefined || ids === null) {
        return null;
    }

    return ids as string[];
}

export function collectTreePaths(nodes: any[], ids: string[], path: string[] = [], result: Record<string, string[][]> = {}): Record<string, string[][]> {
    (nodes || []).forEach((node: any) => {
        const id = String(node.id);
        if (ids.includes(id)) {
            (result[id] = result[id] || []).push(path);
        }

        collectTreePaths(node.children || [], ids, [...path, id], result);
    });

    return result;
}
