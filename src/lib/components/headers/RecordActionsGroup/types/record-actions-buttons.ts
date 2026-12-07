/*
 * AtroCore Software
 *
 * This source file is available under GNU General Public License version 3 (GPLv3).
 * Full copyright and license information is available in LICENSE.txt, located in the root directory.
 *
 * @copyright  Copyright (c) AtroCore GmbH (https://www.atrocore.com)
 * @license    GPLv3 (https://www.gnu.org/licenses/)
 */

import type ActionParams from "$lib/types/ui/action-params";

type RecordActionButtons = {
    buttons: ActionParams[];
    editButtons: ActionParams[];
    dropdownButtons: ActionParams[];
    dropdownEditButtons: ActionParams[];
    additionalButtons: ActionParams[];
    additionalEditButtons: ActionParams[];
    inlineEditing?: boolean;
    headerButtons: Record<string, ActionParams[]>;
    model: any;
    hasPrevious: boolean;
    hasNext: boolean;
    hasLayoutEditor: boolean;
    isOverviewFilterActive: boolean;
    overviewFieldFilter?: null | {
        options: string[];
        excluded: Record<string, string[]>;
    };
    followers?: Record<string, any>,
    executeAction: (action: string, data?: Map<string, any>, event?: Event) => void;
}

export default RecordActionButtons;
