<!--
  AtroCore Software

  This source file is available under GNU General Public License version 3 (GPLv3).
  Full copyright and license information is available in LICENSE.txt, located in the root directory.

  @copyright  Copyright (c) AtroCore GmbH (https://www.atrocore.com)
  @license    GPLv3 (https://www.gnu.org/licenses/)
-->

<script lang="ts">
    import SortableFieldList from '$lib/components/layout-manager/SortableFieldList/SortableFieldList.svelte';
    import type Field from "$lib/components/layout-manager/SortableFieldList/types/field"
    import type Params from "$lib/components/layout-manager/LayoutManagerFrame/types/params"
    import { Language } from "$lib/core/language"
    import { Metadata } from '$lib/core/metadata';
    import { LayoutManager } from "$lib/core/layout-manager";
    import { ModelFactory } from "$lib/core/model-factory";
    import type Group from "$lib/components/layout-manager/SortableFieldList/types/group";
    import type RelationshipLayoutItem from './types/layout-item';

    export let params: Params;

    if (!params.dataAttributeList) {
        params.dataAttributeList = ['id', 'name', 'style', 'hiddenPerDefault', 'showArchivedRecords'];
    }
    if (!params.dataAttributesDefs) {
        params.dataAttributesDefs = {
            style: {
                type: 'enum',
                options: ['default', 'success', 'danger', 'primary', 'info', 'warning'],
                translation: 'LayoutManager.options.style'
            },
            hiddenPerDefault: {
                type: 'bool',
            },
            showArchivedRecords: {
                type: 'bool',
            },
            name: {
                readOnly: true
            }
        };
    }


    if (!params.getFieldDataAttributeList) {
        params.getFieldDataAttributeList = (field: Field): string[] => {
            return (params.dataAttributeList ?? []).filter(attribute => {
                return attribute !== 'showArchivedRecords' || isArchiveAvailable(field.name);
            });
        };
    }

    function isArchiveAvailable(link: string): boolean {
        const entity = Metadata.get(['entityDefs', params.scope, 'links', link, 'entity']);

        return !!entity && !!Metadata.get(['scopes', entity, 'hasArchive']);
    }

    let selectedFields: Field[] = [];
    let availableGroups: Group[] = [];
    let editable: boolean = true;

    function loadLayout(callback: (data: any) => void): void {
        ModelFactory.create(params.scope, function (model: any) {
            LayoutManager.get(params.scope, params.type, null, params.layoutProfileId, (layoutData) => {
                if (callback) {
                    readDataFromLayout(model, layoutData.layout);
                    callback(layoutData);
                }
            }, false, true);
        })

    }

    function isLinkEnabled(model: any, name: string): boolean {
        return !model.getLinkParam(name, 'disabled') && !model.getLinkParam(name, 'layoutRelationshipsDisabled');
    }

    function readDataFromLayout(model: any, layout: RelationshipLayoutItem[]): void {
        let allFields: string[] = [];

        let linkTypes: string[] = [];
        if (params.onlyManyToMany) {
            linkTypes = ['hasMany']
        } else {
            linkTypes = ['belongsTo', 'hasMany', 'hasChildren']
        }
        for (let field in model.defs.links) {
            if (linkTypes.includes(model.defs.links[field].type)) {
                if (isLinkEnabled(model, field)) {
                    if (params.onlyManyToMany && !model.defs.links[field].relationName) {
                        continue;
                    }
                    allFields.push(field);
                }
            }
        }
        const bottomPanels = Metadata.get(['clientDefs', params.scope, 'bottomPanels', 'detail']) || [];

        if (!params.onlyManyToMany) {
            for (let panel of bottomPanels) {
                if (!panel.layoutRelationshipsDisabled) {
                    allFields.push(panel.name);
                }
            }
        }

        allFields.sort(function (v1: string, v2: string) {
            let v1Name, v2Name;
            let v1Options = bottomPanels.find(panel => panel.name === v1);
            let v2Options = bottomPanels.find(panel => panel.name === v2);

            if (v1 in model.defs.links) {
                v1Name = Language.translate(v1, 'links', params.scope);
            } else if (v1Options) {
                v1Name = Language.translate(v1Options.label ?? v1Options.name, 'labels', params.scope);
            }

            if (v2 in model.defs.links) {
                v2Name = Language.translate(v2, 'links', params.scope);
            } else if (v2Options) {
                v2Name = Language.translate(v2Options.label ?? v2Options.name, 'labels', params.scope);
            }
            return v1Name.localeCompare(v2Name);
        });

        let enabledFieldsList: string[] = [];
        selectedFields = [];
        const group: { name: string; fields: Field[] } = {
            name: params.scope,
            fields: []
        }

        for (let i in layout) {
            let item = layout[i];
            let o: any;

            let options = bottomPanels.find(panel => panel.name === item.name);
            if (typeof item === 'string' || item instanceof String) {
                o = {
                    name: item,
                    label: options ? Language.translate(options.label, 'labels', params.scope) : Language.translate(item, 'fields', params.scope)
                };
            } else {
                o = item;
                o.label = options ? Language.translate(options.label, 'labels', params.scope) : Language.translate(o.name, 'fields', params.scope);

            }

            params.dataAttributeList.forEach(attribute => {
                if (attribute === 'name') return;
                if (attribute in o) return;

                let value = Metadata.get(['clientDefs', params.scope, 'relationshipPanels', o.name, attribute]);
                if (value === null) return;
                o[attribute] = value;
            });

            selectedFields.push(o);
            enabledFieldsList.push(o.name);
        }

        for (let field of allFields) {
            if (!enabledFieldsList.includes(field)) {
                let options = bottomPanels.find(panel => panel.name === field);
                group.fields.push({
                    name: field,
                    label: options ? Language.translate(options.label, 'labels', params.scope) : Language.translate(field, 'fields', params.scope)
                });
            }
        }

        availableGroups = [group]
    }

</script>

<SortableFieldList
        {params}
        {selectedFields}
        {availableGroups}
        {loadLayout}
/>