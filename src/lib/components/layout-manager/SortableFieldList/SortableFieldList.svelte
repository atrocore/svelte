<!--
  AtroCore Software

  This source file is available under GNU General Public License version 3 (GPLv3).
  Full copyright and license information is available in LICENSE.txt, located in the root directory.

  @copyright  Copyright (c) AtroCore GmbH (https://www.atrocore.com)
  @license    GPLv3 (https://www.gnu.org/licenses/)
-->

<script lang="ts">
    import LayoutManagerFrame from '$lib/components/layout-manager/LayoutManagerFrame/LayoutManagerFrame.svelte';
    import SortableColumns from '$lib/components/layout-manager/SortableColumns/SortableColumns.svelte';
    import type Field from "./types/field"
    import type Params from "$lib/components/layout-manager/LayoutManagerFrame/types/params"
    import type LayoutItem from "./types/layout-item"
    import type Group from "./types/group";
    import type AddFieldsAction from "./types/add-fields-action";
    import { Language } from "$lib/core/language"
    import { Notifier } from "$lib/dom/notifier";
    import { Metadata } from '$lib/core/metadata';
    import { UserData } from "$lib/core/user-data";

    export let params: Params;
    export let selectedFields: Field[] = [];
    export let nonRemovableFields: string[] = [];
    export let availableGroups: Group[] = [];
    export let loadLayout: (callback: (data: any) => void) => void;

    let sortableColumns: SortableColumns;
    let hasAttributes = Metadata.get(['scopes', params.scope, 'hasAttribute']);
    let addFieldsActions: AddFieldsAction[] = getAddFieldsActions();

    /**
     * The items of the menu adding columns to a layout of this type: attributes, when the entity has them, and the
     * items modules describe for the entity.
     */
    function getAddFieldsActions(): AddFieldsAction[] {
        const result: AddFieldsAction[] = [];

        if (hasAttributes && !['navigation', 'insights', 'relationships', 'selectionRelations'].includes(params.type)) {
            result.push({label: 'addAttribute'});
        }

        const actions: Record<string, AddFieldsAction> = Metadata.get(['clientDefs', params.scope, 'layoutAddFieldsActions']) || {};
        const layoutType = params.reelType ?? params.type;

        for (const action of Object.values(actions)) {
            if ((action.layoutTypes || []).includes(layoutType)) {
                result.push(action);
            }
        }

        return result;
    }

    function executeAddFieldsAction(action: AddFieldsAction): void {
        if (action.view) {
            params.openAddFieldsDialog?.(action.view, params.scope, addLayoutItems);
        } else {
            addAttribute();
        }
    }

    /**
     * A column that is not a field of the entity - an attribute, or a column a module adds.
     */
    function isVirtualItem(item: Field): boolean {
        return !!item.attributeId || !!item.fieldDefs;
    }

    function hasItem(name: string): boolean {
        if (selectedFields.some(item => item.name === name)) {
            return true;
        }

        return availableGroups.some(group => group.fields.some(item => item.name === name));
    }

    function addLayoutItems(items: Field[]): void {
        for (const item of items) {
            if (!hasItem(item.name)) {
                selectedFields = [...selectedFields, item];
            }
        }
    }

    function getTargetGroup(item: Field): Group {
        return availableGroups.find(g => g.prefix && item.name.startsWith(g.prefix))
            ?? availableGroups.find(g => !g.prefix)
            ?? availableGroups[0];
    }

    function editField(field: Field): void {
        const dataAttributeList = params.getFieldDataAttributeList?.(field) ?? params.dataAttributeList ?? [];
        params.openEditDialog?.(field, params.scope, dataAttributeList, params.dataAttributesDefs ?? {}, (attributes) => {
            selectedFields = selectedFields.map(item => {
                if (item.name === field.name) {
                    for (let key in attributes) {
                        item[key] = attributes[key]
                    }
                }
                return item
            })
        });
    }

    function openLabelDialog(field: Field): void {
        params.openEditLabelDialog?.(params.scope, field.name, (label) => {
            selectedFields = selectedFields.map(item => {
                if (item.name === field.name) {
                    item.label = label
                }
                return item
            })
        });
    }

    function isAdmin(): boolean {
        let data = UserData.get();
        return !!(data && data.user && data.user.isAdmin);
    }

    function canEdit(): boolean {
        return params.dataAttributeList.filter(attr => attr !== 'id' && attr !== 'name').length > 0;
    }

    function removeField(item: Field): void {
        selectedFields.splice(selectedFields.indexOf(item), 1)
        selectedFields = [...selectedFields]

        const itemGroup = getTargetGroup(item);
        itemGroup.fields.unshift(item)
        availableGroups = [...availableGroups]
    }

    export let fetch = () => {
        return selectedFields;
    }

    function validate(layout: LayoutItem[]): boolean {
        if (layout.length === 0) {
            Notifier.notify('Layout cannot be empty', 'error');
            return false;
        }
        return true;
    }

    function addAttribute(): void {
        params.openAddAttributesDialog?.(params.scope, fields => {
            fields.forEach(field => {
                let attribute = {
                    id: field.name,
                    name: field.name,
                    label: field.detailViewLabel || field.label,
                    attributeId: field.attributeId
                };

                if (field.channelName) {
                    attribute.label += ` / ${field.channelName}`;
                }

                let exists = false;
                selectedFields.forEach(item => {
                    if (item.name === attribute.name) exists = true;
                });
                if (!exists) {
                    availableGroups.forEach(group => {
                        group.fields.forEach(item => {
                            if (item.name === attribute.name) exists = true;
                        })
                    })
                }
                if (!exists) {
                    selectedFields = [...selectedFields, attribute];
                }
            })
        });
    }
</script>

<LayoutManagerFrame
        {params}
        {validate}
        {fetch}
        {loadLayout}
        on:ready={() => sortableColumns.initSortable()}
>
    <SortableColumns
            bind:this={sortableColumns}
            bind:enabledItems={selectedFields}
            bind:disabledGroups={availableGroups}
            dataAttributeList={params.dataAttributeList}
            enabledSortFn={(a, b) => a.sortOrder - b.sortOrder}
            disabledSortFn={(a, b) => a.label.localeCompare(b.label)}
            canMoveToDisabled={(item) => !nonRemovableFields.includes(item.name)}
            {getTargetGroup}
    >
        <svelte:fragment slot="enabled-header">
            <header>
                <h5>{Language.translate('Current Layout', 'labels', 'LayoutManager')}</h5>
                {#if addFieldsActions.length}
                    <button type="button" class="small dropdown-toggle" data-toggle="dropdown"
                            title={Language.translate('Add Dynamic Fields', 'labels', 'LayoutManager')}>
                        <i class="ph ph-list"></i>
                    </button>
                    <ul class="dropdown-menu">
                        {#each addFieldsActions as action}
                            <li>
                                <a href="javascript:" on:click|preventDefault={() => executeAddFieldsAction(action)}>{Language.translate(action.label)}</a>
                            </li>
                        {/each}
                    </ul>
                {/if}
            </header>
        </svelte:fragment>

        <svelte:fragment slot="disabled-header">
            <header>{Language.translate(['navigation', 'insights', 'relationships'].includes(params.type) ? 'Available Panels' : 'Available Fields', 'labels', 'Admin')}</header>
        </svelte:fragment>

        <svelte:fragment slot="enabled-item-label" let:item>
            <label style={isVirtualItem(item) ? 'font-style: italic' : ''}>{item.label}</label>
        </svelte:fragment>

        <svelte:fragment slot="enabled-item-actions" let:item>
            {#if params.editable}
                {#if isAdmin() && !isVirtualItem(item) && params.type !== 'insights'}
                    <a href="javascript:" data-action="change-label" class="change-label"
                       on:click|preventDefault={() => openLabelDialog(item)}>
                        <i class="ph ph-globe-simple"></i>
                    </a>
                {/if}
                {#if canEdit()}
                    <a href="javascript:" data-action="editField" class="edit-field"
                       on:click={() => editField(item)}>
                        <i class="ph ph-pencil-simple"></i>
                    </a>
                {/if}
                {#if !nonRemovableFields.includes(item.name)}
                    <a href="javascript:" class="remove-field"
                       on:click={() => removeField(item)}>
                        <i class="ph ph-x"></i>
                    </a>
                {/if}
            {/if}
        </svelte:fragment>

        <svelte:fragment slot="group-title" let:group>
            <span class="title">{Language.translate(group.name, 'scopeNames')}</span>
        </svelte:fragment>

        <svelte:fragment slot="disabled-item-label" let:field>
            <span style={isVirtualItem(field) ? 'font-style: italic' : ''}>{field.label}</span>
        </svelte:fragment>
    </SortableColumns>
</LayoutManagerFrame>

<style>
    :global(#layout .enabled li a.edit-field),
    :global(#layout .enabled li a.remove-field),
    :global(#layout .enabled li a.change-label) {
        display: none;
    }

    :global(#layout .enabled li:hover a.edit-field),
    :global(#layout .enabled li:hover a.remove-field),
    :global(#layout .enabled li:hover a.change-label) {
        display: inline;
    }

    :global(#layout .enabled li:hover .left) {
        margin-inline-end: .25em;
    }

    :global(#layout header) {
        display: flex;
        justify-content: space-between;
        align-items: center;
    }

    :global(#layout header h5) {
        margin-top: 0;
    }

    :global(#layout header a) {
        font-weight: normal;
    }
</style>
